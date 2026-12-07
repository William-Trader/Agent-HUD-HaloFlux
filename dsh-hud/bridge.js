/* DSH ? HALOFLUX ??live bridge (injected after HALOFLUX's own script).
   - replaces every simulated panel with real DeepSeek Harness data
   - drives the beat clock / beams / ring / camera from actual activity
   - idle = completely still (no drift, no camera push-in, no fake loops)
   Runs in the same classic-script scope: C, setParam, onBeat, ringRot, rot,
   cAdv/cDiff/cVal/cIdx, drawAdv/drawDiff/drawVal/drawIdx are all reachable.
   HALOFLUX is PolyForm Noncommercial ??personal, noncommercial use only. */
(() => {
  /* ---------- 1. stop the demo's fake content timers ---------- */
  for (let i = 1; i < 20000; i++) clearInterval(i);

  const HF_VER = '2026-11-13-1540';
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const F = '"JetBrains Mono",Consolas,monospace';
  const PROBE = new URLSearchParams(location.search).has('probe');   // capture mode: ignore the observer tool itself
  const WALL = new URLSearchParams(location.search).has('wall') || location.pathname.startsWith('/wall');
  const ZOOM_MAX = 0.12;                 // camera push-in multiplier (1.7 max shot ????.08?)
  const SHOT_CAP = 1.7;
  // 路径脱敏：C:\Users\xxx\a\b\c.js -> …\b\c.js（截图分享不泄露本机结构）
const maskText = (s) => String(s || '').replace(/[A-Za-z]:\\[^\s"']+/g, (m) => shortenPath(m));
const shortenPath = (s) => {
  const v = String(s || '');
  if (!/[\\/]/.test(v)) return v;
  const parts = v.split(/[\\/]+/).filter(Boolean);
  if (parts.length <= 2) return v;
  return '…\\' + parts.slice(-2).join('\\');
};

const fmt = (n) => (n ?? 0).toLocaleString();
  const short = (s, n = 26) => (String(s || '').length > n ? String(s).slice(0, n - 1) + '...' : String(s || ''));

  /* ---------- 2. relabel ---------- */
  ['TOKENS', 'COST', 'TOOLS', 'RATE', 'AGENTS'].forEach((v, i) => {
    const el = document.querySelectorAll('.kpi .k')[i]; if (el) el.textContent = v;
    const kv = document.getElementById('k' + i); if (kv) kv.textContent = '—';
  });
  // ---- replace the demo branding with personal labels (license credit moved to the footer line) ----
  const brandH = document.querySelector('.brand h1');
  if (brandH) {
    brandH.textContent = 'PERSONAL AGENT ANIMATED DISPLAY TERMINAL';
    brandH.style.fontSize = '13px';
    brandH.style.letterSpacing = '0.02em';
    brandH.style.maxWidth = '100%';
    brandH.style.overflow = 'hidden';
    brandH.style.textOverflow = 'ellipsis';
    brandH.title = 'PERSONAL AGENT ANIMATED DISPLAY TERMINAL';
  }
  const brandP = document.querySelector('.brand p');
  if (brandP) brandP.textContent = 'LIVE MULTI-AGENT ORCHESTRATION';
  // 署名/许可：仓库的 README.md / NOTICE.md / LICENSE 已完整保留；
  // 壁纸上默认不显示（个人本地使用），需要时把 SHOW_CREDIT 改成 true。
  const SHOW_CREDIT = false;
  if (SHOW_CREDIT) {
    const creditEl = document.createElement('div');
    creditEl.id = 'hf-credit';
    creditEl.textContent = 'HALOFLUX by Ryder191 \u00b7 PolyForm Noncommercial \u00b7 \u4e2a\u4eba\u975e\u5546\u4e1a\u4f7f\u7528';
    const statusBox = document.querySelector('.ov.status');
    (statusBox || document.body).appendChild(creditEl);
    const creditCss = document.createElement('style');
    creditCss.textContent = '#hf-credit{font:9px/1.6 ui-monospace,Consolas,monospace;letter-spacing:.08em;color:#6b6f78;text-align:right;margin-top:10px;pointer-events:none;white-space:nowrap}';
    document.head.appendChild(creditCss);
  }

  // ---- typeface: MiSans for CJK, JetBrains Mono for latin/numbers ----
  const fontCss = document.createElement('style');
  fontCss.textContent = [
    'body,.app,.p,.p h3,.kpi .k,.kpi .v,.feed div,.code div,.ag,.routes,.chip,.ov,.ov.status .sm,.brand p,button,input{',
    "  font-family:'JetBrains Mono','MiSans','HarmonyOS Sans SC','Alibaba PuHuiTi 3.0',Consolas,monospace !important;",
    '}',
    ".brand h1{font-family:'JetBrains Mono','MiSans',Consolas,monospace !important;letter-spacing:.10em !important}",
    '.p h3,.kpi .k,#dsh-media .lbl{letter-spacing:.12em !important}',
  ].join('\n');
  document.head.appendChild(fontCss);

  const kpiCss = document.createElement('style');
  kpiCss.textContent = '.kpi .k{font-size:10.5px !important;letter-spacing:.05em !important;color:#aab2bd !important}';
  document.head.appendChild(kpiCss);

  const TITLES = ['工具调用流', '事件速率 / 3 分钟', '会话工作台', '会话活跃图',
    '工作区 / 路由', '工具耗时', '会话 / 调度', '工具分布 / 热力图'];
  document.querySelectorAll('.p h3').forEach((el, i) => { if (TITLES[i]) el.textContent = TITLES[i]; });

  const caps = document.querySelectorAll('.p .cap');
  if (caps[0]) caps[0].textContent = '一行一个会话 · 越亮说明该时段事件越多';
  if (caps[1]) caps[1].textContent = '工作区 → 会话数 → 每分钟事件';
  if (caps[2]) caps[2].textContent = '最近调用耗时 · 粉色 = 失败';
  if (caps[3]) caps[3].textContent = '一行一个活跃会话';
  if (caps[4]) caps[4].textContent = '工具 × 时间 · 越亮调用越多';
  const advBtns = $('advBtns'); if (advBtns) advBtns.style.display = 'none';
  const hideConsole = document.createElement('style');
  hideConsole.textContent = '.ov.console{display:none !important}';
  document.head.appendChild(hideConsole);

  /* ---------- 2a. start in standby: kill the first-seconds zoom/brightness flash ---------- */
  try {
    const STANDBY = {
      tempo: 0.4, ringSpeed: 0, ringPause: 3, dataFlicker: 0, webSpin: 0, webPulseAmp: 0,
      runnerCount: 0, runnerSpeed: 0, cometPerBeat: 0, cometBurst: 0, cometTrickle: 0,
      beamBright: 0, beamGlow: 0, beamLen: 0.2, beamBounce: 0, dashBright: 0,
      hazeCount: 0, hazeBright: 0, burstRate: 0, burstSize: 0, burstBright: 0,
      flareRate: 0, flareBright: 0, rimBright: 0.12, camZoom: ZOOM_MAX, camera: 0,
    };
    for (const k in STANDBY) setParam(k, STANDBY[k], true);
    if (typeof shots !== 'undefined') for (const sh of shots) if (sh.z > SHOT_CAP) sh.z = SHOT_CAP;
  } catch (e) {}

  /* ---------- 2b. wallpaper mode: halo only, no console chrome ---------- */
  if (WALL) { /* full console stays visible; only perf tuning applies */ }

  /* ---------- 3. history ---------- */
  const H = { samples: [], sess: new Map(), tools: [], axis: 0, lastEvents: 0 };
  const WINDOW = 180000;   // 3 min of history on the x axis

  let lastHookAt = 0;
let HF_CARD_NODES = null;
let HF_CARD_ITEMS = [];
let HF_FRAMES = 0;
let HF_FPS_AT = 0;
let HF_FPS_CUR = 0;
let HF_EXT_LAST_BUSY = 0;
const HF_FADE_START = 30 * 60 * 1000;  // 未对话 30 分钟后开始淡出
const HF_LIFE_MS = 40 * 60 * 1000;     // 淡出 10 分钟后消失（总 40 分钟）
let HF_EXT_LAST_TITLE = '';
let HF_EXT_FIRST_SEEN = 0;
let HF_AGENT_ACTIVE_LAST = false;

function ingest(st) {
    if (!st) return;
    const at = st.at || Date.now();
    H.samples.push({ t: at, v: st.rate || 0 });
    while (H.samples.length && H.samples[0].t < at - WINDOW) H.samples.shift();

    for (const s of st.sessions || []) {
      let a = H.sess.get(s.id);
      if (!a) { a = []; H.sess.set(s.id, a); }
      a.push({ t: at, v: s.rate || 0, title: s.title, ws: s.ws });
      while (a.length && a[0].t < at - WINDOW) a.shift();
      // keep insertion order fresh
      H.sess.delete(s.id); H.sess.set(s.id, a);
    }

    if (st.toolLog) H.tools = st.toolLog;

    // freeze the time axis while nothing happens ??the picture stops moving
    const ev = st.totals?.events || 0;
    if (ev > H.lastEvents || !H.axis) { H.lastEvents = ev; H.axis = at; }
  }

  /* ---------- 4. real canvas panels ---------- */
  const t0 = () => (H.axis || Date.now()) - WINDOW;
  const xOf = (t, w) => ((t - t0()) / WINDOW) * w;

  drawAdv = function () {                    // EVENT RATE
    const x = cAdv.x, w = cAdv.w, h = cAdv.h;
    x.clearRect(0, 0, w, h);
    x.strokeStyle = 'rgba(120,125,135,.14)'; x.lineWidth = 1;
    for (let i = 0; i <= 6; i++) { const px = Math.round(i * w / 6) + .5; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, h); x.stroke(); }
    const pts = H.samples.filter(p => p.t >= t0() && p.t <= (H.axis || Infinity));
    x.font = `800 8px ${F}`; x.textBaseline = 'top'; x.fillStyle = '#9a9ea7';
    if (!pts.length) { x.fillText('standby / 0 evt/min', 4, 4); return; }
    const mx = Math.max(10, ...pts.map(p => p.v));
    const bw = Math.max(1, (w / (WINDOW / 500)) * 0.7);
    pts.forEach(p => {
      const px = xOf(p.t, w), bh = Math.max(0, (p.v / mx) * (h - 12));
      x.fillStyle = p.v > 0 ? 'rgba(235,238,244,.86)' : 'rgba(120,125,135,.25)';
      x.fillRect(px - bw / 2, h - bh - 1, bw, bh);
    });
    x.fillStyle = '#e6e8ec'; x.fillText(`${pts[pts.length - 1].v}/min`, 4, 3);
    x.fillStyle = '#4a4e56'; x.fillText('3 MIN', w - 32, 3);
  };

  drawDiff = function () {                   // SESSION ACTIVITY MAP
    const x = cDiff.x, w = cDiff.w, h = cDiff.h;
    x.clearRect(0, 0, w, h);
    const rows = [...H.sess.entries()].slice(0, 8);
    if (!rows.length) { x.font = `600 8px ${F}`; x.fillStyle = '#8d95a2'; x.fillText('no sessions', 4, 4); return; }
    const cols = 30, cw = w / cols, rh = Math.max(3, Math.min(9, h / Math.max(rows.length, 1)));
    let mx = 1;
    for (const [, a] of rows) for (const p of a) mx = Math.max(mx, p.v);
    rows.forEach(([, a], r) => {
      for (let c = 0; c < cols; c++) {
        const b0 = t0() + c * (WINDOW / cols), b1 = b0 + WINDOW / cols;
        let v = 0;
        for (const p of a) if (p.t >= b0 && p.t < b1 && p.v > v) v = p.v;
        const k = Math.min(1, v / mx);
        x.fillStyle = k > 0.7 ? `rgba(240,166,198,${0.35 + k * 0.5})`
          : `rgba(${20 + k * 200 | 0},${23 + k * 200 | 0},${30 + k * 205 | 0},${0.12 + k * 0.8})`;
        x.fillRect(c * cw + 0.5, r * rh + 0.5, cw - 1, rh - 1);
      }
    });
  };

  drawVal = function () {                    // TOOL LATENCY
    const x = cVal.x, w = cVal.w, h = cVal.h;
    x.clearRect(0, 0, w, h);
    x.font = `600 7px ${F}`; x.textBaseline = 'top';
    const log = (H.tools || []).filter(t => t.t <= (H.axis || Infinity)).slice(-30);
    if (!log.length) { x.fillStyle = '#8d95a2'; x.fillText('no tool calls yet', 4, 4); return; }
    const mx = Math.max(1, ...log.map(t => t.ms || 0));
    const bw = w / log.length;
    log.forEach((t, i) => {
      const bh = Math.max(1, ((t.ms || 0) / mx) * (h - 14));
      x.fillStyle = t.ok ? 'rgba(235,238,244,.8)' : '#f0a6c6';
      x.fillRect(i * bw, h - bh - 1, Math.max(1, bw - 1), bh);
    });
    const last = log[log.length - 1];
    x.fillStyle = '#9a9ea7'; x.fillText(`${last.ms}ms / ${short(last.name, 10)}`, 4, 2);
    x.fillStyle = '#4a4e56'; x.fillText('ms', w - 12, 2);
  };

  drawIdx = function () {                    // TOOL MIX / HEATMAP
    const x = cIdx.x, w = cIdx.w, h = cIdx.h;
    x.clearRect(0, 0, w, h);
    const log = (H.tools || []).filter(t => t.t <= (H.axis || Infinity));
    if (!log.length) { x.font = `600 8px ${F}`; x.fillStyle = '#8d95a2'; x.fillText('no data', 4, 4); return; }
    const counts = new Map();
    for (const t of log) counts.set(t.name, (counts.get(t.name) || 0) + 1);
    const names = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(e => e[0]);
    const cols = 24, rh = h / names.length, cw = w / cols;
    names.forEach((n, r) => {
      for (let c = 0; c < cols; c++) {
        const b0 = t0() + c * (WINDOW / cols), b1 = b0 + WINDOW / cols;
        let cnt = 0;
        for (const t of log) if (t.name === n && t.t >= b0 && t.t < b1) cnt++;
        const k = Math.min(1, cnt / 3);
        x.fillStyle = `rgba(${30 + k * 210 | 0},${30 + k * 170 | 0},${40 + k * 195 | 0},${0.2 + k * 0.8})`;
        x.fillRect(c * cw + 0.5, r * rh + 0.5, cw - 1, rh - 1);
      }
    });
  };

  /* ---------- 5. freeze the ring + beat clock when idle ---------- */
  let AC = 0;                      // smoothed activity: 0 = standby, 1 = working
  let AC_TARGET = 0;               // raw activity straight from the data stream
  updateBeat = function (dt) {
    sinceBeat += dt;
    if (AC < 0.12) { env = Math.exp(-sinceBeat * 4.5); return; }   // no beats at all while idle
    beatT -= dt;
    if (beatT <= 0) { beatT += PATTERN[beatI++ % PATTERN.length] * 0.92 / C.tempo; sinceBeat = 0; beatN++; onBeat(); }
    env = Math.exp(-sinceBeat * 4.5);
  };

  updateRing = function (dt) {
    if (rot.t < rot.dur) {
      rot.t += dt;
      ringRot = rot.from + (rot.to - rot.from) * rot.ease(Math.min(1, rot.t / rot.dur));
    } else {
      rot.hold -= dt;
      // drift with velocity smoothing, so leaving a tween does not snap from 0 to full speed
      const active = clamp((C.ringSpeed || 0) / 3, 0, 1);
      const targetVel = 0.02 * active;   // 待命时圆环完全停住（不再缓慢转动）
      ringVel += (targetVel - ringVel) * (1 - Math.exp(-dt / 0.5));
      ringRot += ringVel * dt;
    }
  };

  // gentler rotation presets: longer, always ease-in-out, activity scales them softly
  if (typeof ringMove === 'function') {
    ringMove = function () {
      const r = Math.random();
      let d, dur;
      if (r < 0.22) { d = rr(0.45, 0.85); dur = rr(1.6, 2.4); }        // long, calm sweep
      else if (r < 0.64) { d = rr(0.10, 0.26); dur = rr(0.9, 1.5); }   // small nudge
      else { d = rr(0.04, 0.12); dur = rr(0.8, 1.3); }                  // tiny drift
      if (Math.random() < 0.08) d = -d * 0.5;
      d *= Math.min(1.5, 0.6 + 0.4 * ((C.ringSpeed || 0) / 3));
      Object.assign(rot, {
        from: ringRot, to: ringRot + d, t: 0, dur,
        ease: easeIO,
        hold: rr(0.25, 0.9) * Math.max(0.6, C.ringPause || 1)
      });
    };
  }


  /* 构图：整体往左一点（镜头略偏右看），给右边的光束留空间；
     同时加大镜头的浮动感（轻微平移 + 呼吸缩放） */
  if (typeof updateCam === 'function') {
    const origUpdateCam = updateCam;
    let camT0 = performance.now();
    updateCam = function (dt) {
      origUpdateCam(dt);
      try {
        const tt = (performance.now() - camT0) / 1000;
        const shift = W * 0.07;                        // 画面整体左移
        const floatX = Math.sin(tt * 0.33) * 7;        // 缓慢左右漂
        const floatY = Math.sin(tt * 0.26 + 1.2) * 5;  // 缓慢上下漂
        cam.x += shift + floatX;
        cam.y += floatY;
        cam.z *= 1 + 0.015 * Math.sin(tt * 0.21 + 0.4); // 呼吸感
        clampCam();
      } catch (e) {}
    };
  }

  /* ---------- 5b. ring data cards: real content instead of decorative blocks ---------- */
  let HF_CARDS = [{ k: 'STANDBY', v: 'no session activity' }];
  let slotSeq = 0;
  renderSlot = function (s) {
    const band = RO - R, h = s.hpx;
    const c = document.createElement('canvas');
    const SC = RING_SC * 1.9;
    c.width = Math.ceil(band * SC); c.height = Math.ceil((h + 2) * SC);
    const x = c.getContext('2d'); x.scale(SC, SC); x.textBaseline = 'top';
    const card = HF_CARDS[slotSeq % HF_CARDS.length]; slotSeq++;
    const tint = card.c || [232, 234, 240];
    const cw = Math.max(10, band - 4), ch = Math.max(8, h);
    const kind = slotSeq % 4;

    // B: status tint — success is white, failed calls are pink
    x.fillStyle = rgba(tint, 0.05);
    x.fillRect(0, 0, cw, ch);

    if (kind === 1) {
      // C1: real latency bars (last 8 calls), pink when failed
      const log = (H.tools || []).slice(-24);
      const mx = Math.max(1, ...log.map(t2 => t2.ms || 0));
      log.forEach((t2, i) => {
        const rh = ch / Math.max(1, log.length);
        const w = (cw - 2) * ((t2.ms || 0) / mx);
        x.fillStyle = t2.ok ? rgba(tint, 0.42) : 'rgba(240,166,198,.7)';
        x.fillRect(1, 0.5 + i * rh, Math.max(0.8, w), Math.max(0.8, rh - 0.4));
      });
    } else if (kind === 2) {
      // C2: tool-mix heat grid from real call counts
      const cnt = {};
      for (const t2 of (H.tools || [])) { const k = humanVerb(t2.name); cnt[k] = (cnt[k] || 0) + 1; }
      const vals = Object.entries(cnt).sort((a2, b2) => b2[1] - a2[1]).slice(0, 6);
      const mx = Math.max(1, ...vals.map(v => v[1]));
      const cols = 6, rows = 4, cellW = cw / cols, cellH = ch / rows;
      for (let i = 0; i < cols * rows; i++) {
        const v = vals[i % Math.max(1, vals.length)];
        const q = v ? v[1] / mx : 0;
        x.fillStyle = (i < vals.length) ? rgba(tint, 0.10 + q * 0.55) : 'rgba(120,125,135,.08)';
        x.fillRect((i % cols) * cellW + 0.4, Math.floor(i / cols) * cellH + 0.4, cellW - 0.8, cellH - 0.8);
      }
    } else if (kind === 3) {
      // C3: big readout (today's tokens / cost)
      const u = window.__USAGE;
      let num = '—', lab = 'TOKENS';
      if (u && u.today) { num = u.today.tokens >= 1e6 ? (u.today.tokens / 1e6).toFixed(0) + 'M' : fmtTok(u.today.tokens); }
      x.font = `800 9px ${FONT}`; x.fillStyle = rgba(tint, 1); x.fillText(num, 1, 1);
      if (ch > 22) { x.font = `500 5.5px ${FONT}`; x.fillStyle = rgba(tint, .85); x.fillText(lab, 1, 12); }
    } else {
      // A: action card, wider band + bigger type
      x.font = `800 9px ${FONT}`; x.fillStyle = rgba(tint, 1);
      x.fillText(String(card.k).slice(0, Math.max(2, Math.floor(cw / 13))), 1, 1);
      if (ch > 20) {
        x.font = `500 6px ${FONT}`; x.fillStyle = rgba(tint, .9);
        x.fillText(String(card.v).slice(0, Math.max(4, Math.floor(cw / 10))), 1, 12);
      }
      x.fillStyle = rgba(tint, .9); x.fillRect(cw - 3, 1.2, 2, 2);
    }
    s.c = c;
  };

  /* ---------- 6. panels (DOM) ---------- */
  const VERB = (name) => {
    const n = String(name || '').toLowerCase();
    if (/^(read|grep|glob|find|ls|cat)$/.test(n)) return 'read';
    if (/^(write|edit|apply_patch|create_file)$/.test(n)) return 'build';
    if (/web|fetch|search/.test(n)) return 'qa';
    return 'check';
  };

  let LAST_STATE = null;

  let PANELS_READY = false;

  function humanVerb(name) {
    const n = String(name || '').toLowerCase();
    if (/pwsh|bash|shell|terminal|cmd|node|python|npm|npx|pnpm|git|docker/.test(n)) return '运行命令';
    if (n === 'read') return '读取文件';
    if (n === 'write' || n === 'create_file') return '新建文件';
    if (n === 'edit' || n === 'apply_patch') return '修改文件';
    if (/grep|glob|find|^ls$/.test(n)) return '查找内容';
    if (/web_search|web_fetch|search/.test(n)) return '联网查询';
    if (/read_image|image/.test(n)) return '看图';
    if (/ask_user_question/.test(n)) return '等你确认';
    if (/job_|schedule/.test(n)) return '后台任务';
    if (/subagent/.test(n)) return '派子任务';
    return '调用工具';
  }

  function humanObj(name, args) {
    if (!args) return '';
    let a2 = args;
    if (typeof a2 === 'string') { try { a2 = JSON.parse(a2); } catch (e) { return short(maskText(String(a2).replace(/\s+/g, ' ')), 56); } }
    const pick = a2.description || a2.path || a2.file_path || a2.command || a2.pattern || a2.query || a2.url || a2.prompt || a2.title;
    if (!pick) return '';
    let val = String(pick).replace(/\s+/g, ' ');
    // 字符串里嵌的绝对路径也脱敏（命令串里常见）
    val = val.replace(/[A-Za-z]:\\[^\s"']+/g, (m) => shortenPath(m));
    if (/^([A-Za-z]:[\\/]|\\\\)/.test(val)) val = shortenPath(val);
    return short(val, 56);
  }

  function buildPanels() {
    const sec = document.querySelector('.panels');
    if (!sec) return;
    const wrap = document.createElement('div');
    wrap.id = 'hf-bottom';
    wrap.innerHTML = [
      '<section class="panels" id="hf-main">',
      '<div class="p"><h3>现在任务</h3><div class="hf-now" id="hfNowIcon">○</div>',
      '<div class="hf-nowtxt" id="hfNowVerb">空闲</div><div class="cap" id="hfNowWhat">等你安排任务</div>',
      '<div class="cap" id="hfNowDur"></div><div class="cap" id="hfMulti"></div><div class="cap" id="hfSys"></div></div>',
      '<div class="p"><h3>工具调用</h3><div class="feed" id="hfActs"></div></div>',
      '<div class="p"><h3>事件速率</h3><div class="rate-head"><b id="mRateVal">0</b><span>evt/min</span></div><canvas id="mRate"></canvas></div>',
      '<div class="p"><h3>工具分布</h3><div class="feed" id="mMix"></div></div>',
      '</section>',
      '<section class="panels hf-mini" id="hf-mini">',
      '<div class="p"><h3>硬件</h3><div class="hf-use" id="hfHW"></div></div>',
      '<div class="p"><h3>进度</h3><div class="hf-big" id="hfProg">第 0 轮</div>',
      '<div class="cap" id="hfProgSub">—</div><div class="cap" id="hfProgSub2">—</div></div>',
      '<div class="p"><h3>用量 · 费用</h3><div class="hf-use" id="hfUse"></div></div>',
      '<div class="p"><h3>会话工作台</h3><div class="feed" id="hfWork"></div></div>',
      '<div class="p"><h3>今日之最</h3><div class="hf-use" id="hfFun"></div></div>',
      '<div class="p"><h3>其他 AI</h3><div class="feed" id="hfAgents"></div></div>',
      '</section>'
    ].join('');
    sec.replaceWith(wrap);

    const css = document.createElement('style');
    css.textContent = [
      '#dsh-ext,#dsh-usage{display:none !important}',
      '#hf-bottom{display:block;padding:8px 12px 12px}',
      '#hf-main{display:grid;grid-template-columns:1.4fr 1.9fr 1.2fr 1.3fr !important;gap:8px;padding:0 !important}',
      '#hf-mini{display:grid;grid-template-columns:1.15fr 1fr 1.3fr 0.95fr 0.95fr 1.1fr !important;gap:8px;padding:0 !important;margin-top:8px}',
      '#hf-bottom .p{background:var(--panel,#0e0f12);border:1px solid var(--line,#25282e);height:clamp(100px,11vh,136px);padding:7px 10px 6px;overflow:hidden;display:flex;flex-direction:column}',
      '#hf-mini .p{height:clamp(100px,11vh,136px) !important;padding:7px 10px 6px !important}',
      '#hf-bottom .p h3{font-size:10px !important;letter-spacing:.08em !important;margin:0 0 4px !important;color:#e8eaee !important}',
      '#hf-mini .p h3{font-size:8.5px !important;margin-bottom:2px !important;color:#9aa0aa !important}',
      '.panels .cap{font-size:9.5px !important;white-space:normal !important;line-height:1.4;color:#8d939c !important;margin-top:2px !important}',
      '.hf-now{position:absolute;top:6px;right:9px;font-size:14px;line-height:1;color:#8fe3ff;margin:0}',
      '#hf-main .p:first-child{position:relative}',
      '.hf-nowtxt{font-size:16px;font-weight:800;color:#fff;margin:0 0 1px}',
      '.hf-big{font-size:16px;font-weight:800;color:#fff;margin:2px 0}',
      '#hfActs div,#hfWork div,#mChatBody div{font-size:9.5px;line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#b9bec7}',
      '#hfActs i{color:#8d939c;font-style:normal;margin-right:4px}',
      '#mChatBody b{color:#fff}',
      '#hfActs b{color:#e8eaee;font-weight:700;margin:0 4px}',
      '#hfActs .bad{color:#ff7d8a}',
      '.hf-use div{font-size:9.5px;line-height:1.45;color:#b9bec7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.hf-use b{color:#fff;font-weight:700}',
      '.hw-l{display:flex !important;align-items:center;gap:4px;min-width:0}',
      '.hw-k{flex:0 0 auto;color:#7d838c;letter-spacing:.04em;font-size:8.5px;width:26px}',
      '.hw-bar{flex:0 0 auto;width:44px;height:3px;background:#20242b;border-radius:2px;overflow:hidden}',
      '.hw-bar i{display:block;height:100%;width:0;transition:width .4s linear}',
      '.hw-v{flex:0 0 auto;width:28px;text-align:right;color:#e8eaee;font-weight:700;font-variant-numeric:tabular-nums}',
      '.hw-x{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;color:#9aa0aa}',
      '#hf-main .feed,#hf-mini .feed{justify-content:flex-start !important}',
      '#hfSys{font-size:8.5px !important;line-height:1.4 !important;color:#aeb2bb !important}',
      '#hfMulti{font-size:9px !important;line-height:1.35 !important}',
      '.ov.status .sm{display:none !important}',
      '#chk{opacity:0!important;pointer-events:none!important}',
      'body:not([data-hf-mode="flow"]) #chkStack{display:none !important}',
      'body:not([data-hf-mode="flow"]) #hfLine{display:none !important}',
      '#chkStack{position:fixed;left:0;top:0;width:0;height:0;z-index:55;pointer-events:none}',
      '#chkStack{position:fixed;left:0;top:0;width:0;height:0;z-index:55;pointer-events:none;will-change:transform;transition:transform .2s linear}',
      '.hcard{position:absolute;left:0;top:0;width:286px;padding:8px 11px 9px;background:rgba(9,11,15,.97);border:1px solid rgba(255,255,255,.10);border-left:2px solid #9AA0AA;border-radius:2px;box-shadow:0 8px 30px rgba(0,0,0,.45);transition:transform .5s cubic-bezier(.22,.61,.36,1),opacity 1.1s linear;transform-origin:0 0}',
      '.hcard .hk{display:block;font-size:8px;letter-spacing:1.7px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.hcard .hv{display:block;font-size:11.5px;font-weight:800;color:#f4f5f7;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.hcard .hbadge{font-size:9px;margin-left:6px;font-weight:600}',
      '#hfAgents{display:grid !important;grid-template-columns:1fr 1fr;gap:0 10px;align-content:flex-start}',
      '#hfAgents div{display:flex;align-items:center;gap:5px;font-size:9.5px;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#8d939c}',
      '#hfAgents i{width:6px;height:6px;border-radius:50%;display:inline-block;flex:none;opacity:.4}',
      '#hfAgents div.on i{opacity:1}',
      '#hfAgents b{color:#8d939c;font-weight:700;flex:none}',
      '#hfAgents .t{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '#hfAgents div.on b{color:#fff}',
      '.rate-head{display:flex;align-items:baseline;gap:5px;margin-bottom:2px}',
      '.rate-head b{font:800 11px/1 \"JetBrains Mono\",Consolas,monospace;color:#fff}',
      '.rate-head span{font:600 9px/1 \"JetBrains Mono\",Consolas,monospace;color:#9aa0aa}',
      '#mMix{gap:2px}',
      '#mMix .arow{display:flex;align-items:center;gap:6px;font-size:9.5px;line-height:1.5}',
      '#mMix .arow b{font-weight:400;color:#8d939c;width:4.1em;flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#mMix .arow i{flex:1;height:5px;background:rgba(255,255,255,.08);display:block;min-width:0}',
      '#mMix .arow i span{display:block;height:100%;background:rgba(235,238,244,.85)}',
      '#mMix .arow em{font-style:normal;font-family:\"JetBrains Mono\",Consolas,monospace;font-weight:700;color:#b9bec7;width:2.6em;text-align:right;flex:none}',
      '#hf-mini canvas{display:block;width:100%;flex:1;min-height:0}',
      '#mChatBody{justify-content:flex-start !important}'
    ].join('\n');
    document.head.appendChild(css);
    PANELS_READY = true;
    setTimeout(() => { try { setParam('ringWidth', 1.72, true); } catch (e) {} }, 800);
    try { drawAdv = () => {}; drawDiff = () => {}; drawVal = () => {}; drawIdx = () => {}; } catch (e) {}
    setInterval(drawMini, 700);
  }

  function canvasCtx(id) {
    const c = document.getElementById(id);
    if (!c) return null;
    const dpr = 2.5;   // fixed supersampling: the wallpaper forces devicePixelRatio 0.65
    const w = Math.max(10, c.clientWidth), h = Math.max(10, c.clientHeight);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    }
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.textBaseline = 'top';
    x.clearRect(0, 0, w, h);
    return { x, w, h };
  }

  function drawMini() {
    const r = canvasCtx('mRate');
    if (r) {
      const pts = H.samples.slice(-300);
      const mx = Math.max(10, ...pts.map(p => p.v));
      const bw = r.w / Math.max(1, pts.length);
      pts.forEach((p, i) => {
        const bh = (p.v / mx) * (r.h - 2);
        r.x.fillStyle = 'rgba(235,238,244,.88)';
        r.x.fillRect(i * bw, r.h - bh, Math.max(1, bw * 0.8), bh);
      });
    }
  }

  function renderPanels(st) {
    LAST_STATE = st;
  // Codex Hook：事件到了立即打光束/脉冲，不等 500ms 轮询
  try {
    const hk = st.hook;
    if (hk && hk.at && hk.at !== lastHookAt) {
      lastHookAt = hk.at;
      if (hk.event === 'PreToolUse') { try { onBeat(); } catch (e) {} }
      else if (hk.event === 'Stop' || hk.event === 'Interrupt' || hk.event === 'UserPromptSubmit') {
        for (let i = 0; i < 2; i++) setTimeout(() => { try { onBeat(); } catch (e) {} }, i * 130);
      }
    }
  } catch (e) {}
    if (!PANELS_READY) buildPanels();
    try {
      const k2e = document.getElementById('k2'), k3e = document.getElementById('k3'), k4e = document.getElementById('k4');
      if (k2e) k2e.textContent = String((st.totals && st.totals.tools) || 0);
      if (k3e) k3e.textContent = String(st.rate || 0);
      if (k4e) k4e.textContent = String((st.agents || []).length);
    } catch (e) {}
    const tot = st.totals || {}, sess = st.sessions || [], top = sess[0] || {};

    // 现在在做什么
    let icon = '○', verb = '空闲', what = '等你安排任务';
    const pend = top.currentTool;
    if (pend) { icon = '▶'; verb = humanVerb(pend.name); what = humanObj(pend.name, pend.args) || '执行中…'; }
    else if (top.status === 'thinking') { icon = '◐'; verb = '思考中'; what = top.title ? '话题：' + top.title : '整理下一步'; }
    else if (top.status === 'tool' || (tot.activeTools || 0) > 0) { icon = '▶'; verb = '执行中'; what = '工具运行中'; }
    if ($('hfNowIcon')) $('hfNowIcon').textContent = icon;
    if ($('hfNowVerb')) $('hfNowVerb').textContent = verb;
    if ($('hfNowWhat')) $('hfNowWhat').textContent = what;
    if ($('hfNowDur')) $('hfNowDur').textContent = pend && pend.t0 ? ('已经跑了 ' + Math.max(1, Math.round((Date.now() - pend.t0) / 1000)) + ' 秒') : '';

    // 现在任务：如果 DSH 没在干活，就把当前最活跃的外部 AI 顶上来
    try {
      const nowAgents = (st.agents || []).filter(a => a.active && a.state && a.state !== '空闲' && a.state !== '未运行' && a.state !== '未安装');
      const dshBusy = !!pend;
      if (!dshBusy && nowAgents.length) {
        const a = nowAgents[0];
        if ($('hfNowIcon')) $('hfNowIcon').textContent = '◆';
        if ($('hfNowVerb')) $('hfNowVerb').textContent = a.state;
        if ($('hfNowWhat')) $('hfNowWhat').textContent = maskText(a.detail || a.name);
        if ($('hfNowDur')) $('hfNowDur').textContent = '来自 ' + a.name;
      } else if (!dshBusy && window.__EXT && window.__EXT.busy) {
        const g = (window.__EXT.apps || [])[0] || {};
        if ($('hfNowIcon')) $('hfNowIcon').textContent = '◆';
        if ($('hfNowVerb')) $('hfNowVerb').textContent = g.state === '执行中' ? '执行中' : '思考中';
        if ($('hfNowWhat')) $('hfNowWhat').textContent = maskText(g.snippet || 'ChatGPT');
        if ($('hfNowDur')) $('hfNowDur').textContent = '来自 ChatGPT';
      }
    } catch (e) {}

    // 多 Agent：并行显示（其他活跃会话 + 外部 agent）
    try {
      const others = [];
      for (const s of (st.sessions || []).slice(1)) {
        if (s && (s.status === 'tool' || s.status === 'thinking')) others.push({ name: (s.ws || 'DSH').split('\\').pop(), state: s.status === 'tool' ? '干活' : '思考', detail: s.title || '' });
      }
      for (const a of (st.agents || [])) {
        if (a && a.active) others.push({ name: a.name, state: a.state || '', detail: a.detail || '' });
      }
      const actAg = (st.agents || []).filter(a => a && a.active).length;
      const actSess = (st.sessions || []).filter(s => s && (s.status === 'tool' || s.status === 'thinking')).length;
      const total = actAg + actSess;
      if (total > 1 && $('hfNowDur')) {
        const base = $('hfNowDur').textContent;
        $('hfNowDur').textContent = (base ? base + ' · ' : '') + total + ' 个 Agent 并行';
      }
      if ($('hfMulti')) {
        $('hfMulti').innerHTML = others.slice(0, 2).map(function (o) {
          return esc(o.name) + ' ' + esc(o.state);
        }).join(' · ');
      }
    } catch (e) {}

    // 进度
    if ($('hfProg')) $('hfProg').textContent = '第 ' + (top.turn || 0) + ' 轮 · ' + (top.steps || 0) + ' 步';
    if ($('hfProgSub')) $('hfProgSub').textContent = '工具 ' + (top.tools || 0) + ' 次 · 报错 ' + (top.errors || 0) + ' 次';
    if ($('hfProgSub2')) {
      const sessN = (st.sessions || []).length;
      const activeN = (st.sessions || []).filter(s => s && (s.status === 'tool' || s.status === 'thinking')).length;
      $('hfProgSub2').textContent = sessN + ' 会话' + (activeN > 1 ? ' · ' + activeN + ' 活跃并行' : '') + (top.title ? ' · ' + short(top.title, 12) : '');
    }

    // 最近动作
    const acts = (st.feed || []).slice().reverse().slice(0, 5);
    if ($('hfActs')) $('hfActs').innerHTML = acts.map(f => {
      const tm = f.t ? new Date(f.t).toTimeString().slice(0, 5) : '';
      return '<div class="' + (f.ok === false ? 'bad' : '') + '"><i>' + tm + '</i><b>' + humanVerb(f.name) + '</b>' + esc(maskText(humanObj(f.name, f.args))) + '</div>';
    }).join('') || '<div>暂无动作</div>';

    // 今日之最
    const tools = st.toolLog || [];
    let maxMs = 0;
    for (const t2 of tools) if ((t2.ms || 0) > maxMs) maxMs = t2.ms;
    const hourAgo = Date.now() - 3600000;
    const recent = tools.filter(x => (x.t || 0) > hourAgo).length;
    const lines = [];
    lines.push('最长一次 <b>' + (maxMs >= 1000 ? (maxMs / 1000).toFixed(1) + ' 秒' : maxMs + ' 毫秒') + '</b>');
    lines.push('最近 1 小时 <b>' + recent + '</b> 次动作');
    lines.push('今日共 <b>' + (top.tools || 0) + '</b> 次工具调用');
    if ((top.jobsActive || 0) > 0) lines.push('后台任务 <b>' + top.jobsActive + '</b> 个');
    if ($('hfFun')) $('hfFun').innerHTML = lines.map(x => '<div>' + x + '</div>').join('');

    // 会话工作台
    if ($('hfWork')) {
      const wl = [];
      wl.push('<div>' + (top.title ? esc(short(top.title, 15)) : '无活跃会话') + '</div>');
      wl.push('<div>第 ' + (top.turn || 0) + ' 轮 · ' + (top.steps || 0) + ' 步</div>');
      wl.push('<div>速率 ' + (st.rate || 0) + '/分 · ' + (top.status === 'tool' ? '干活' : top.status === 'thinking' ? '思考' : '空闲') + '</div>');
      $('hfWork').innerHTML = wl.join('');
    }

    // 事件速率数值 + 工具分布（DOM 渲染，字体与面板完全一致）
    if ($('mRateVal')) {
      const pts = H.samples;
      $('mRateVal').textContent = pts.length ? pts[pts.length - 1].v : 0;
    }
    if ($('mMix')) {
      const cnt2 = {};
      for (const t2 of (H.tools || [])) { const k2 = humanVerb(t2.name); cnt2[k2] = (cnt2[k2] || 0) + 1; }
      const tops = Object.entries(cnt2).sort((a2, b2) => b2[1] - a2[1]).slice(0, 3);
      const mx2 = Math.max(1, ...tops.map(e => e[1]));
      $('mMix').innerHTML = tops.map(e =>
        '<div class="arow"><b>' + esc(e[0]) + '</b><i><span style="width:' + Math.max(2, Math.round(e[1] / mx2 * 100)) + '%"></span></i><em>x' + e[1] + '</em></div>'
      ).join('') || '<div class="arow"><b>暂无</b></div>';
    }

    // 其他 AI（Codex / WorkBuddy / Claude Code / Kimi / Copilot / Grok / ZCode / Pi / ChatGPT）
    if ($('hfAgents')) {
      const rows = [];
      const list = st.agents || [];
      for (const a of list) {
        const on = a.active ? ' on' : '';
        const det = (a.active && a.detail) ? ' · ' + esc(maskText(a.detail)).slice(0, 16) : '';
        rows.push('<div class="' + on + '"><i style="background:' + (a.color || '#8d939c') + '"></i><b>' + esc(a.name) + '</b><span class="t">' + esc(a.state || '') + det + '</span></div>');
      }
      const ext = (window.__EXT && window.__EXT.apps) ? window.__EXT.apps[0] : null;
      const codexRow = list.find(a => a.id === 'codex');
      const codexAlive = codexRow && (codexRow.active || (codexRow.state && codexRow.state !== '未运行' && codexRow.state !== '未安装'));
      if (ext && !codexAlive) {
        const on = window.__EXT.busy ? ' on' : '';
        const stt = window.__EXT.busy ? (ext.state === '思考中' || ext.state === '执行中' ? ext.state : '生成中') : (ext.state || '已打开');
        rows.push('<div class="' + on + '"><i style="background:#98E0CF"></i><b>ChatGPT</b>' + esc(stt) + '</div>');
      }
      $('hfAgents').innerHTML = rows.join('') || '<div>暂无</div>';
    }

    // 多平台标题卡：数据层（位置/淡出交给 rAF 循环）
    try {
      const now = Date.now();
      const label = (m) => String(m || '').replace(/[-_.]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
      const items = [];
      for (const s of (st.sessions || [])) {
        if (!s) continue;
        const age = now - (s.lastTime || 0);
        if (age > HF_LIFE_MS) continue;
        items.push({
          key: 'dsh:' + s.id,
          label: label(s.model) || 'DEEPSEEK',
          title: s.title || '',
          badge: s.status === 'tool' ? '执行中' : s.status === 'thinking' ? '思考中' : '空闲',
          color: '#E8EAEE',
          lastAt: s.lastTime || 0
        });
      }
      const hkState = st.hook;
      const hkHot = hkState && hkState.at && (now - hkState.at) < 15000;
      let hasGpt = false;
      for (const a of (st.agents || [])) {
        if (!a) continue;
        // 统一规则：最近 10 分钟内有活动就存在（不要求当前 active）
        const age = now - (a.at || 0);
        if (!a.at || age > HF_LIFE_MS) continue;
        if (a.state === '未安装') continue;
        if (a.id === 'codex') hasGpt = true;
        items.push({
          key: 'ag:' + a.id,
          label: label(a.model) || label(a.name) || String(a.id || 'AI').toUpperCase(),
          title: (a.id === 'codex' && st.codexThread && st.codexThread.title) || a.title || a.detail || '',
          badge: (a.id === 'codex' && hkHot) ? '执行中' : (a.state === '未运行' || !a.state ? '空闲' : a.state),
          color: a.color || '#8d939c',
          lastAt: a.at || 0
        });
      }
      const ext = window.__EXT;
      const g0 = (ext && ext.apps && ext.apps[0]) || {};
      if (ext && ext.busy) HF_EXT_LAST_BUSY = now;
      if (g0 && g0.running && !HF_EXT_FIRST_SEEN) HF_EXT_FIRST_SEEN = now;
      if (g0 && g0.chatTitle) HF_EXT_LAST_TITLE = g0.chatTitle;
      // 窗口出现或对话过就存在；按“最后活动 = max(最后忙碌, 首次出现)”统一计时
      const extLastAt = Math.max(HF_EXT_LAST_BUSY || 0, HF_EXT_FIRST_SEEN || 0);
      const extAlive = extLastAt && (now - extLastAt < HF_LIFE_MS);
      if (extAlive && !hasGpt) {
        const mm2 = String(g0.snippet || '').match(/GPT-[\d.]+\s*[A-Za-z]*/);
        items.push({
          key: 'ext:chatgpt',
          label: mm2 ? mm2[0].replace(/\s+/g, ' ').toUpperCase() : 'CHATGPT',
          title: (ext.busy && g0.chatTitle) || HF_EXT_LAST_TITLE || (st.codexThread && st.codexThread.title) || '',
          badge: ext.busy ? (g0.state === '执行中' ? '执行中' : '思考中') : '空闲',
          color: '#98E0CF',
          lastAt: extLastAt
        });
      }
      // 去重：同标签+同标题只留最新的（避免 GPT 卡片出现两张）
      const seen = new Set();
      const uniq = [];
      for (const it of items.sort((x, y) => y.lastAt - x.lastAt)) {
        const gptLike = /^GPT|CHATGPT/.test(it.label);
        const sig = gptLike ? it.label : it.label + '|' + it.title;
        if (seen.has(sig)) continue;
        seen.add(sig);
        uniq.push(it);
      }
      HF_CARD_ITEMS = uniq.slice(0, 3);
      // 任何 agent 从闲转忙：补三拍，光环立刻有反应
      const busyNow = (st.agents || []).some(a => a && a.active);
      if (busyNow && !HF_AGENT_ACTIVE_LAST) {
        for (let bi = 0; bi < 3; bi++) setTimeout(() => { try { onBeat(); } catch (e) {} }, bi * 110);
      }
      HF_AGENT_ACTIVE_LAST = busyNow;
      HF_DBG = (HF_DBG || 0) + 1;
      if (HF_DBG % 2 === 1) {
        try {
          fetch('/debug/state?err=' + encodeURIComponent('CARDS:' + JSON.stringify(HF_CARD_ITEMS.map(x => x.label + '|' + x.title))), { cache: 'no-store' }).catch(() => {});
        } catch (e) {}
      }
    } catch (e) {}

    // 卡片渲染循环：每帧锚定光环、平滑跟随、淡出、连线
    if (!window.__hfCardRAF) {
      window.__hfCardRAF = true;
      // 接管原生 callout 的连线：圆点画在环边缘，细线连到卡片左上角
      try {
        const origDrawCallout = drawCallout;
        const canAnchor = () => (typeof toScreen === 'function' && typeof cx === 'number' &&
          typeof cy === 'number' && typeof RO === 'number' && typeof thS === 'number' && S);
        drawCallout = function () {
          if (!canAnchor()) { try { origDrawCallout(); } catch (e) {} return; }
          try {
            const a = -0.14;
            const A = toScreen(cx + Math.cos(a) * (RO + 12), cy + Math.sin(a) * (RO + 12));
            S.fillStyle = '#fff';
            S.fillRect(A.x - 1.5, A.y - 1.5, 3, 3);
          } catch (e) { try { origDrawCallout(); } catch (e2) {} }
        };
      } catch (e) {}
      const tickCard = () => {
        try {
          let stack = $('chkStack');
          if (!stack) { stack = document.createElement('div'); stack.id = 'chkStack'; document.body.appendChild(stack); }
          // 锚点：跟随相机投影（每帧重算，无抖动）
          const a = -0.14;
          const A = toScreen(cx + Math.cos(a) * (RO + 12), cy + Math.sin(a) * (RO + 12));
          const vw = window.innerWidth || 1600, vh = window.innerHeight || 900;
          const bx = Math.max(12, Math.min(A.x + 16, vw - 320));
          const by = Math.max(64, Math.min(A.y - 12, vh - 230));
          stack.style.transform = 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px)';
          // 圆点 → 卡片左侧的连线（DOM 画，坐标与卡片同坐标系，绝对对位）
          let ln = $('hfLine');
          if (!ln) {
            ln = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            ln.id = 'hfLine';
            ln.setAttribute('style', 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:54');
            ln.innerHTML = '<line id="hfLineA" x1="0" y1="0" x2="0" y2="0" stroke="rgba(236,238,243,.72)" stroke-width="0.9"/>' +
              '<circle id="hfLineDot" cx="0" cy="0" r="1.8" fill="#ffffff"/>';
            document.body.appendChild(ln);
          }
          const cardEl = stack.querySelector('.hcard');
          if (cardEl) {
            const cr = cardEl.getBoundingClientRect();
            const lineEl = $('hfLineA'), dotEl = $('hfLineDot');
            const show = (HF_CARD_ITEMS || []).length > 0 && parseFloat(cardEl.style.opacity || '1') > 0.05;
            lineEl.style.display = dotEl.style.display = show ? '' : 'none';
            if (show) {
              lineEl.setAttribute('x1', A.x.toFixed(1));
              lineEl.setAttribute('y1', A.y.toFixed(1));
              lineEl.setAttribute('x2', cr.left.toFixed(1));
              lineEl.setAttribute('y2', (cr.top + 13).toFixed(1));
              dotEl.setAttribute('cx', A.x.toFixed(1));
              dotEl.setAttribute('cy', A.y.toFixed(1));
            }
          }
          const list = HF_CARD_ITEMS || [];
          const now = Date.now();
          HF_FRAMES += 1;
          if (!HF_FPS_AT) HF_FPS_AT = now;
          if (now - HF_FPS_AT >= 1000) {
            HF_FPS_CUR = (HF_FRAMES * 1000) / (now - HF_FPS_AT);
            HF_FRAMES = 0; HF_FPS_AT = now;
          }
          const alive = new Set();
          list.forEach((it, i) => {
            alive.add(it.key);
            let el = stack.querySelector('[data-key="' + it.key + '"]');
            if (!el) {
              el = document.createElement('div');
              el.className = 'hcard';
              el.dataset.key = it.key;
              el.innerHTML = '<span class="hk"></span><span class="hv"></span>';
              stack.appendChild(el);
              el.style.opacity = '0';
            }
            const hk = el.children[0], hv = el.children[1];
            hk.textContent = it.label;
            hk.style.color = '#E8EAEE';
            hv.innerHTML = esc(it.title || '(无标题)') + '<span class="hbadge" style="color:#A9AEB7">' + esc(it.badge || '') + '</span>';
            const dx = i * 34, dy = i * 64, sc = i === 0 ? 1 : i === 1 ? 0.84 : 0.72;
            el.style.zIndex = String(9 - i);
            el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')';
            // 不活跃 -> 逐渐变淡（60 秒后开始，10 分钟归零）
            const age = now - ((it.key === 'ext:chatgpt' && HF_EXT_LAST_BUSY) ? HF_EXT_LAST_BUSY : (it.lastAt || now));
            const fade = age < HF_FADE_START ? 1 : Math.max(0, 1 - (age - HF_FADE_START) / (HF_LIFE_MS - HF_FADE_START));
            el.style.opacity = String(i === 0 ? Math.max(0.08, fade) : Math.max(0.06, fade * 0.85));
          });
          for (const el of [...stack.children]) if (!alive.has(el.dataset.key)) el.remove();
          const cardAlpha = list.length ? parseFloat((stack.querySelector('.hcard') || {}).style.opacity || '0') : 0;
          stack.style.display = cardAlpha > 0.02 ? 'block' : 'none';
        } catch (e) {
          try { fetch('/debug/state?err=' + encodeURIComponent('CARD:' + String(e && e.stack || e).slice(0, 240)), { cache: 'no-store' }).catch(() => {}); } catch (e2) {}
        }
        const hasCards = (HF_CARD_ITEMS || []).length > 0;
        setTimeout(tickCard, hasCards ? 33 : 200);   // 有卡 30fps；没卡 5fps 省电
      };
      setTimeout(tickCard, 33);
    }

    // bottom status + callout
    const big = $('stBig');
    if (big) big.textContent = (AC >= 0.12 ? '工作中' : '待命') + ' · ' + (st.rate || 0) + ' 事件/分';
    if ($('chkK')) $('chkK').textContent = top.ws ? String(top.ws).toUpperCase() : 'NO ACTIVE SESSION';
    if ($('chkV')) $('chkV').textContent = top.title ? short(top.title, 34) : 'idle — waiting for work';
    // 圆环数据卡：最近工具调用 + 会话 + 总计
    const ringCards = [];
    for (const f of (st.feed || []).slice(-10).reverse()) {
      const dur = f.ms != null ? (f.ms >= 1000 ? (f.ms / 1000).toFixed(1) + 's' : f.ms + 'ms') : '';
      ringCards.push({
        k: humanVerb(f.name),
        v: dur + ' ' + short(humanObj(f.name, f.args), 18),
        w: Math.min(1, (f.ms || 0) / 3000),
        c: f.ok === false ? [240, 166, 198] : null
      });
    }
    for (const s2 of sess.slice(0, 3)) {
      ringCards.push({ k: short(s2.ws || 'SESSION', 12).toUpperCase(), v: short(s2.title, 22), w: Math.min(1, (s2.rate || 0) / 40) });
    }
    ringCards.push({ k: 'EVENTS', v: fmt(tot.events), w: Math.min(1, (st.rate || 0) / 60) });
    ringCards.push({ k: 'TOOLS', v: fmt(tot.tools), w: Math.min(1, (tot.activeTools || 0) / 3) });
    HF_CARDS = ringCards.length ? ringCards : HF_CARDS;

  }

  /* ---------- 7. drive the visuals (idle ??zero) ---------- */
  /* ================= 14. display modes + settings ================= */
  const MODE_LIST = [
    { id: 'flow', name: '流式 FLOW' },
    { id: 'cloud', name: '星云 NEBULA' },
    { id: 'orbital', name: '星轨 ORBIT' },
    { id: 'grid', name: '神经 SYNAPSE' },
    { id: 'dash', name: '瀑布 CASCADE' },
    { id: 'aurora', name: '极光 AURORA' },
  ];
  const HF_CFG = (function () {
    const d = { accent: '#8fe3ff', density: 1, labels: true, perf: 'balanced', glow: 0.6, quiet: false };
    /* first run: pick a tier that matches the machine instead of assuming a GPU */
    try {
      const hw = navigator.hardwareConcurrency || 8;
      const mem = navigator.deviceMemory || 8;
      d.perf = 'auto';
    } catch (e) {}
    try { return Object.assign(d, JSON.parse(localStorage.getItem('hf.cfg') || '{}')); } catch (e) { return d; }
  })();
  function hfSaveCfg() { try { localStorage.setItem('hf.cfg', JSON.stringify(HF_CFG)); } catch (e) {} }
  let HF_MODE = (function () {
    try { var q = new URLSearchParams(location.search).get('mode'); if (q && MODE_LIST.some(function (x) { return x.id === q; })) return q; } catch (e) {}
    try { return localStorage.getItem('hf.mode') || 'flow'; } catch (e) { return 'flow'; }
  })();
  let HF_MODE_CANVAS = null, HF_MODE_T = 0, HF_MODE_LAST = 0, HF_TRANS = { from: null, start: 0 };

  function hfModeAgents() {
    const st = LAST_STATE || {};
    const out = [];
    for (const a of (st.agents || [])) out.push({ id: 'ag:' + (a.id || a.name), name: a.name || 'AI', color: a.color || '#8d939c', active: !!a.active, state: a.state || '', detail: a.detail || '' });
    for (const s of (st.sessions || [])) out.push({ id: 's:' + (s.id || ''), name: 'DSH', color: '#E8EAEE', active: s.status === 'tool' || s.status === 'thinking', state: s.status || 'idle', detail: s.title || '' });
    return out;
  }
  function hexA(hex, a) {
    const h = String(hex || '#8d939c').replace('#', '');
    const n = (h.length === 3 ? h.split('').map(function (c) { return c + c; }).join('') : h).padEnd(6, '0').slice(0, 6);
    return 'rgba(' + parseInt(n.slice(0, 2), 16) + ',' + parseInt(n.slice(2, 4), 16) + ',' + parseInt(n.slice(4, 6), 16) + ',' + a + ')';
  }
  function ensureModeCanvas() {
    if (HF_MODE_CANVAS) return HF_MODE_CANVAS;
    const wrap = document.getElementById('stageWrap');
    if (!wrap) return null;
    if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
    const c = document.createElement('canvas');
    c.id = 'hf-mode';
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;display:none';
    wrap.appendChild(c);
    HF_MODE_CANVAS = c;
    return c;
  }
  function setHfMode(m) {
    try {
      if (HF_MODE_CANVAS && HF_MODE !== 'flow' && HF_MODE !== m && HF_MODE_CANVAS.width && HF_MODE_CANVAS.height) {
        const off = document.createElement('canvas');
        off.width = HF_MODE_CANVAS.width; off.height = HF_MODE_CANVAS.height;
        off.getContext('2d').drawImage(HF_MODE_CANVAS, 0, 0);
        HF_TRANS.from = off; HF_TRANS.start = performance.now();
      }
    } catch (e) {}
    HF_MODE = MODE_LIST.some(function (x) { return x.id === m; }) ? m : 'flow';
    try { localStorage.setItem('hf.mode', HF_MODE); } catch (e) {}
    const isFlow = HF_MODE === 'flow';
    const stage = document.getElementById('stage');
    const c = ensureModeCanvas();
    if (stage) { stage.style.opacity = isFlow ? '' : '0'; stage.style.display = isFlow ? '' : 'none'; }
    if (c) c.style.display = isFlow ? 'none' : 'block';
    document.querySelectorAll('.ov.status,.ov.chk').forEach(function (el) { el.style.display = isFlow ? '' : 'none'; });
    if (isFlow) { try { resizeAll(); } catch (e) {} }
    try { document.body.dataset.hfMode = HF_MODE; } catch (e) {}
    document.querySelectorAll('.hf-mode-btn,.hfs-mb').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === HF_MODE); });
  }
/* ============================================================
     DISPLAY MODES — each style carries the agent's real work.
     Every mode renders the same four real signals differently:
       1. workers      — every agent on this machine (DSH + external)
       2. calls        — the actual tool calls (name / duration / ok)
       3. load         — recency-weighted activity per worker
       4. current task — the worker doing something right now
     Styles: NEBULA 星云 · ORBIT 星轨 · SYNAPSE 神经 · CASCADE 瀑布 · AURORA 极光
     ============================================================ */

  /* ---------- shared toolkit ---------- */
  const GLOW = new Map();
  function glowSprite(color) {
    let c = GLOW.get(color);
    if (c) return c;
    const r = 64;
    c = document.createElement('canvas'); c.width = c.height = r * 2;
    const g2 = c.getContext('2d');
    const gr = g2.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, hexA(color, 1));
    gr.addColorStop(0.22, hexA(color, 0.6));
    gr.addColorStop(0.55, hexA(color, 0.16));
    gr.addColorStop(1, hexA(color, 0));
    g2.fillStyle = gr; g2.beginPath(); g2.arc(r, r, r, 0, Math.PI * 2); g2.fill();
    if (GLOW.size > 240) GLOW.clear();
    GLOW.set(color, c);
    return c;
  }
  let M_HAIR = 1;
  /* cheap perspective: z in [-1,1], 0 is the focal plane */
  function cam3(x, y, z, cx, cy, sc) {
    const k = 1 / (1 + z * 0.55);
    return { x: cx + x * sc * k, y: cy + y * sc * k, k: k, z: z };
  }
  function fogA(k, a) { return a * (0.30 + 0.70 * k); }
  /* rotate a local point by the shared scene rotation, then project */
  function rot3(px, py, pz, ca, sa, cb, sb) {
    const x1 = px * ca - pz * sa, z1 = px * sa + pz * ca;
    const y1 = py * cb - z1 * sb, z2 = py * sb + z1 * cb;
    return { x: x1, y: y1, z: z2 };
  }
  function perfTier() {
    const v = HF_CFG.perf || 'auto';
    if (v !== 'auto') return v;
    try {
      const hw = navigator.hardwareConcurrency || 8;
      const mem = navigator.deviceMemory || 8;
      return (hw >= 16 && mem >= 8) ? 'gpu' : (hw >= 8 ? 'balanced' : 'saver');
    } catch (e) { return 'balanced'; }
  }
  const F_DISPLAY = '"Bahnschrift SemiCondensed","Segoe UI Semibold","DIN Alternate",Segoe UI,sans-serif';
  const FX = { scene: null, bloom: null, overlay: null, key: '' };
  function ensureFX(w, h, dpr) {
    const key = w + 'x' + h + 'x' + dpr;
    if (FX.key === key && FX.scene) return FX;
    FX.key = key;
    const mk = function (sc) {
      const c = document.createElement('canvas');
      c.width = Math.max(2, Math.round(w * dpr * sc));
      c.height = Math.max(2, Math.round(h * dpr * sc));
      return c;
    };
    FX.scene = mk(1);
    FX.bloom = mk(0.26);

    /* one cached overlay: lens vignette + scanlines + film grain */
    const o = document.createElement('canvas');
    o.width = Math.round(w * dpr); o.height = Math.round(h * dpr);
    const g = o.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const vg = g.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.30, w * 0.5, h * 0.5, Math.max(w, h) * 0.80);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.55, 'rgba(0,0,0,0.20)');
    vg.addColorStop(1, 'rgba(0,0,0,0.66)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.085)';
    for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
    const tile = document.createElement('canvas'); tile.width = tile.height = 128;
    const tg = tile.getContext('2d');
    const id = tg.createImageData(128, 128);
    for (let i = 0; i < id.data.length; i += 4) {
      const v = 200 + Math.random() * 55;
      id.data[i] = v; id.data[i + 1] = v; id.data[i + 2] = v;
      id.data[i + 3] = 16 + Math.random() * 20;
    }
    tg.putImageData(id, 0, 0);
    g.globalAlpha = 0.5;
    g.fillStyle = g.createPattern(tile, 'repeat');
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
    FX.overlay = o;
    const v2 = document.createElement('canvas');
    v2.width = o.width; v2.height = o.height;
    const g2 = v2.getContext('2d');
    g2.setTransform(dpr, 0, 0, dpr, 0, 0);
    const vg2 = g2.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.30, w * 0.5, h * 0.5, Math.max(w, h) * 0.80);
    vg2.addColorStop(0, 'rgba(0,0,0,0)');
    vg2.addColorStop(0.55, 'rgba(0,0,0,0.20)');
    vg2.addColorStop(1, 'rgba(0,0,0,0.66)');
    g2.fillStyle = vg2; g2.fillRect(0, 0, w, h);
    FX.vignette = v2;
    return FX;
  }
  function composite(x, c, fx, qp) {
    const tt = performance.now() / 1000;
    /* a very slow camera drift + breathing bloom keeps the frame from reading as a static sticker */
    const ox = HF_CFG.quiet ? 0 : Math.sin(tt * 0.21) * 2.2;
    const oy = HF_CFG.quiet ? 0 : Math.cos(tt * 0.17) * 1.5;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1;
    x.fillStyle = '#03040a';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(fx.scene, ox, oy);
    const tier = perfTier();
    const wantBloom = tier === 'gpu' ? 0.12 : 0;
    if (qp > 0.5 && wantBloom > 0) {
      const b = fx.bloom.getContext('2d');
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalCompositeOperation = 'source-over';
      b.clearRect(0, 0, fx.bloom.width, fx.bloom.height);
      b.drawImage(fx.scene, 0, 0, fx.bloom.width, fx.bloom.height);
      b.globalCompositeOperation = 'multiply';
      b.drawImage(fx.scene, 0, 0, fx.bloom.width, fx.bloom.height);
      b.globalCompositeOperation = 'source-over';
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = HF_CFG.quiet ? wantBloom : (wantBloom + 0.06 * Math.sin(tt * 0.7));
      x.drawImage(fx.bloom, ox, oy, c.width, c.height);
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
    }
    /* no grain / scanline / vignette: this build reads sharp, not filmic */
  }

  function gA(a) { return Math.max(0, Math.min(1, a * (HF_CFG.glow == null ? 1 : HF_CFG.glow))); }
  function blitGlow(x, color, cx, cy, rad, a) {
    const aa = gA(a);
    if (!(rad > 0) || !(aa > 0.004)) return;
    const s = glowSprite(color);
    x.globalAlpha = aa > 1 ? 1 : aa;
    x.drawImage(s, cx - rad, cy - rad, rad * 2, rad * 2);
    x.globalAlpha = 1;
  }
  let M_T = 0, M_DT = 1 / 60, M_PREV = 0, M_QP = 1, M_FPS = 60, M_FPS_AT = 0, M_FRAMES = 0;
  function dens(base) {
    const d = (HF_CFG.density == null ? 1 : HF_CFG.density) * M_QP;
    return Math.max(1, Math.round(base * d));
  }
  const BG_CACHE = new Map();
  function bgLayer(key, w, h, dpr, paint) {
    const rec = BG_CACHE.get(key);
    if (rec && rec.w === w && rec.h === h && rec.dpr === dpr) return rec.c;
    const c = rec ? rec.c : document.createElement('canvas');
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    paint(g);
    BG_CACHE.set(key, { c: c, w: w, h: h, dpr: dpr });
    if (BG_CACHE.size > 12) BG_CACHE.clear();
    return c;
  }
  /* graded ink + key light: the scene must carry light before any post FX reads */
  function stageBg(g, w, h, box, hue) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0a0e1a');
    bg.addColorStop(0.45, '#070a13');
    bg.addColorStop(1, '#03040a');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    blitGlow(g, hue, w * 0.5, box.y + box.h * 0.40, Math.max(w, h) * 0.52, 0.32);
    blitGlow(g, '#0d1a33', w * 0.18, box.bot, Math.max(w, h) * 0.34, 0.5);
    const hz = g.createLinearGradient(0, box.bot - 110, 0, box.bot + 40);
    hz.addColorStop(0, 'rgba(0,0,0,0)');
    hz.addColorStop(1, hexA(hue, 0.13));
    g.fillStyle = hz; g.fillRect(0, box.bot - 110, w, 150);
  }

  function modeBox(w, h) {
    const top = 84, bottom = h - 26;
    return { x: 0, y: top, w: w, h: Math.max(180, bottom - top), cx: w / 2, cy: (top + bottom) / 2, top: top, bot: bottom };
  }
  const TOOL_CATS = [
    { id: 'read', label: '读取', color: '#7fd4ff', re: /^(read|grep|glob|docview)/i },
    { id: 'write', label: '写入', color: '#b8a2ff', re: /^(edit|write|insert|replace|apply|save)/i },
    { id: 'exec', label: '执行', color: '#ffc46b', re: /^(pwsh|bash|shell|job|load|workflow|subagent)/i },
    { id: 'search', label: '检索', color: '#78e6c1', re: /(search|fetch|research|weather|video)/i },
    { id: 'talk', label: '交互', color: '#ff9ecb', re: /(present|todo|ask|send|schedule|skill|goal|list_|create|update|get_|plugin)/i },
    { id: 'other', label: '其他', color: '#8d939c', re: /[\s\S]*/ }
  ];
  function catOf(name) {
    const n = String(name || '');
    for (let i = 0; i < TOOL_CATS.length; i++) if (TOOL_CATS[i].re.test(n)) return TOOL_CATS[i];
    return TOOL_CATS[TOOL_CATS.length - 1];
  }
  function ellip(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, Math.max(1, n - 1)) + '…' : s; }
  function rrect(x, px, py, pw, ph, r) {
    const m = Math.min(r, pw / 2, ph / 2);
    x.beginPath();
    x.moveTo(px + m, py);
    x.lineTo(px + pw - m, py); x.quadraticCurveTo(px + pw, py, px + pw, py + m);
    x.lineTo(px + pw, py + ph - m); x.quadraticCurveTo(px + pw, py + ph, px + pw - m, py + ph);
    x.lineTo(px + m, py + ph); x.quadraticCurveTo(px, py + ph, px, py + ph - m);
    x.lineTo(px, py + m); x.quadraticCurveTo(px, py, px + m, py);
    x.closePath();
  }
  function hline(x, x1, y1, x2, y2, col, lw) {
    x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2);
    x.strokeStyle = col; x.lineWidth = lw || 1; x.stroke();
  }
  /* hairline frame with corner brackets and measurement ticks */
  function sciFrame(x, box, accent) {
    const L = 26, m = 14;
    x.strokeStyle = hexA(accent, 0.34); x.lineWidth = 1;
    const x0 = m, y0 = box.y - 8, x1 = box.w - m, y1 = box.bot + 2;
    [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(function (c) {
      x.beginPath();
      x.moveTo(c[0] + c[2] * L, c[1]); x.lineTo(c[0], c[1]); x.lineTo(c[0], c[1] + c[3] * L);
      x.stroke();
    });
    x.strokeStyle = hexA(accent, 0.18);
    for (let gx = x0 + 60; gx < x1 - 40; gx += 60) {
      x.beginPath(); x.moveTo(gx + .5, y0); x.lineTo(gx + .5, y0 + (gx % 180 === 0 ? 7 : 4)); x.stroke();
    }
  }
  /* one honest numeric strip: real counts only */
  function statStrip(x, rx, ry, rw, now, accent) {
    const okN = now.calls.filter(function (c) { return c.ok; }).length;
    const badN = now.calls.length - okN;
    const durs = now.calls.filter(function (c) { return c.ms > 0; }).map(function (c) { return c.ms; });
    const avg = durs.length ? Math.round(durs.reduce(function (a, b) { return a + b; }, 0) / durs.length) : 0;
    const maxd = durs.length ? Math.round(Math.max.apply(null, durs)) : 0;
    const cells = [
      ['调用', String(now.calls.length), accent],
      ['成功', String(okN), '#7ef0a8'],
      ['失败', String(badN), badN ? '#ff7d8a' : '#4a4e57'],
      ['均耗时', avg ? (avg >= 1000 ? (avg / 1000).toFixed(1) + 's' : avg + 'ms') : '—', '#c9d2e0'],
      ['最长', maxd ? (maxd >= 1000 ? (maxd / 1000).toFixed(1) + 's' : maxd + 'ms') : '—', '#c9d2e0'],
      ['速率', String(now.rate || 0), accent]
    ];
    x.textBaseline = 'top'; x.textAlign = 'left';
    const cw = rw / cells.length;
    cells.forEach(function (c, i) {
      const cx0 = rx + i * cw;
      x.fillStyle = hexA(accent, 0.10); x.fillRect(cx0, ry, 1, 30);
      x.font = '500 7.5px ' + FONT; x.fillStyle = 'rgba(188,196,208,.82)';
      x.fillText(c[0], cx0 + 7, ry + 1);
      x.font = '700 15px ' + F_DISPLAY; x.fillStyle = c[2];
      x.fillText(c[1], cx0 + 7, ry + 11);
    });
  }
  function plate(x, px, py, pw, ph, accent, soft) {
    /* ambient halo, then a cast shadow, then a graded glass body */
    blitGlow(x, accent, px + pw / 2, py + ph / 2, pw * 0.78, soft == null ? 0.16 : soft);
    blitGlow(x, '#000000', px + pw / 2, py + ph + ph * 0.28, pw * 0.62, 0.5);
    const body = x.createLinearGradient(0, py, 0, py + ph);
    body.addColorStop(0, 'rgba(16,20,28,.94)');
    body.addColorStop(0.55, 'rgba(9,11,17,.95)');
    body.addColorStop(1, 'rgba(4,5,9,.97)');
    x.fillStyle = body; rrect(x, px, py, pw, ph, 10); x.fill();
    const hl = x.createLinearGradient(px, py, px + pw, py);
    hl.addColorStop(0, hexA(accent, 0));
    hl.addColorStop(0.42, hexA(accent, 0.55));
    hl.addColorStop(1, hexA(accent, 0));
    x.fillStyle = hl; x.fillRect(px + 6, py + 0.4, pw - 12, 1);
    x.strokeStyle = hexA(accent, 0.24); x.lineWidth = 1; rrect(x, px, py, pw, ph, 10); x.stroke();
    x.fillStyle = hexA(accent, 0.9); x.fillRect(px, py + 10, 2, ph - 20);
  }
  function head(x, w, kicker, title, sub) {
    x.textBaseline = 'top'; x.textAlign = 'left';
    x.font = '600 8px ' + FONT; x.fillStyle = hexA(HF_CFG.accent, 0.62);
    x.fillText(kicker, 31, 18);
    x.font = '600 20px ' + F_DISPLAY; x.fillStyle = '#ffffff';
    x.fillText(title, 30, 31);
    const tw = x.measureText(title).width;
    x.fillStyle = hexA(HF_CFG.accent, 0.5);
    x.fillRect(30, 55, Math.min(w * 0.42, tw), 1);
    if (sub) { x.font = '500 9.5px ' + FONT; x.fillStyle = '#636b77'; x.fillText(sub, 30, 60); }
    x.textAlign = 'right';
    x.font = '600 15px ' + F_DISPLAY; x.fillStyle = 'rgba(226,232,242,.86)';
    x.fillText(new Date().toLocaleTimeString('zh-CN', { hour12: false }), w - 30, 16);
    x.font = '500 7.5px ' + FONT; x.fillStyle = 'rgba(150,158,170,.45)';
    x.fillText('LOCAL TIME', w - 30, 34);
    x.textAlign = 'left';
  }
  function taskPlate(x, px0, py0, pw, ph, now, accent, big) {
    /* a dark scrim isolates the readout from the scene behind it */
    blitGlow(x, '#02030a', px0 + pw / 2, py0 + ph / 2, pw * 0.92, 0.9);
    plate(x, px0, py0, pw, ph, accent);
    x.textBaseline = 'top'; x.textAlign = 'left';
    x.beginPath(); x.arc(px0 + 15, py0 + 13, 3, 0, Math.PI * 2);
    x.fillStyle = now.busy ? accent : '#4a4e57'; x.fill();
    if (now.busy) blitGlow(x, accent, px0 + 15, py0 + 13, 14, 0.5);
    x.font = '600 8px ' + FONT; x.fillStyle = hexA(accent, 0.75);
    x.fillText(now.recentLabel || '当前任务', px0 + 25, py0 + 8);
    x.textAlign = 'right';
    x.font = '700 8.5px ' + FONT; x.fillStyle = hexA(now.agentColor || accent, 0.85);
    x.fillText(ellip(now.agentName || '', 12), px0 + pw - 12, py0 + 8);
    x.textAlign = 'left';
    x.font = '700 14px ' + F_DISPLAY; x.fillStyle = '#ffffff';
    x.fillText(ellip(now.title, Math.floor((pw - 24) / 8.4)), px0 + 13, py0 + 22);
    x.font = '700 ' + (big || 21) + 'px ' + F_DISPLAY; x.fillStyle = now.busy ? accent : (now.recentColor || '#e9eef6');
    x.fillText(ellip(now.toolName || (now.busy ? now.phase : '待命'), 18), px0 + 13, py0 + 41);
    x.font = '500 9.5px ' + FONT; x.fillStyle = '#8d95a2';
    x.fillText(ellip(now.toolArgs || ('T' + now.turn + ' · S' + now.step + ' · ' + now.tools + ' 工具'), Math.floor((pw - 30) / 5.2)), px0 + 13, py0 + 64);
  }
  function agentRail(x, rx, ry, rw, workers, pitch) {
    x.textBaseline = 'top'; x.textAlign = 'left';
    x.font = '600 8px ' + FONT; x.fillStyle = 'rgba(180,188,201,.72)';
    x.fillText('智能体 / WORKERS · ' + workers.length, rx, ry);
    let yy = ry + 17;
    workers.slice(0, 9).forEach(function (w) {
      const live = w.load > 0.25;
      x.beginPath(); x.arc(rx + 4, yy + 5, 2.6, 0, Math.PI * 2);
      x.fillStyle = hexA(w.color, live ? 1 : 0.34); x.fill();
      if (live) blitGlow(x, w.color, rx + 4, yy + 5, 15, 0.4);
      x.font = '600 9px ' + FONT; x.fillStyle = live ? '#d8dce3' : 'rgba(160,166,176,.55)';
      x.fillText(ellip(w.name, 12), rx + 12, yy);
      x.textAlign = 'right';
      x.font = '500 8px ' + FONT;
      x.fillStyle = live ? hexA(w.color, 0.85) : 'rgba(140,146,156,.38)';
      x.fillText(ellip(w.calls.length ? (w.calls.length + ' 调用') : (w.state || ''), 11), rx + rw, yy + 1);
      x.textAlign = 'left';
      yy += pitch;
    });
  }

  /* ---------- activity model: workers + their real tool calls ---------- */
  function modeNow() {
    const st = LAST_STATE || {};
    const sessions = st.sessions || [];
    const agents = (st.agents || []).filter(Boolean);
    const feed = st.feed || [];
    const nowMs = Date.now();

    const workers = [];
    sessions.forEach(function (s) {
      const pend = s.currentTool || null;
      const mine = feed.filter(function (f) { return !f.sid || f.sid === s.id; });
      workers.push({
        id: 's:' + (s.id || ''), name: 'DSH', kind: 'sess', color: '#E8EAEE',
        state: s.status || 'idle', task: s.title || '',
        active: s.status === 'tool' || s.status === 'thinking',
        tool: pend ? String(pend.name || '') : '', args: pend ? String(pend.args || '') : '',
        at: s.lastTime || 0, feed: mine,
        calls: mine.slice(0, 10).map(function (f, i) {
          return { name: f.name, ms: f.ms, ok: f.ok !== false, at: f.t || 0, age: Math.max(0, (nowMs - (f.t || 0)) / 1000), idx: i, cat: catOf(f.name) };
        })
      });
    });
    agents.forEach(function (a) {
      const stt = String(a.state || '');
      const dead = /未运行|未安装|无数据|离线/.test(stt);
      /* the whole machine roster stays on screen: dormant agents are dim, not hidden */
      workers.push({
        id: 'a:' + a.id, name: a.name || 'AI', kind: 'ext', color: a.color || '#8d939c',
        state: stt, task: a.title || a.detail || '', dormant: dead,
        active: !dead && (!!a.active || /干活|执行|思考|生成|运行|使用中/.test(stt)),
        tool: '', args: '', at: a.at || 0, feed: [], calls: []
      });
    });
    workers.forEach(function (w) {
      const age = w.at ? Math.max(0, (nowMs - w.at) / 1000) : 9999;
      w.age = age;
      w.load = w.dormant ? 0 : (w.active ? 1 : Math.max(0, Math.min(1, Math.exp(-age / 90))));
      if (w.calls.length) w.load = Math.max(w.load, Math.max.apply(null, w.calls.map(function (c) { return Math.exp(-c.age / 120); })));
    });
    workers.sort(function (a, b) { return (b.load - a.load) || (b.at - a.at); });

    const focus = workers.filter(function (w) { return w.active && (w.tool || w.calls.length); })[0]
      || workers.filter(function (w) { return w.active; })[0]
      || workers.filter(function (w) { return w.calls.length; })[0]
      || workers[0] || null;

    const allCalls = [];
    workers.forEach(function (w) { w.calls.forEach(function (c) { c.worker = w; allCalls.push(c); }); });
    allCalls.sort(function (a, b) { return b.at - a.at; });

    const busy = !!(focus && focus.active);
    const newest = allCalls[0] || null;
    const liveTool = !!(focus && focus.tool);
    /* idle is not "nothing to show": fall back to the newest real call */
    const toolName = liveTool ? focus.tool : (newest ? newest.name : '');
    const toolArgs = liveTool ? focus.args : (newest ? (newest.ms ? (newest.ms >= 1000 ? (newest.ms / 1000).toFixed(1) + 's' : Math.round(newest.ms) + 'ms') : '') : '');
    const status = focus ? focus.state : 'idle';
    let phase = '观测';
    if (busy && toolName) phase = '执行';
    else if (status === 'thinking' || status === '思考中') phase = '推理';
    else if (busy) phase = '执行';
    else if (allCalls.length) phase = '收束';
    const tot = st.totals || {};
    return {
      st: st, workers: workers, focus: focus, calls: allCalls,
      busy: busy, status: status, phase: phase, toolName: toolName,
      toolArgs: toolArgs, liveTool: liveTool, newest: newest,
      recentLabel: liveTool ? '当前任务' : '最近调用',
      recentColor: liveTool ? null : (newest ? newest.cat.color : null),
      agentName: focus ? focus.name : 'LOCAL',
      agentColor: focus ? focus.color : HF_CFG.accent,
      title: (focus && focus.task) || (allCalls[0] ? ('最近：' + allCalls[0].name) : '本机智能体待命'),
      turn: (sessions[0] && sessions[0].turn) || 0,
      step: (sessions[0] && sessions[0].step) || 0,
      events: tot.events || 0, tools: tot.tools || 0, errors: tot.errors || 0,
      rate: st.rate || 0, liveCount: workers.filter(function (w) { return w.load > 0.25; }).length
    };
  }

  /* ============================================================
     NEBULA 星云 — each worker is a cloud; every tool call is a
     puff born at its core, drifting out and fading.
     ============================================================ */
    function drawCloud(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    const bg = bgLayer('nebula', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#5a45c8');
      const gas = ['#241a4e', '#0c2b3e', '#3a1430', '#0d2f38', '#1d1738'];
      gas.forEach(function (cl, i) {
        blitGlow(g, cl, w * (0.2 + 0.15 * (i % 3)), box.cy + (i - 2) * box.h * 0.13, Math.max(w, h) * 0.34, 0.85);
      });
    });
    x.drawImage(bg, 0, 0, w, h);

    const ws = now.workers;
    if (!ws.length) return;
    const cx = box.cx, cy = box.cy;
    const sc = Math.min(box.w * 0.34, box.h * 0.44);
    const spin = HF_CFG.quiet ? 0 : M_T * 0.08;
    const ca = Math.cos(spin), sa = Math.sin(spin), cb = Math.cos(spin * 0.62), sb = Math.sin(spin * 0.62);

    /* nuclei sit on a 3D shell; puffs orbit them on tilted 3D planes */
    const items = [];
    ws.forEach(function (wk, i) {
      const n = ws.length;
      const a = i * 2.399963 - Math.PI / 2;
      const rr = 0.30 + 0.60 * Math.sqrt((i + 0.6) / n);
      const yz = 1 - 2 * ((i + 0.5) / n);
      const ring = Math.sqrt(Math.max(0.02, 1 - yz * yz));
      const wx = Math.cos(a) * ring * rr, wy = yz * rr, wz = Math.sin(a) * ring * rr;
      const w3 = rot3(wx, wy, wz, ca, sa, cb, sb);
      const W = cam3(w3.x, w3.y, w3.z, cx, cy, sc);
      const load = wk.load;
      items.push({ kind: 'nucleus', w: wk, X: W.x, Y: W.y, k: W.k, z: W.z, load: load, R: 36 + 44 * load });
      wk.calls.forEach(function (c, ci) {
        const life = Math.min(1, c.age / 150);
        const oa = ci * 2.399963 + wk.id.length;
        const orad = 0.10 + 0.42 * life + ci * 0.012;
        const oy = Math.cos(oa * 1.31) * orad * 0.85;
        const orx = Math.cos(oa) * orad, orz = Math.sin(oa) * orad;
        const r2 = rot3(orx, oy, orz, ca, sa, cb, sb);
        const P = cam3(w3.x + r2.x, w3.y + r2.y, w3.z + r2.z, cx, cy, sc);
        items.push({ kind: 'puff', w: wk, c: c, X: P.x, Y: P.y, k: P.k, z: P.z, life: life });
      });
    });
    items.sort(function (m, n) { return m.z - n.z; });

    /* filaments between nuclei, fogged by depth */
    const nuc = items.filter(function (o) { return o.kind === 'nucleus'; });
    for (let i = 0; i < nuc.length; i++) {
      for (let j = i + 1; j < nuc.length; j++) {
        const A = nuc[i], B = nuc[j];
        const dd = Math.hypot(A.X - B.X, A.Y - B.Y);
        if (dd > sc * 1.05) continue;
        const kk = (A.k + B.k) * 0.5;
        hline(x, A.X, A.Y, B.X, B.Y, 'rgba(150,166,205,' + fogA(kk, 0.22) + ')', M_HAIR);
        const live = Math.min(A.load, B.load);
        if (live > 0.2 && !HF_CFG.quiet) {
          const tt = ((M_T * 0.3 + i * 0.17 + j * 0.11) % 1);
          const px = A.X + (B.X - A.X) * tt, py = A.Y + (B.Y - A.Y) * tt;
          x.beginPath(); x.arc(px, py, 1.6 * kk, 0, Math.PI * 2);
          x.fillStyle = hexA(HF_CFG.accent, fogA(kk, 0.75 * live)); x.fill();
        }
      }
    }

    items.forEach(function (o) {
      if (o.kind === 'puff') {
        const c = o.c, prad = Math.max(2.2, (9 - 5 * o.life) * o.k);
        const pal = fogA(o.k, (1 - o.life * 0.8) * (c.idx === 0 ? 1 : 0.72));
        blitGlow(x, c.cat.color, o.X, o.Y, prad * 2.2, 0.32 * pal);
        x.beginPath(); x.arc(o.X, o.Y, prad * 0.6, 0, Math.PI * 2);
        x.fillStyle = hexA(c.cat.color, 0.85 * pal); x.fill();
        if (c.idx === 0 && HF_CFG.labels && o.k > 0.9) {
          x.textBaseline = 'top'; x.textAlign = 'left';
          x.font = '700 8.5px ' + FONT; x.fillStyle = hexA(c.cat.color, 0.92);
          x.fillText(ellip(c.name, 13), o.X + prad + 5, o.Y - 8);
          if (c.ms) {
            x.font = '500 7.5px ' + FONT; x.fillStyle = 'rgba(168,176,190,.7)';
            x.fillText(c.ms >= 1000 ? (c.ms / 1000).toFixed(1) + 's' : Math.round(c.ms) + 'ms', o.X + prad + 5, o.Y + 3);
          }
        }
        return;
      }
      const wk = o.w, R = o.R;
      blitGlow(x, wk.color, o.X, o.Y, R * 1.05, fogA(o.k, 0.2 + 0.26 * o.load));
      const br = 1 + (HF_CFG.quiet ? 0 : 0.05 * Math.sin(M_T * 2.2 + o.z * 3));
      x.beginPath(); x.arc(o.X, o.Y, (5 + 5 * o.load) * o.k * br, 0, Math.PI * 2);
      x.fillStyle = hexA(wk.color, fogA(o.k, 0.55 + 0.4 * o.load)); x.fill();
      x.beginPath(); x.arc(o.X, o.Y, 2.4 * o.k, 0, Math.PI * 2);
      x.fillStyle = '#ffffff'; x.globalAlpha = fogA(o.k, 0.9); x.fill(); x.globalAlpha = 1;
      if (HF_CFG.labels) {
        x.textBaseline = 'top'; x.textAlign = 'left';
        x.font = '700 9.5px ' + FONT;
        x.fillStyle = o.load > 0.25 ? '#eef3fa' : 'rgba(214,221,232,.62)';
        x.fillText(ellip(wk.name, 12), o.X - 8, o.Y - R * 0.62 - 14);
      }
    });

    const pw = Math.min(360, w * 0.30), ph = 92;
    taskPlate(x, 30, box.bot - ph - 14, pw, ph, now, HF_CFG.accent);
    const railW = Math.min(196, w * 0.14);
    agentRail(x, 30, box.y + 4, railW, now.workers, Math.max(20, Math.min(30, (box.h - 70) / Math.max(1, now.workers.length))));
    x.textAlign = 'right';
    x.font = '500 9px ' + FONT; x.fillStyle = '#8d95a2';
    x.fillText('调用 ' + now.calls.length + ' · 工具 ' + now.tools + ' · 事件 ' + now.events, w - 30, box.bot - 14);
    x.textAlign = 'left';
    sciFrame(x, box, HF_CFG.accent);
    statStrip(x, Math.max(30, w - 590), 44, 560, now, HF_CFG.accent);
    head(x, w, 'N E B U L A', '星云 · ' + now.workers.length + ' 云', now.liveCount + ' 活跃 · ' + ellip(now.title, 26));
  }

  /* ============================================================
     ORBIT 星轨 — the system is large: focus is the star, other
     workers are planets, and every tool call is a moon / belt rock.
     ============================================================ */
    function drawOrbital(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    const cx = w * 0.40, cy = box.y + box.h * 0.50;
    const R = Math.min(w * 0.34, box.h * 0.68);
    const bg = bgLayer('orbit', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#2f55b8');
      const vg = g.createRadialGradient(cx, cy, R * 0.05, cx, cy, R * 2.4);
      vg.addColorStop(0, hexA(HF_CFG.accent, gA(0.09)));
      vg.addColorStop(0.45, 'rgba(8,10,16,.45)');
      vg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = vg; g.fillRect(0, 0, w, h);
    });
    x.drawImage(bg, 0, 0, w, h);

    const TILT = 0.44;
    for (let i = 1; i <= 4; i++) {
      x.beginPath(); x.ellipse(cx, cy, R * (0.26 + i * 0.19), R * (0.26 + i * 0.19) * TILT, 0, 0, Math.PI * 2);
      x.strokeStyle = hexA(HF_CFG.accent, gA(0.16)); x.lineWidth = M_HAIR; x.stroke();
    }

    const load = now.focus ? now.focus.load : 0;
    const others = now.workers.filter(function (wk) { return !now.focus || wk.id !== now.focus.id; }).slice(0, 6);
    const bodies = others.map(function (wk, i) {
      const ring = 0.45 + (i % 4) * 0.19;
      const inc = 0.55 + (i % 3) * 0.18;
      const sp = (HF_CFG.quiet ? 0 : (0.16 + (i % 3) * 0.05) * (i % 2 ? -1 : 1));
      const ang = M_T * sp + i * 1.9;
      const rx = R * ring, ry = rx * inc;
      return { wk: wk, ang: ang, rx: rx, ry: ry, sp: sp, z: Math.sin(ang), pr: 4 + 6 * wk.load };
    });
    bodies.sort(function (a, b) { return a.z - b.z; });

    function drawBody(b) {
      const wp = b.wk;
      const px = cx + Math.cos(b.ang) * b.rx, py = cy + Math.sin(b.ang) * b.ry;
      const k = 0.72 + 0.42 * (b.z * 0.5 + 0.5);
      const pr = b.pr * k;
      if (!HF_CFG.quiet) {
        for (let q = 1; q <= dens(11); q++) {
          const aa = b.ang - q * 0.045 * (b.sp >= 0 ? 1 : -1);
          x.beginPath(); x.arc(cx + Math.cos(aa) * b.rx, cy + Math.sin(aa) * b.ry, Math.max(0.4, pr * 0.5 - q * 0.16), 0, Math.PI * 2);
          x.fillStyle = hexA(wp.color, fogA(k, (0.06 + 0.3 * wp.load) * (1 - q / 14))); x.fill();
        }
      }
      if (wp.load > 0.25) blitGlow(x, wp.color, px, py, pr * 4.4, fogA(k, 0.45));
      x.beginPath(); x.arc(px, py, pr, 0, Math.PI * 2);
      x.fillStyle = hexA(wp.color, fogA(k, 0.9)); x.fill();
      x.beginPath(); x.arc(px, py, pr * 0.45, 0, Math.PI * 2);
      x.fillStyle = 'rgba(255,255,255,' + fogA(k, 0.7) + ')'; x.fill();
      if (HF_CFG.labels) {
        x.textBaseline = 'top'; x.font = '700 8.5px ' + FONT;
        x.fillStyle = hexA(wp.color, fogA(k, wp.load > 0.25 ? 0.9 : 0.45));
        x.fillText(ellip(wp.name, 10), px + pr + 4, py - 8);
      }
      wp.calls.slice(0, 5).forEach(function (c, ci) {
        const mrx = pr * 3.0 + ci * 7, mry = mrx * (0.55 + 0.15 * (ci % 2));
        const ma = b.ang * 1.7 + ci * 2.1 + (HF_CFG.quiet ? 0 : M_T * 0.5);
        const mx = px + Math.cos(ma) * mrx, my = py + Math.sin(ma) * mry;
        x.beginPath(); x.arc(mx, my, (1.6 + (c.idx === 0 ? 0.9 : 0)) * k, 0, Math.PI * 2);
        x.fillStyle = hexA(c.cat.color, fogA(k, 0.9)); x.fill();
        if (c.idx === 0 && HF_CFG.labels) {
          x.font = '600 7.5px ' + FONT; x.fillStyle = hexA(c.cat.color, fogA(k, 0.78));
          x.fillText(ellip(c.name, 10), mx + 4, my - 3);
        }
      });
    }

    bodies.forEach(function (b) { if (b.z < 0) drawBody(b); });

    blitGlow(x, now.agentColor || HF_CFG.accent, cx, cy, R * 0.34 * (1 + 0.05 * Math.sin(M_T * 2)), 0.55 + 0.2 * load);
    x.beginPath(); x.arc(cx, cy, R * 0.075 + 6 * load, 0, Math.PI * 2);
    x.fillStyle = '#f8fbff'; x.fill();
    x.beginPath(); x.arc(cx, cy, R * 0.13 + 10 * load, 0, Math.PI * 2);
    x.strokeStyle = hexA(now.agentColor || HF_CFG.accent, 0.5); x.lineWidth = M_HAIR * 1.5; x.stroke();
    if (now.busy && !HF_CFG.quiet) {
      const sp2 = (M_T * 1.5) % 6.283;
      x.beginPath(); x.arc(cx, cy, R * 0.19, sp2, sp2 + 1.0);
      x.strokeStyle = hexA(HF_CFG.accent, 0.85); x.lineWidth = M_HAIR * 2.4; x.stroke();
    }
    bodies.forEach(function (b) { if (b.z >= 0) drawBody(b); });

    if (now.focus && now.focus.calls.length) {
      now.focus.calls.slice(0, 9).forEach(function (c, i) {
        const ba = i * 0.62 + (HF_CFG.quiet ? 0 : M_T * 0.07);
        const brx = R * 1.02, bry = brx * TILT;
        const bx = cx + Math.cos(ba) * brx, by = cy + Math.sin(ba) * bry;
        const kk = 0.7 + 0.4 * (Math.sin(ba) * 0.5 + 0.5);
        x.beginPath(); x.arc(bx, by, (c.idx === 0 ? 2.8 : 1.7) * kk, 0, Math.PI * 2);
        x.fillStyle = hexA(c.cat.color, fogA(kk, c.idx === 0 ? 0.95 : 0.6)); x.fill();
        if (c.idx === 0) blitGlow(x, c.cat.color, bx, by, 15, 0.5);
      });
    }

    const pw = Math.min(400, w * 0.30), ph = 96;
    taskPlate(x, Math.max(24, Math.min(w - pw - 24, cx - pw / 2)), box.bot - ph - 12, pw, ph, now, HF_CFG.accent, 18);
    const railW = Math.min(310, w * 0.24), rx0 = w - railW - 30;
    agentRail(x, rx0, box.y + 4, railW, now.workers, Math.max(22, Math.min(30, (box.h - 130) / Math.max(1, now.workers.length))));
    x.font = '600 8px ' + FONT; x.fillStyle = 'rgba(180,188,201,.72)';
    x.fillText('调用序列 / CALLS', rx0, box.bot - 104);
    let yy = box.bot - 86;
    now.calls.slice(0, 4).forEach(function (c) {
      x.beginPath(); x.arc(rx0 + 3, yy + 5, 2.2, 0, Math.PI * 2);
      x.fillStyle = hexA(c.cat.color, 0.9); x.fill();
      x.font = '600 9px ' + FONT; x.fillStyle = c.ok ? 'rgba(214,221,232,.88)' : '#ff9aa4';
      x.fillText(ellip(c.name, 15), rx0 + 11, yy);
      x.textAlign = 'right'; x.font = '500 8px ' + FONT; x.fillStyle = 'rgba(184,192,204,.78)';
      x.fillText(c.ms ? (c.ms >= 1000 ? (c.ms / 1000).toFixed(1) + 's' : Math.round(c.ms) + 'ms') : '', rx0 + railW, yy + 1);
      x.textAlign = 'left';
      yy += 17;
    });
    sciFrame(x, box, HF_CFG.accent);
    statStrip(x, Math.max(30, w - 590), 44, 560, now, HF_CFG.accent);
    head(x, w, 'O R B I T', '星轨 · ' + now.phase, now.workers.length + ' 天体 · ' + now.calls.length + ' 调用 · ' + ellip(now.title, 22));
  }

  /* ============================================================
     SYNAPSE 神经 — action potentials travel along myelinated
     fibres; each firing carries a real tool call.
     ============================================================ */
  const SYN = { nodes: [], fibers: [], key: '' };
  function synBuild(w, h, box) {
    const key = Math.round(box.w) + 'x' + Math.round(box.h) + ':' + (HF_CFG.density || 1);
    if (SYN.key === key) return;
    SYN.key = key;
    const n = dens(46) + 8;
    SYN.nodes = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2.399963;
      const rr = 0.18 + 0.78 * Math.sqrt((i + 0.5) / n);
      SYN.nodes.push({
        x: box.cx + Math.cos(a) * rr * box.w * 0.46,
        y: box.cy + Math.sin(a) * rr * box.h * 0.44,
        ph: (i * 1.37) % 6.283,
        z: ((i * 37) % 17) / 17 * 2 - 1,
        k: 1 - Math.abs(((i * 37) % 17) / 17 * 2 - 1) * 0.28
      });
    }
    SYN.fibers = [];
    for (let i = 0; i < SYN.nodes.length; i++) {
      let best = [], worst = null;
      for (let j = 0; j < SYN.nodes.length; j++) {
        if (i === j) continue;
        const dd = Math.hypot(SYN.nodes[i].x - SYN.nodes[j].x, SYN.nodes[i].y - SYN.nodes[j].y);
        best.push({ j: j, d: dd });
      }
      best.sort(function (a, b) { return a.d - b.d; });
      best.slice(0, 2).forEach(function (b) { if (i < b.j) SYN.fibers.push({ a: i, b: b.j }); });
    }
  }
  function drawGrid(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    synBuild(w, h, box);
    const nodes = SYN.nodes, fibers = SYN.fibers;

    const bg = bgLayer('synapse', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#2f6cff');
      blitGlow(g, '#131f3d', box.cx, box.cy, Math.max(w, h) * 0.42, 0.8);
      blitGlow(g, HF_CFG.accent, box.cx, box.cy, Math.max(w, h) * 0.26, 0.07);
    });
    x.drawImage(bg, 0, 0, w, h);

    const live = now.focus ? now.focus.load : 0;
    const pace = 0.16 + 0.5 * Math.max(live, Math.min(1, (now.rate || 0) / 12));

    /* fibres: axon + myelin sheaths + terminal boutons */
    fibers.forEach(function (f) {
      const A = nodes[f.a], B = nodes[f.b];
      const fk = ((A.k || 1) + (B.k || 1)) * 0.5;
      hline(x, A.x, A.y, B.x, B.y, 'rgba(150,168,205,' + gA(0.11 * fk) + ')', M_HAIR);
      const segs = dens(4);
      for (let s = 0; s < segs; s++) {
        const t0 = (s + 0.15) / segs, t1 = (s + 0.85) / segs;
        const x1 = A.x + (B.x - A.x) * t0, y1 = A.y + (B.y - A.y) * t0;
        const x2 = A.x + (B.x - A.x) * t1, y2 = A.y + (B.y - A.y) * t1;
        hline(x, x1, y1, x2, y2, 'rgba(170,190,225,' + gA(0.16) + ')', 2.6);
      }
    });

    /* conduction: depolarisation wave + refractory tail */
    const nPot = HF_CFG.quiet ? 0 : dens(6) + Math.round(6 * Math.max(live, Math.min(1, (now.rate || 0) / 10)));
    for (let k = 0; k < nPot; k++) {
      const fi = (k * 7 + Math.floor(M_T * 0.4)) % fibers.length;
      const f = fibers[fi]; if (!f) continue;
      const A = nodes[f.a], B = nodes[f.b];
      const t = ((M_T * pace + k * 0.137) % 1);
      const px = A.x + (B.x - A.x) * t, py = A.y + (B.y - A.y) * t;
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L;
      /* refractory tail behind the spike */
      for (let s = 1; s <= 6; s++) {
        const tt = t - s * 0.035;
        if (tt < 0) continue;
        const sx = A.x + dx * tt, sy = A.y + dy * tt;
        hline(x, sx - ux * 3, sy - uy * 3, sx + ux * 3, sy + uy * 3,
          hexA('#7fa8ff', gA(0.28 * (1 - s / 7))), 2.2);
      }
      blitGlow(x, '#cfe4ff', px, py, 16, 0.75);
      x.beginPath(); x.arc(px, py, 2.6, 0, Math.PI * 2);
      x.fillStyle = '#ffffff'; x.fill();
      /* vesicle release at the terminal */
      if (t > 0.9 && !HF_CFG.quiet) {
        for (let v = 0; v < 3; v++) {
          const va = Math.atan2(uy, ux) + (v - 1) * 0.5;
          const vd = (t - 0.9) * 60;
          x.beginPath(); x.arc(B.x + Math.cos(va) * (6 + vd), B.y + Math.sin(va) * (6 + vd), 1.4, 0, Math.PI * 2);
          x.fillStyle = hexA(HF_CFG.accent, gA(0.5 * (1 - (t - 0.9) * 8))); x.fill();
        }
      }
      if (k === 0 && now.calls[0] && HF_CFG.labels) {
        x.textBaseline = 'top'; x.font = '700 8px ' + FONT;
        x.fillStyle = hexA(now.calls[0].cat.color, 0.85);
        x.fillText(ellip(now.calls[0].name, 12), px + 9, py - 13);
      }
    }

    /* somata: workers get a big neuron, others are interneurons */
    nodes.forEach(function (nd, i) {
      const isWorker = i < now.workers.length;
      const wk = isWorker ? now.workers[i] : null;
      const fire = 0.5 + 0.5 * Math.sin(M_T * (1.1 + 1.8 * (wk ? wk.load : 0)) + nd.ph);
      const dk = nd.k || 1;
      const base = (isWorker ? 5.5 + 5 * (wk ? wk.load : 0) : 2.4) * dk;
      const col = isWorker ? wk.color : '#7f92b8';
      x.beginPath();
      /* dendrites */
      const dn = isWorker ? dens(7) : 3;
      for (let d = 0; d < dn; d++) {
        const da = nd.ph + d * 2.399;
        const dl = base * (2.2 + 0.8 * Math.sin(M_T * 0.9 + d));
        hline(x, nd.x, nd.y, nd.x + Math.cos(da) * dl, nd.y + Math.sin(da) * dl, hexA(col, gA(0.22)), 1);
      }
      if (isWorker && wk.load > 0.2) blitGlow(x, col, nd.x, nd.y, base * 5, 0.3 + 0.3 * fire);
      x.beginPath(); x.arc(nd.x, nd.y, base * (0.92 + 0.12 * fire), 0, Math.PI * 2);
      x.fillStyle = hexA(col, (isWorker ? 0.8 : 0.4) * (0.5 + 0.5 * dk)); x.fill();
      x.beginPath(); x.arc(nd.x, nd.y, base * 0.42, 0, Math.PI * 2);
      x.fillStyle = isWorker ? 'rgba(255,255,255,.85)' : 'rgba(200,210,230,.35)'; x.fill();
      if (isWorker && HF_CFG.labels) {
        x.textBaseline = 'top'; x.font = '700 8.5px ' + FONT;
        x.fillStyle = hexA(col, wk.load > 0.25 ? 0.9 : 0.45);
        x.fillText(ellip(wk.name, 10), nd.x + base + 5, nd.y - base - 9);
      }
    });

    const pw = Math.min(360, w * 0.30), ph = 92;
    taskPlate(x, 30, box.bot - ph - 10, pw, ph, now, HF_CFG.accent);

    x.textAlign = 'right';
    x.font = '500 9px ' + FONT; x.fillStyle = '#8d95a2';
    x.fillText('神经元 ' + nodes.length + ' · 突触 ' + fibers.length + ' · 调用 ' + now.calls.length + ' · 速率 ' + (now.rate || 0), w - 30, box.bot - 16);
    x.textAlign = 'left';
    sciFrame(x, box, HF_CFG.accent);
    statStrip(x, Math.max(30, w - 590), 44, 560, now, HF_CFG.accent);
    head(x, w, 'S Y N A P S E', '神经 · ' + now.phase, now.liveCount + ' 活跃 · ' + ellip(now.title, 24));
  }

  /* ============================================================
     CASCADE 瀑布 — one channel per worker; each tool call is a
     droplet that falls, then splashes in the basin.
     ============================================================ */
    function drawDashboard(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    const bg = bgLayer('cascade', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#1f7fa8');
      blitGlow(g, '#0e2438', w * 0.5, box.top, w * 0.62, 0.8);
    });
    x.drawImage(bg, 0, 0, w, h);

    const ws = now.workers.slice(0, 7);
    if (!ws.length) return;
    const cols = ws.length;
    const horizon = box.y + 40, floorY = box.bot - 54;
    const vanishX = box.cx;

    /* perspective floor: lines converge to a vanishing point, so the plane reads as depth */
    for (let i = -7; i <= 7; i++) {
      const fx = vanishX + i * (w * 0.11);
      hline(x, vanishX + i * 6, horizon, fx, floorY + 26, 'rgba(120,190,225,' + (M_HAIR ? 0.10 : 0.1) + ')', M_HAIR);
    }
    for (let r = 1; r <= 5; r++) {
      const tt = r / 5, yy = horizon + (floorY + 20 - horizon) * (tt * tt);
      hline(x, 0, yy, w, yy, 'rgba(120,190,225,' + (0.05 + 0.05 * tt) + ')', M_HAIR);
    }

    const spanW = Math.min(w - 80, cols * 235);
    const left = (w - spanW) / 2;
    const colW = spanW / cols;

    ws.forEach(function (wk, i) {
      const cxp = left + colW * (i + 0.5);
      const load = wk.load;
      const col = wk.color;
      const depth = 0.35 + 0.65 * (1 - Math.abs(i - (cols - 1) / 2) / Math.max(1, (cols - 1) / 2 || 1));
      const top = horizon + 14 + (1 - depth) * 26;

      hline(x, cxp, top - 4, cxp, floorY, hexA(col, gA(0.05 + 0.10 * load)), M_HAIR);
      blitGlow(x, col, cxp, top, colW * 0.44, (0.16 + 0.34 * load) * depth);
      blitGlow(x, col, cxp, floorY, colW * 0.40, (0.10 + 0.20 * load) * depth);

      x.textAlign = 'center'; x.textBaseline = 'top';
      x.font = '700 9px ' + FONT; x.fillStyle = hexA(col, (load > 0.25 ? 0.95 : 0.5) * depth + 0.1);
      x.fillText(ellip(wk.name, 10), cxp, top - 22);
      x.font = '500 8px ' + FONT; x.fillStyle = hexA(col, 0.45 * depth + 0.1);
      x.fillText(wk.calls.length ? (wk.calls.length + ' 调用') : (wk.state || ''), cxp, top - 11);
      x.textAlign = 'left';

      const amb = dens(load > 0.4 ? 20 : 10);
      for (let k = 0; k < amb; k++) {
        const seed = (i * 13 + k * 7) % 89;
        const ph = ((M_T * (0.22 + (seed % 5) * 0.02) * (0.6 + load) + seed * 0.37) % 1);
        const y = top + ph * (floorY - top);
        const spread = 0.35 + 0.65 * ph;
        const xoff = Math.sin(seed + ph * 5) * colW * 0.14 * spread;
        const len = (10 + (seed % 7) * 3.2) * spread;
        const al = (0.14 + 0.3 * load) * Math.sin(Math.PI * ph) * depth;
        x.strokeStyle = hexA(col, gA(al)); x.lineWidth = (seed % 3 === 0) ? 1 : M_HAIR;
        x.beginPath(); x.moveTo(cxp + xoff, y); x.lineTo(cxp + xoff + Math.sin(seed) * 2, y + len); x.stroke();
      }

      wk.calls.slice(0, 6).forEach(function (c, ci) {
        const ph = ((M_T * (0.20 + (ci % 3) * 0.03) + ci * 0.23) % 1);
        const y = top + ph * (floorY - top);
        const spread = 0.4 + 0.6 * ph;
        const dx = cxp + Math.sin(c.at * 0.001) * colW * 0.12 * spread;
        const r = (3.4 + (c.idx === 0 ? 1.6 : 0)) * spread;
        blitGlow(x, c.cat.color, dx, y, r * 3.4, (0.42 + 0.25 * (c.idx === 0 ? 1 : 0)) * depth);
        x.beginPath();
        x.moveTo(dx, y - r * 2.1);
        x.quadraticCurveTo(dx + r, y - r * 0.2, dx, y + r * 0.9);
        x.quadraticCurveTo(dx - r, y - r * 0.2, dx, y - r * 2.1);
        x.fillStyle = hexA(c.cat.color, 0.92); x.fill();
        if (c.idx === 0 && HF_CFG.labels && ph < 0.55) {
          x.textAlign = 'left'; x.textBaseline = 'top';
          x.font = '700 8px ' + FONT; x.fillStyle = hexA(c.cat.color, 0.92);
          x.fillText(ellip(c.name, 11), dx + r + 4, y - 10);
          if (c.ms) {
            x.font = '500 7px ' + FONT; x.fillStyle = 'rgba(168,176,190,.62)';
            x.fillText(Math.round(c.ms) + 'ms', dx + r + 4, y);
          }
        }
      });

      const fresh = wk.calls[0];
      if (fresh && !HF_CFG.quiet && fresh.age < 6) {
        const kk = 1 - fresh.age / 6;
        for (let r2 = 0; r2 < 3; r2++) {
          x.beginPath();
          x.ellipse(cxp, floorY, colW * 0.08 + r2 * colW * 0.12 * (1 - kk), (2 + r2 * 3.4) * (1 - kk), 0, 0, Math.PI * 2);
          x.strokeStyle = hexA(fresh.cat.color, gA(0.4 * kk * (1 - r2 / 3))); x.lineWidth = M_HAIR; x.stroke();
        }
      }
    });

    const pw = Math.min(400, w * 0.30), ph = 92;
    taskPlate(x, (w - pw) / 2, box.y + 4, pw, ph, now, HF_CFG.accent, 17);
    x.textAlign = 'right';
    x.font = '500 9px ' + FONT; x.fillStyle = '#8d95a2';
    x.fillText('通道 ' + cols + ' · 调用 ' + now.calls.length + ' · 速率 ' + (now.rate || 0), w - 30, box.bot - 8);
    x.textAlign = 'left';
    sciFrame(x, box, HF_CFG.accent);
    statStrip(x, Math.max(30, w - 590), 44, 560, now, HF_CFG.accent);
    head(x, w, 'C A S C A D E', '瀑布 · ' + cols + ' 流', now.liveCount + ' 活跃 · ' + ellip(now.title, 24));
  }

  /* ============================================================
     AURORA 极光 — ribbons are workers; every call becomes a knot
     of light travelling along its ribbon.
     ============================================================ */
  function drawAurora(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);

    const bg = bgLayer('aurora', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#2b3fa8');
      blitGlow(g, '#101a3a', w * 0.5, box.cy, w * 0.62, 0.7);
      blitGlow(g, '#1a1430', w * 0.22, box.cy + box.h * 0.2, w * 0.4, 0.4);
    });
    x.drawImage(bg, 0, 0, w, h);

    const ws = now.workers.slice(0, 6);
    const bands = Math.max(3, ws.length);
    const t = HF_CFG.quiet ? 0 : M_T;

    ws.forEach(function (wk, b) {
      const zz = (b / Math.max(1, bands - 1)) * 2 - 1;
      const kk = 1 / (1 + zz * 0.35);
      const yBase = box.cy + (box.y + 56 + (box.h - 120) * ((b + 0.5) / bands) - box.cy) * (0.78 + 0.22 * kk) - zz * 12;
      const load = wk.load;
      const hue = wk.color || HF_CFG.accent;
      const parallax = HF_CFG.quiet ? 0 : Math.sin(M_T * 0.11 + b) * 18 * zz;
      const amp = (20 + 26 * load) * kk;
      const thick = (26 + 40 * load) * kk;

      const g2 = x.createLinearGradient(0, yBase - thick, 0, yBase + thick);
      g2.addColorStop(0, hexA(hue, 0));
      g2.addColorStop(0.45, hexA(hue, gA((0.14 + 0.1 * load) * (0.5 + 0.5 * kk))));
      g2.addColorStop(0.55, hexA(hue, gA((0.2 + 0.12 * load) * (0.5 + 0.5 * kk))));
      g2.addColorStop(1, hexA(hue, 0));
      x.beginPath();
      x.moveTo(parallax, yBase);
      for (let px = 0; px <= w; px += 20) {
        x.lineTo(px, yBase + Math.sin(px * 0.0040 + t * 0.45 + b * 1.1) * amp * 0.55
          + Math.sin(px * 0.0011 + t * 0.2 + b) * amp);
      }
      for (let px = w; px >= 0; px -= 20) {
        x.lineTo(px, yBase + thick + Math.sin(px * 0.0040 + t * 0.45 + b * 1.1) * amp * 0.55
          + Math.sin(px * 0.0011 + t * 0.2 + b) * amp);
      }
      x.closePath(); x.fillStyle = g2; x.fill();
      x.beginPath();
      for (let px = 0; px <= w; px += 20) {
        const yy = yBase + Math.sin(px * 0.0040 + t * 0.45 + b * 1.1) * amp * 0.55
          + Math.sin(px * 0.0011 + t * 0.2 + b) * amp;
        if (px === 0) x.moveTo(px, yy); else x.lineTo(px, yy);
      }
      x.strokeStyle = hexA(hue, gA(0.22 + 0.2 * load)); x.lineWidth = 1.1; x.stroke();

      /* knots = that worker's calls travelling along the ribbon */
      wk.calls.slice(0, 7).forEach(function (c, ci) {
        const prog = ((c.at * 0.00004 + t * (0.03 + 0.02 * load) + ci * 0.13) % 1);
        const px = prog * w;
        const yy = yBase + Math.sin(px * 0.0040 + t * 0.45 + b * 1.1) * amp * 0.55
          + Math.sin(px * 0.0011 + t * 0.2 + b) * amp + thick * 0.35;
        const r = c.idx === 0 ? 4.2 : 2.6;
        blitGlow(x, c.cat.color, px, yy, r * (c.idx === 0 ? 6 : 3.4), c.idx === 0 ? 0.6 : 0.32);
        x.beginPath(); x.arc(px, yy, r, 0, Math.PI * 2);
        x.fillStyle = hexA(c.cat.color, 0.95); x.fill();
        if (c.idx === 0 && HF_CFG.labels) {
          x.textBaseline = 'top'; x.textAlign = 'left';
          x.font = '700 8.5px ' + FONT; x.fillStyle = hexA(c.cat.color, 0.95);
          x.fillText(ellip(c.name, 12), px + r + 5, yy - 10);
          if (c.ms) {
            x.font = '500 7.5px ' + FONT; x.fillStyle = 'rgba(165,172,184,.65)';
            x.fillText(c.ms >= 1000 ? (c.ms / 1000).toFixed(1) + 's' : Math.round(c.ms) + 'ms', px + r + 5, yy + 1);
          }
        }
      });

      if (HF_CFG.labels) {
        x.textBaseline = 'top'; x.textAlign = 'left';
        x.font = '700 9px ' + FONT; x.fillStyle = hexA(hue, load > 0.25 ? 0.85 : 0.4);
        x.fillText(ellip(wk.name, 11), 16, yBase - 14);
      }
    });

    const pw = Math.min(380, w * 0.30), ph = 88;
    taskPlate(x, 30, box.bot - ph - 14, pw, ph, now, HF_CFG.accent, 17);

    x.textAlign = 'right';
    x.font = '500 9px ' + FONT; x.fillStyle = '#8d95a2';
    x.fillText('光带 ' + bands + ' · 调用 ' + now.calls.length + ' · 速率 ' + (now.rate || 0), w - 30, box.bot - 12);
    x.textAlign = 'left';
    sciFrame(x, box, HF_CFG.accent);
    statStrip(x, Math.max(30, w - 590), 44, 560, now, HF_CFG.accent);
    head(x, w, 'A U R O R A', '极光 · ' + bands + ' 带', now.liveCount + ' 活跃 · ' + ellip(now.title, 24));
  }

  /* ---------- frame driver ---------- */
  function drawModeFrame(now) {
    try {
      if (HF_MODE !== 'flow') {
        const c = ensureModeCanvas();
        if (c) {
          const n = performance.now();
          M_DT = Math.min(0.06, Math.max(0.004, (n - M_PREV) / 1000 || 0.016));
          M_PREV = n;
          if (!HF_CFG.quiet) M_T += M_DT;

          /* adaptive quality: protect the frame budget on weak GPUs */
          M_FRAMES++;
          if (n - M_FPS_AT > 900) {
            M_FPS = M_FRAMES * 1000 / (n - M_FPS_AT);
            M_FRAMES = 0; M_FPS_AT = n;
            const cap = perfTier() === 'gpu' ? 1 : perfTier() === 'saver' ? 0.45 : 0.8;
            let want = M_FPS < 24 ? M_QP - 0.18 : M_FPS < 38 ? M_QP - 0.06 : M_FPS > 52 ? M_QP + 0.08 : M_QP;
            M_QP = Math.max(0.35, Math.min(cap, want));
          }

          const tierNow = perfTier();
          const dprMax = tierNow === 'gpu' ? 2 : tierNow === 'saver' ? 1 : 1.5;
          M_HAIR = 1 / Math.max(1, Math.min(window.devicePixelRatio || 1, dprMax));
          const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, dprMax)) * (M_QP < 0.6 ? 0.9 : 1);
          const w = Math.max(10, c.clientWidth), h = Math.max(10, c.clientHeight);
          if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
          const x = c.getContext('2d');
          const fx = ensureFX(w, h, dpr);
          const s = fx.scene.getContext('2d');
          s.setTransform(dpr, 0, 0, dpr, 0, 0);
          s.clearRect(0, 0, w, h);
          s.globalAlpha = 1; s.setLineDash([]); s.textAlign = 'left';
          if (HF_MODE === 'cloud') drawCloud(s, w, h, dpr);
          else if (HF_MODE === 'orbital') drawOrbital(s, w, h, dpr);
          else if (HF_MODE === 'grid') drawGrid(s, w, h, dpr);
          else if (HF_MODE === 'dash') drawDashboard(s, w, h, dpr);
          else if (HF_MODE === 'aurora') drawAurora(s, w, h, dpr);
          composite(x, c, fx, M_QP);
          if (HF_TRANS.from) {
            const ageT = performance.now() - HF_TRANS.start;
            if (ageT < 380) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = Math.max(0, 1 - ageT / 380); x.drawImage(HF_TRANS.from, 0, 0); x.globalAlpha = 1; }
            else HF_TRANS.from = null;
          }
        }
      }
    } catch (e) {
      try { fetch('/debug/state?err=' + encodeURIComponent('MODE:' + String(e && e.message || e).slice(0, 180)), { cache: 'no-store' }).catch(function () {}); } catch (e2) {}
    }
    if (HF_MODE === 'flow') setTimeout(drawModeFrame, 250); else requestAnimationFrame(drawModeFrame);
  }(function initSettings() {
    const st = document.createElement('style');
    st.textContent = [
      '#hf-settings-btn{position:fixed;top:66px;right:96px;z-index:61;background:#0b0c0f;border:1px solid #3a3e46;',
      '  color:#b9bec7;padding:4px 10px;font:10px/1.3 ' + FONT + ';letter-spacing:.08em;cursor:pointer;user-select:none;',
      '  transition:color .15s,border-color .15s,background .15s}',
      '#hf-settings-btn:hover{color:#fff;border-color:#cfd2d8;background:#15181d}',
      '#cpanel{--hp:' + HF_CFG.accent + '}',
      '#cpanel .body{max-height:calc(100vh - 130px);overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;',
      '  scrollbar-width:thin;scrollbar-color:#2b2f36 transparent}',
      '#cpanel .body::-webkit-scrollbar{width:7px}',
      '#cpanel .body::-webkit-scrollbar-track{background:transparent}',
      '#cpanel .body::-webkit-scrollbar-thumb{background:#2b2f36;border-radius:4px}',
      '#cpanel .body::-webkit-scrollbar-thumb:hover{background:#3d434c}',
      '.hfs-sec{border-bottom:1px solid #22252b;padding:9px 0 11px}',
      '.hfs-sec:last-child{border-bottom:0}',
      '.hfs-h{font:800 9.5px ' + FONT + ';letter-spacing:.12em;color:#e8eaee;margin-bottom:7px;',
      '  display:flex;justify-content:space-between;align-items:baseline;gap:6px}',
      '.hfs-h em{font:600 8.5px ' + FONT + ';color:#6b6f78;font-style:normal;letter-spacing:.04em;white-space:nowrap}',
      '.hfs-modes{display:grid;grid-template-columns:1fr 1fr;gap:4px}',
      '.hfs-mb{display:flex;align-items:center;gap:6px;background:#12141a;border:1px solid #2b2f36;color:#b9bec7;',
      '  font:600 9.5px ' + FONT + ';padding:5px 7px;cursor:pointer;text-align:left;transition:.14s;line-height:1.25}',
      '.hfs-mb:hover{border-color:#4a4f59;color:#fff;background:#171a20}',
      '.hfs-mb.on{border-color:var(--hp);color:#fff;background:#181c23}',
      '.hfs-mb i{width:6px;height:6px;border-radius:50%;background:#3a3e46;flex:none;transition:.14s}',
      '.hfs-mb.on i{background:var(--hp);box-shadow:0 0 7px var(--hp)}',
      '.hfs-sw{display:flex;gap:7px;flex-wrap:wrap;align-items:center}',
      '.hfs-sw span{width:18px;height:18px;border-radius:50%;cursor:pointer;transition:transform .12s,box-shadow .12s}',
      '.hfs-sw span:hover{transform:scale(1.16)}',
      '.hfs-sw span.on{box-shadow:0 0 0 2px #f4f5f7}',
      '.hfs-row{display:flex;align-items:center;gap:8px;color:#8d939c;font:10px ' + FONT + ';margin-top:8px}',
      '.hfs-row b{color:#cfd2d8;font-weight:700;min-width:30px;text-align:right;font-variant-numeric:tabular-nums}',
      '.hfs-row input[type=range]{flex:1;accent-color:var(--hp);height:14px;cursor:pointer}',
      '.hfs-row input[type=color]{width:28px;height:18px;border:1px solid #3a3e46;background:#12141a;padding:0;cursor:pointer}',
      '.hfs-row select{flex:1;background:#12141a;color:#cfd2d8;border:1px solid #3a3e46;font:10px ' + FONT + ';padding:3px;cursor:pointer}',
      '.hfs-chk{display:flex;align-items:center;gap:7px;color:#8d939c;font:10px ' + FONT + ';cursor:pointer;margin-top:7px;user-select:none}',
      '.hfs-chk:hover{color:#cfd2d8}',
      '.hfs-chk input{accent-color:var(--hp);cursor:pointer;margin:0}',
      '.hfs-btn{background:#12141a;border:1px solid #2b2f36;color:#b9bec7;font:600 9.5px ' + FONT + ';padding:5px 10px;',
      '  cursor:pointer;transition:.14s}',
      '.hfs-btn:hover{border-color:#4a4f59;color:#fff}'
    ].join('');
    document.head.appendChild(st);

    const btn = document.createElement('div');
    btn.id = 'hf-settings-btn';
    btn.textContent = '设置';
    btn.onclick = function () {
      const cp = document.getElementById('cpanel');
      if (!cp) return;
      cp.classList.toggle('open');
      if (cp.classList.contains('open')) { try { syncPanel(); } catch (e) {} try { syncControls(); } catch (e) {} }
      btn.style.color = cp.classList.contains('open') ? '#fff' : '';
    };
    document.body.appendChild(btn);

    const cp = document.getElementById('cpanel');
    const body = cp && cp.querySelector('.body');
    if (!body) { setHfMode(HF_MODE); requestAnimationFrame(drawModeFrame); return; }

    /* wheel must scroll the panel even when a parent swallows the event */
    body.addEventListener('wheel', function (e) {
      const before = body.scrollTop;
      body.scrollTop += e.deltaY;
      if (body.scrollTop !== before) { e.preventDefault(); e.stopPropagation(); }
    }, { passive: false });

    const SEC = function (title, note) {
      const s = document.createElement('div');
      s.className = 'hfs-sec';
      const h = document.createElement('div');
      h.className = 'hfs-h';
      h.appendChild(document.createTextNode(title));
      if (note) { const em = document.createElement('em'); em.textContent = note; h.appendChild(em); }
      s.appendChild(h);
      return s;
    };

    /* ---- 1. display mode ---- */
    const secMode = SEC('显示模式 / MODE', MODE_LIST.length + ' 种');
    const grid = document.createElement('div');
    grid.className = 'hfs-modes';
    MODE_LIST.forEach(function (m) {
      const b = document.createElement('button');
      b.className = 'hfs-mb';
      b.dataset.mode = m.id;
      b.appendChild(document.createElement('i'));
      b.appendChild(document.createTextNode(m.name));
      b.onclick = function () { setHfMode(m.id); };
      grid.appendChild(b);
    });
    secMode.appendChild(grid);

    /* ---- 2. accent colour ---- */
    const secColor = SEC('主色 / ACCENT', '点击改色');
    const swWrap = document.createElement('div');
    swWrap.className = 'hfs-sw';
    const PALETTE = ['#8fe3ff', '#98e0cf', '#f0a6c6', '#ffd166', '#a78bfa', '#7ef0a8', '#ff9f68', '#e8eaee'];
    PALETTE.forEach(function (c) {
      const sp = document.createElement('span');
      sp.style.background = c;
      sp.dataset.color = c;
      sp.title = c;
      sp.onclick = function () { setAccent(c); };
      swWrap.appendChild(sp);
    });
    const custom = document.createElement('input');
    custom.type = 'color';
    custom.value = HF_CFG.accent;
    custom.title = '自定义颜色';
    custom.oninput = function () { setAccent(custom.value, true); };
    swWrap.appendChild(custom);
    secColor.appendChild(swWrap);

    /* ---- 3. density / glow ---- */
    const secFeel = SEC('观感 / FEEL', '即时生效');
    const dRow = document.createElement('div');
    dRow.className = 'hfs-row';
    dRow.appendChild(document.createTextNode('密度'));
    const dIn = document.createElement('input');
    dIn.type = 'range'; dIn.min = '0.4'; dIn.max = '1.6'; dIn.step = '0.05'; dIn.value = HF_CFG.density;
    const dOut = document.createElement('b');
    dOut.textContent = Number(HF_CFG.density).toFixed(2);
    dIn.oninput = function () { HF_CFG.density = parseFloat(dIn.value); dOut.textContent = HF_CFG.density.toFixed(2); hfSaveCfg(); };
    dRow.appendChild(dIn); dRow.appendChild(dOut);
    secFeel.appendChild(dRow);

    const gRow = document.createElement('div');
    gRow.className = 'hfs-row';
    gRow.appendChild(document.createTextNode('辉光'));
    const gIn = document.createElement('input');
    gIn.type = 'range'; gIn.min = '0'; gIn.max = '1.4'; gIn.step = '0.05'; gIn.value = HF_CFG.glow;
    const gOut = document.createElement('b');
    gOut.textContent = Number(HF_CFG.glow).toFixed(2);
    gIn.oninput = function () { HF_CFG.glow = parseFloat(gIn.value); gOut.textContent = HF_CFG.glow.toFixed(2); hfSaveCfg(); };
    gRow.appendChild(gIn); gRow.appendChild(gOut);
    secFeel.appendChild(gRow);

    const lChk = document.createElement('label');
    lChk.className = 'hfs-chk';
    const lIn = document.createElement('input');
    lIn.type = 'checkbox'; lIn.checked = !!HF_CFG.labels;
    lIn.onchange = function () { HF_CFG.labels = lIn.checked; hfSaveCfg(); };
    lChk.appendChild(lIn);
    lChk.appendChild(document.createTextNode('显示标签与名称'));
    secFeel.appendChild(lChk);

    const qChk = document.createElement('label');
    qChk.className = 'hfs-chk';
    const qIn = document.createElement('input');
    qIn.type = 'checkbox'; qIn.checked = !!HF_CFG.quiet;
    qIn.onchange = function () { HF_CFG.quiet = qIn.checked; hfSaveCfg(); };
    qChk.appendChild(qIn);
    qChk.appendChild(document.createTextNode('减少动效（低干扰）'));
    secFeel.appendChild(qChk);

    /* ---- 4. performance ---- */
    const secPerf = SEC('性能 / PERFORMANCE', '热切换');
    const pRow = document.createElement('div');
    pRow.className = 'hfs-row';
    const pSel = document.createElement('select');
    [['auto', '自动 · 按机器适配'], ['gpu', '电影 · 高画质'], ['balanced', '标准 · 平衡'], ['saver', '省电 · 低占用']].forEach(function (o) {
      const op = document.createElement('option');
      op.value = o[0]; op.textContent = o[1]; op.selected = HF_CFG.perf === o[0];
      pSel.appendChild(op);
    });
    pSel.onchange = function () { HF_CFG.perf = pSel.value; hfSaveCfg(); };
    pRow.appendChild(pSel);
    secPerf.appendChild(pRow);
    const pInfo = document.createElement('div');
    pInfo.className = 'hfs-row';
    pInfo.style.cssText = 'font-size:9px;color:#6b6f78;margin-top:5px';
    const pInfoTxt = document.createElement('span');
    pInfoTxt.style.cssText = 'flex:1';
    pInfo.appendChild(pInfoTxt);
    secPerf.appendChild(pInfo);
    const TIER_CN = { gpu: '电影', balanced: '标准', saver: '省电' };
    function refreshPerfInfo() {
      const tr = perfTier();
      pInfoTxt.textContent = '当前生效：' + (TIER_CN[tr] || tr) +
        ' · ' + Math.round(M_FPS || 0) + 'fps · 细节 ' + Math.round(M_QP * 100) + '%';
    }
    refreshPerfInfo();
    setInterval(function () { if (document.getElementById('cpanel').classList.contains('open')) refreshPerfInfo(); }, 1200);

    const rRow = document.createElement('div');
    rRow.style.cssText = 'display:flex;gap:6px;margin-top:9px';
    const rBtn = document.createElement('button');
    rBtn.className = 'hfs-btn';
    rBtn.textContent = '恢复默认观感';
    rBtn.onclick = function () {
      HF_CFG.accent = '#8fe3ff'; HF_CFG.density = 1; HF_CFG.glow = 1;
      HF_CFG.labels = true; HF_CFG.quiet = false; HF_CFG.perf = 'auto';
      hfSaveCfg(); syncControls(); applyAccentVar();
    };
    rRow.appendChild(rBtn);
    secPerf.appendChild(rRow);

    body.insertBefore(secPerf, body.firstChild);
    body.insertBefore(secFeel, body.firstChild);
    body.insertBefore(secColor, body.firstChild);
    body.insertBefore(secMode, body.firstChild);

    function applyAccentVar() {
      try { cp.style.setProperty('--hp', HF_CFG.accent); } catch (e) {}
      if (custom) custom.value = HF_CFG.accent;
      swWrap.querySelectorAll('span').forEach(function (s) {
        s.classList.toggle('on', String(s.dataset.color).toLowerCase() === String(HF_CFG.accent).toLowerCase());
      });
    }
    function syncControls() {
      dIn.value = HF_CFG.density; dOut.textContent = Number(HF_CFG.density).toFixed(2);
      gIn.value = HF_CFG.glow; gOut.textContent = Number(HF_CFG.glow).toFixed(2);
      lIn.checked = !!HF_CFG.labels;
      qIn.checked = !!HF_CFG.quiet;
      pSel.value = HF_CFG.perf;
      try { refreshPerfInfo(); } catch (e) {}
      applyAccentVar();
      grid.querySelectorAll('.hfs-mb').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === HF_MODE); });
    }
    function setAccent(c, fromPicker) {
      HF_CFG.accent = c;
      hfSaveCfg();
      applyAccentVar();
      if (!fromPicker) { try { custom.value = c; } catch (e) {} }
    }
    window.__hfSyncPanel = syncControls;

    setHfMode(HF_MODE);
    requestAnimationFrame(drawModeFrame);
  })();

  let target = null, cameraOn = null;

  function driveParams(st) {
    const tot = st.totals || {};
    // instantaneous load: events in the last 4s (?? events ??full) or a running tool
    const short = clamp(st.rateShort || 0, 0, 999);
    const running = PROBE ? 0 : clamp(tot.activeTools || 0, 0, 9);
    const hkNow = LAST_STATE && LAST_STATE.hook;
    const hookFloor = (hkNow && hkNow.at && (Date.now() - hkNow.at) < (hkNow.event === 'PreToolUse' ? 5000 : 3000)) ? 0.85 : 0;
    const agNow = LAST_STATE && (LAST_STATE.agents || []).some(a =>
      a && a.active && /干活|思考|执行中|输出/.test(String(a.state || '')) &&
      (Date.now() - (a.at || 0)) < 45 * 1000) ? 0.7 : 0;
    const ext = Math.max(Date.now() < extBusyUntil ? 0.85 : 0, hookFloor, agNow);
    const t = clamp(Math.max(short / 2, running, ext), 0, 1);
    const errs = clamp(tot.errors || 0, 0, 40);
    AC_TARGET = t;
    target = {
      tempo: 0.40 + 2.10 * t,
      ringSpeed: 3.0 * t,
      ringPause: 3.0 - 2.8 * t,
      dataFlicker: 4.0 * t,
      webSpin: 1.5 * t,
      webPulseAmp: 0.9 * t,
      runnerCount: 620 * t,
      runnerSpeed: 0.85 * t,
      cometPerBeat: 2.6 * t,
      cometBurst: 8 * t,
      cometTrickle: 2.5 * t,
      beamBright: 2.4 * t,
      beamGlow: 3.5 * t,
      beamLen: 0.2 + 1.6 * t,
      beamBounce: 2 * t,
      dashBright: 2 * t,
      hazeCount: 18 * t,
      hazeBright: 2.4 * t,
      burstRate: 3.5 * t,
      burstSize: 3 * t,
      burstBright: 2.4 * t,
      flareRate: 3.5 * t + Math.min(1.2, errs * 0.25),
      flareBright: 2 * t,
      rimBright: 0.12 + 1.8 * t,
      // camera: shots already push in; multiplier stays small (default ceiling 0.18 ????.12?)
      camZoom: ZOOM_MAX * 0.6 + ZOOM_MAX * 0.4 * t,
    };
    // cap the built-in shots too, so no close-up can exceed SHOT_CAP before the multiplier
    try { if (typeof shots !== 'undefined' && shots.length) for (const sh of shots) if (sh.z > SHOT_CAP) sh.z = SHOT_CAP; } catch (e) {}
    const cam = t > 0.08 ? 1 : 0;
    if (cam !== cameraOn) { cameraOn = cam; try { setParam('camera', cam, true); } catch (e) {} }
  }

  function pulse(b) {
    if (!b) return;
    const n = Math.min(5, (b.tools || 0) + (b.turns || 0) * 2);
    for (let i = 0; i < n; i++) setTimeout(() => { try { onBeat(); } catch (e) {} }, i * 70);
  }

  const HEAVY = new Set(['runnerCount', 'hazeCount', 'beamGlow', 'flareRate', 'burstRate', 'cometBurst', 'cometTrickle']);
  const LOAD = WALL ? 0.45 : 1;          // wallpaper mode runs lighter: it is on screen all day
  let quality = 1;                       // auto-drops when the frame rate sags

  setInterval(() => {
    if (!target) return;
    try {
      for (const k in target) {
        const cur = C[k];
        const slow = k === 'tempo' || k === 'ringSpeed' || k === 'ringPause';
        const tgt = HEAVY.has(k) ? target[k] * quality * LOAD : target[k];
        const tau = slow ? 0.42 : 0.20;                    // seconds to reach ~63% of the gap
        const kk = 1 - Math.exp(-0.12 / tau);              // the loop runs every 120 ms
        const next = cur + (tgt - cur) * kk;
        if (Math.abs(next - cur) > 0.003) setParam(k, next, true);
      }
    } catch (e) {}
  }, 120);

  /* ---------- 8. live feed ---------- */
  function connect() {
    try {
      const es = new EventSource('/stream');
      es.addEventListener('state', (ev) => {
        try {
          const st = JSON.parse(ev.data);
          ingest(st);
          lastStateAt = Date.now();
          driveParams(st);
          renderPanels(st);
          pulse(st.bursts);
        } catch (e) {}
      });
      es.onerror = () => setTimeout(connect, 1500);
    } catch (e) { setTimeout(connect, 1500); }
  }
  connect();
  /* 首屏立即用最新真实状态播种（避免 SSE 第一条到达前面板显示占位值） */
  (async function seedState() {
    try {
      const st = await (await fetch('/state', { cache: 'no-store' })).json();
      ingest(st); driveParams(st); renderPanels(st);
    } catch (e) {}
  })();

  /* 诊断：把页面 hidden 状态与 JS 错误报给服务端（/stats 里可见） */
  try {
    setInterval(() => {
      fetch('/debug/state?h=' + (document.hidden ? 1 : 0) + '&w=' + window.innerWidth + '&h2=' + window.innerHeight + '&dpr=' + (window.devicePixelRatio || 1) + '&fps=' + (HF_FPS_CUR || 0).toFixed(1) + '&mode=' + HF_MODE + '&ag=' + (typeof hfModeAgents === 'function' ? hfModeAgents().length : -1) + '&ver=' + HF_VER, { cache: 'no-store' }).catch(() => {});
    }, 5000);
    window.addEventListener('error', (e) => {
      try { fetch('/debug/state?err=' + encodeURIComponent((e.message || 'err') + ' @ ' + (e.filename || '') + ':' + (e.lineno || 0)), { cache: 'no-store' }).catch(() => {}); } catch (e2) {}
    });
    window.addEventListener('unhandledrejection', (e) => {
      try { fetch('/debug/state?err=' + encodeURIComponent('reject: ' + (e.reason && e.reason.message || e.reason)), { cache: 'no-store' }).catch(() => {}); } catch (e2) {}
    });
  } catch (e) {}

  /* 锁屏/切后台回来：WebView 可能被挂起，数据陈旧就强制重载页面 */
  let lastStateAt = Date.now();
  const recoverIfStale = () => {
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - lastStateAt > 60000) location.reload();
  };
  document.addEventListener('visibilitychange', recoverIfStale);
  window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
  setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - lastStateAt > 90000) location.reload(); }, 15000);

  /* ---------- 9. standby = slow motion, not a freeze ----------
     The whole simulation advances through dt inside frame(). In standby we feed it
     a clock that runs at 10% speed: the disc keeps its slow idle drift, the "breathing"
     layers settle, and everything still fades out because dt stays > 0.
     At full activity the clock runs at real time again. */
  /* wallpaper mode: force DPR 1 ??a 4K screen at DPR2 allocates 7680?4320 buffers (??30 MB each) */
  if (WALL) {
    try {
      Object.defineProperty(window, 'devicePixelRatio', { get: () => 0.95, configurable: true });
      setTimeout(() => { try { resizeAll(); } catch (e) {} }, 400);
    } catch (e) {}
  }
  if (WALL) {
    const origRAF = window.requestAnimationFrame.bind(window);
    let nextSlot = 0;
    window.requestAnimationFrame = (cb) => {
      const now = performance.now();
      let ms = document.hidden ? 500 : Math.round(32 + 40 * Math.pow(1 - AC, 1.6));
      if (HF_CFG.perf === 'saver') ms = Math.round(ms * 1.8); else if (HF_CFG.perf === 'gpu') ms = Math.round(ms * 0.65);
      const wait = Math.max(0, nextSlot - now);
      nextSlot = Math.max(now, nextSlot) + ms;
      return setTimeout(() => origRAF(cb), wait);
    };
  }


  /* ---------- 9b. 宿主数据（系统状态 / 暂停）---------- */
  let HF_SYS = null, HF_PAUSED = false;
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'sysinfo') {
      HF_SYS = d;
    } else if (d.type === 'pause') {
      HF_PAUSED = !!d.paused;
    } else if (d.type === 'properties' && d.values) {
      const v = d.values;
      try {
        if ('viewMode' in v) { const map = ['flow', 'cloud', 'orbital', 'grid', 'dash', 'aurora']; setHfMode(map[Number(v.viewMode)] || 'flow'); }
        if ('renderQuality' in v) HF_CFG.perf = ['saver', 'balanced', 'gpu'][Number(v.renderQuality)] || 'balanced';
        if ('themeColor' in v) { const cs = ['', '#b8a2ff', '#81d9ff', '#78e6c1', '#ffc6a5', '#ff98c8']; const c = cs[Number(v.themeColor)]; if (c) HF_CFG.accent = c; }
        if ('detailDensity' in v) HF_CFG.density = Math.max(0.4, Math.min(1.6, Number(v.detailDensity) / 100));
        if ('sceneLabels' in v) HF_CFG.labels = !!v.sceneLabels;
        if ('reducedMotion' in v) HF_CFG.quiet = !!v.reducedMotion;
        if ('desktopPanels' in v) { const b = document.getElementById('hf-bottom'); if (b) b.style.display = v.desktopPanels ? '' : 'none'; }
        hfSaveCfg();
      } catch (e) {}
    }
  });

  const prevFrame = frame;
  let realLast = performance.now();
  let fakeT = last;                       // `last` is HALOFLUX's own frame clock
  let fpsEMA = 60, qFrames = 0;
  let idleSleep = false;
  frame = function (now) {
    // 空闲休眠：60 秒没有任何状态推送就停渲染（壁纸省电），有数据自动恢复
    if (!idleSleep && Date.now() - lastStateAt > 60000) {
      idleSleep = true;
      try { console.log('[hud] idle sleep'); } catch (e) {}
    } else if (idleSleep && Date.now() - lastStateAt < 5000) {
      idleSleep = false;
      realLast = now;
      try { console.log('[hud] idle wake'); } catch (e) {}
    }
    if (idleSleep || HF_PAUSED) { setTimeout(() => frame(performance.now()), HF_PAUSED ? 2000 : 1000); return; }
    const dt = Math.min(0.05, (now - realLast) / 1000);
    realLast = now;
    // adaptive quality: heavy particles/beams back off before the frame rate sags
    if (dt > 0) fpsEMA = fpsEMA * 0.92 + (1 / dt) * 0.08;
    if (++qFrames >= 40) {
      qFrames = 0;
      if (fpsEMA < 46 && quality > 0.35) quality = Math.max(0.35, quality - 0.1);
      else if (fpsEMA > 56 && quality < 1) quality = Math.min(1, quality + 0.05);
    }
    if (WALL) quality = Math.min(quality, 0.6);
    if (HF_CFG.perf === 'saver') quality = Math.min(quality, 0.35);
    // activity envelope: fast attack (~0.12 s), gentle release (~0.85 s) -> no hard on/off
    const kUp = 1 - Math.exp(-dt / 0.12);
    const kDn = 1 - Math.exp(-dt / 0.85);
    AC += (AC_TARGET - AC) * (AC_TARGET > AC ? kUp : kDn);
    const ease = AC * AC * (3 - 2 * AC);                    // smoothstep 0..1
    const speed = 0.10 + 0.90 * ease;                       // was: 0.10 -> 1.00 in one frame
    fakeT += dt * 1000 * speed;
    if (HF_MODE === 'flow') prevFrame(fakeT); else requestAnimationFrame(frame);
  };

  /* ---------- 10. local player (QQ Music / Spotify / any SMTC app) ---------- */
  const styleEl = document.createElement('style');
  styleEl.textContent = `
  #dsh-media{position:fixed;top:58px;left:0;z-index:60;min-width:250px;max-width:340px;
    background:#0b0c0f;border:1px solid var(--line2,#3a3e46);border-left:0;padding:9px 12px 9px 14px;
    font-family:${F};color:var(--text,#cfd2d8);pointer-events:auto}
  #dsh-media .lbl{font-size:8px;letter-spacing:1.6px;color:#6b6f78}
  #dsh-media .tt{font-size:12px;font-weight:800;color:#f4f5f7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px}
  #dsh-media .ar{font-size:9px;color:#9a9ea7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
  #dsh-media .ctl{display:flex;gap:6px;margin-top:7px;align-items:center}
  #dsh-media button{background:#15171b;color:var(--text,#cfd2d8);border:1px solid var(--line2,#3a3e46);
    font:inherit;font-size:10px;padding:3px 8px;cursor:pointer;line-height:1.2}
  #dsh-media button:hover{border-color:#cfd2d8;color:#fff}
  #dsh-media .st{margin-left:auto;font-size:8px;letter-spacing:1px;color:#98e0cf}
  `;
  document.head.appendChild(styleEl);

  const mediaEl = document.createElement('div');
  mediaEl.id = 'dsh-media';
  mediaEl.innerHTML = `<div class="lbl">正在播放 · 本地播放器</div>
    <div class="tt" id="mTitle">--</div>
    <div class="ar" id="mArtist">--</div>
    <div class="ctl">
      <button data-act="prev">上一首</button>
      <button data-act="toggle">播放 / 暂停</button>
      <button data-act="next">下一首</button>
      <span class="st" id="mState">--</span>
    </div>`;
  document.body.appendChild(mediaEl);

  // player is collapsible: hidden by default, toggled by the top-right button
  mediaEl.style.display = 'none';
  const mediaToggle = document.createElement('div');
  mediaToggle.id = 'dsh-media-toggle';
  mediaToggle.textContent = '♪ 播放器';
  document.body.appendChild(mediaToggle);
  const toggleCss = document.createElement('style');
  toggleCss.textContent = '#dsh-media-toggle{position:fixed;top:66px;right:14px;z-index:61;' +
    'background:#0b0c0f;border:1px solid var(--line2,#3a3e46);color:#b9bec7;padding:4px 10px;' +
    'font:10px/1.3 ui-monospace,Consolas,monospace;letter-spacing:.08em;cursor:pointer;pointer-events:auto;user-select:none}' +
    '#dsh-media-toggle:hover{color:#fff;border-color:#cfd2d8}';
  document.head.appendChild(toggleCss);
  mediaToggle.addEventListener('click', () => {
    const open = mediaEl.style.display === 'none';
    mediaEl.style.display = open ? 'block' : 'none';
    mediaToggle.textContent = open ? '♪ 收起' : '♪ 播放器';
  });

  const bgmWidget = $('bgm'); if (bgmWidget) bgmWidget.style.display = 'none';
  const mTitle = mediaEl.querySelector('#mTitle');
  const mArtist = mediaEl.querySelector('#mArtist');
  const mState = mediaEl.querySelector('#mState');

  function paintMedia(m) {
    const ok = m && m.ok && m.title;
    mTitle.textContent = ok ? m.title : '未检测到播放器';
    mArtist.textContent = ok ? [m.artist, m.album, (m.app || '').replace('.exe', '')].filter(Boolean).join(' · ') : '打开 QQ 音乐 / Spotify 后自动显示';
    mState.textContent = ok ? (m.status === 'Playing' ? '播放中' : m.status === 'Paused' ? '已暂停' : String(m.status || '').toUpperCase()) : '';
    mState.style.color = ok && m.status === 'Playing' ? '#98e0cf' : '#8d95a2';
  }

  async function pollMedia() {
    try { paintMedia(await (await fetch('/media', { cache: 'no-store' })).json()); } catch (e) {}
  }
  mediaEl.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    try { await fetch('/media/action?do=' + b.dataset.act, { method: 'POST' }); } catch (e) {}
    setTimeout(pollMedia, 700);
  });
  pollMedia(); setInterval(pollMedia, 2500);   // wallpaper hides the panel ??no polling at all


  /* ---------- 11. external AI apps (ChatGPT / WorkBuddy) ---------- */
  const extStyle = document.createElement('style');
  extStyle.textContent = '#dsh-ext{position:fixed;top:58px;left:14px;z-index:60;width:330px;background:#0b0c0f;' +
    'border:1px solid var(--line2,#3a3e46);padding:9px 11px;color:#cfd2d8}' +
    '#dsh-ext .lbl{font-size:9px;letter-spacing:.16em;color:#6b6f78;margin-bottom:5px}' +
    '#dsh-ext .row{display:flex;align-items:center;gap:6px;margin-top:5px}' +
    '#dsh-ext .dot{width:6px;height:6px;border-radius:50%;background:#4a4e56;flex:0 0 auto}' +
    '#dsh-ext .nm{font-weight:800;font-size:11px;color:#e8eaee;min-width:88px}' +
    '#dsh-ext .st{font-size:9px;color:#9aa0aa;margin-left:auto}' +
    '#dsh-ext .wk{color:#f0a6c6}' +
    '#dsh-ext .sn{font-size:9.5px;color:#8d939c;line-height:1.5;margin:2px 0 0 12px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}';
  document.head.appendChild(extStyle);
  const extEl = document.createElement('div');
  extEl.id = 'dsh-ext';
  extEl.innerHTML = '<div class="lbl">外部 AI</div><div id="extRows"></div>';
  document.body.appendChild(extEl);

  let extBusyUntil = 0;

  function paintChatGptMini(data) {
    const el = document.getElementById('mChatBody');
    if (!el) return;
    const a = data && data.apps ? data.apps[0] : null;
    if (!a) { el.innerHTML = '<div>未运行</div>'; return; }
    const st = data.busy ? (a.state === '思考中' || a.state === '执行中' ? a.state : '生成中') : a.state;
    const sn = a.snippet ? short(a.snippet, 46) : (a.work ? '上次用时 ' + a.work : '');
    el.innerHTML = '<div><b>' + esc(st) + '</b></div>' +
      (sn ? '<div>' + esc(sn) + '</div>' : '');
  }

  function paintExt(data) {
    window.__EXT = data || null;
    paintChatGptMini(data);
    const rows = (data && data.apps) || [];
    if (data && data.busy) extBusyUntil = Date.now() + 4000;   // keep the ring alive between probes
    const color = (st) => st === '使用中' ? '#8ff0b0' : st === '已打开' ? '#8fe3ff' : st === '后台' ? '#5a6b7a' : '#3f434a';
    const html = rows.map(a => {
      const sn = a.snippet ? '<div class="sn">' + esc(a.snippet) + '</div>' : '';
      const wk = a.work ? ' <span class="wk">· ' + esc(a.work) + '</span>' : '';
      return '<div class="row"><span class="dot" style="background:' + color(a.state) + '"></span>' +
        '<span class="nm">' + esc(a.name) + '</span><span class="st">' + (data.busy ? '生成中' : esc(a.state)) + wk + '</span></div>' + sn;
    }).join('');
    document.getElementById('extRows').innerHTML = html || '<div class="row"><span class="st">无数据</span></div>';
  }
  async function pollExt() {
    try { paintExt(await (await fetch('/external', { cache: 'no-store' })).json()); } catch (e) {}
  }
  pollExt();
  setInterval(pollExt, 2000);

  /* ---------- hardware: multi-GPU + CPU + RAM (bottom-left) ---------- */
  // Condense a Windows adapter name into something that fits one HUD row.
  function gpuShort(nm) {
    const s = String(nm || '').replace(/\(R\)|\(TM\)|\(C\)/g, '').replace(/\s+/g, ' ').trim();
    let m;
    if ((m = s.match(/(RTX|GTX|MX|Quadro)\s*(\d{3,4})\s*(Ti|Super|SE)?/i))) return m[1].toUpperCase() + ' ' + m[2] + (m[3] ? ' ' + m[3] : '');
    if ((m = s.match(/Arc\s*(A\d+|B\d+|Xe)?/i))) return 'Arc ' + (m[1] || '');
    if ((m = s.match(/Radeon\s*(RX\s*\d{3,4}(?:\s*XT|XH)?)|Radeon\s*(Pro)/i))) return 'Radeon ' + (m[1] || m[2] || '');
    if (/UHD/i.test(s)) return 'Intel UHD';
    if (/Iris/i.test(s)) return 'Iris ' + (/Xe/i.test(s) ? 'Xe' : 'Graphics');
    return short(s.replace(/Graphics|Corporation|NVIDIA|AMD|Intel|Laptop GPU|GPU/g, '').replace(/\s+/g, ' ').trim(), 16) || 'GPU';
  }
  function cpuShort(nm) {
    const s = String(nm || '').replace(/\(R\)|\(TM\)|\(C\)/g, '').replace(/\s+/g, ' ').trim();
    const m = s.match(/((?:Core|Ultra)\s*)?(i\d|u\d|ryzen\s*\d|eon)[\s-]*[\w-]*/i);
    return m ? short(m[0].replace(/\s+/g, ' ').trim(), 18) : short(s, 18);
  }
  function hwRow(k, pct, x) {
    const v = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    const col = v >= 80 ? '#ff7d8a' : v >= 50 ? '#ffc65c' : '#6ee7a0';
    return '<div class="hw-l"><span class="hw-k">' + esc(k) + '</span>' +
      '<span class="hw-bar"><i style="width:' + v + '%;background:' + col + '"></i></span>' +
      '<span class="hw-v">' + v + '%</span>' +
      '<span class="hw-x">' + esc(x || '') + '</span></div>';
  }
  async function pollHardware() {
    try {
      const h = await (await fetch('/hardware', { cache: 'no-store' })).json();
      const el = document.getElementById('hfHW') || document.getElementById('hfSys');
      if (!el) return;
      const cpu = (h && h.cpu) || {}, ram = (h && h.ram) || {};
      const gpus = (h && h.gpus) || [];
      if (!gpus.length && !ram.total) { el.innerHTML = '<div class="hw-x">硬件探测中…</div>'; return; }
      const G = (b) => (Number(b) || 0) / 1073741824;
      const ramPct = ram.total ? Math.round((ram.total - (ram.free || 0)) / ram.total * 100) : 0;
      const cpuPct = (h && h.cpuUse != null) ? h.cpuUse
        : (HF_SYS && HF_SYS.cpu != null ? HF_SYS.cpu : 0);
      const out = [hwRow('CPU', cpuPct, (cpu.cores || '?') + 'C/' + (cpu.threads || '?') + 'T' +
        (cpu.name ? ' · ' + cpuShort(cpu.name) : ''))];
      for (let i = 0; i < Math.min(gpus.length, 3); i++) {
        const g = gpus[i] || {};
        const tot = G(g.mem), used = G(g.used);
        out.push(hwRow('GPU' + i, g.use, gpuShort(g.name) +
          (tot && g.used != null ? ' ' + Math.round(used) + '/' + Math.round(tot) + 'G' : '')));
      }
      out.push(hwRow('RAM', ramPct, Math.round(G(ram.total - (ram.free || 0))) + '/' + Math.round(G(ram.total)) + 'G'));
      el.innerHTML = out.join('');
    } catch (e) {}
  }
  pollHardware();
  setInterval(pollHardware, 5000);

  /* external AI heartbeat: beats while ChatGPT/other app is generating */
  setInterval(() => {
    const agentOn = LAST_STATE && (LAST_STATE.agents || []).some(a =>
      a && a.active && /干活|思考|执行中/.test(String(a.state || '')) &&
      (Date.now() - (a.at || 0)) < 45 * 1000);
    if (Date.now() < extBusyUntil || agentOn) { try { onBeat(); } catch (e) {} }
  }, 700);

  /* ---------- 12. HARD MUTE: never let HALOFLUX's built-in mp3 play ----------
     Lively/WebView2 grants autoplay, so the demo BGM can start on its own.
     Kill the element and intercept play() so nothing can resume it. */
  try {
    const bgmAudio = document.getElementById('bgmAudio');
    if (bgmAudio) {
      bgmAudio.pause();
      bgmAudio.muted = true;
      bgmAudio.volume = 0;
      bgmAudio.removeAttribute('src');
      bgmAudio.removeAttribute('data-src');
      try { bgmAudio.load(); } catch (e) {}
      bgmAudio.remove();
    }
    const bgmWidget = document.getElementById('bgm');
    if (bgmWidget) bgmWidget.remove();
    const nativePlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.id === 'bgmAudio' || this.tagName === 'AUDIO') return Promise.resolve();
      return nativePlay.apply(this, arguments);
    };
  } catch (e) {}


  /* ---------- 13. usage / cost panel（下游只读聚合：各 agent 日志 × CC Switch 定价） ---------- */
  const useCss = document.createElement('style');
  useCss.textContent = '#dsh-usage{position:fixed;right:14px;top:190px;z-index:60;width:350px;background:#0b0c0f;' +
    'border:1px solid var(--line2,#3a3e46);padding:9px 11px;color:#cfd2d8}' +
    '#dsh-usage .lbl{font-size:9px;letter-spacing:.16em;color:#6b6f78;margin-bottom:5px}' +
    '#dsh-usage .r{display:flex;gap:8px;align-items:baseline;margin-top:4px;font-size:9.5px;line-height:1.5}' +
    '#dsh-usage .k{color:#6b6f78;min-width:52px}' +
    '#dsh-usage .v{color:#e8eaee;font-weight:700}' +
    '#dsh-usage .s{color:#8d939c}' +
    '#dsh-usage .hi{color:#f0a6c6}';
  document.head.appendChild(useCss);
  const useEl = document.createElement('div');
  useEl.id = 'dsh-usage';
  useEl.innerHTML = '<div class="lbl">用量 · 费用</div><div id="useRows"></div>';
  document.body.appendChild(useEl);

  const fmtTok = (n) => n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n || 0);
  const fmtCny = (n) => '¥' + (n || 0).toFixed(4);
  const fmtDur = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return Math.floor(m / 60) + '时' + String(m % 60).padStart(2, '0') + '分'; };

  function paintUsage(u) {
    window.__USAGE = u;
    const labels = ['TOKENS', 'COST', 'TOOLS', 'RATE', 'AGENTS'];
    document.querySelectorAll('.kpi .k').forEach((el, i) => { if (labels[i]) el.textContent = labels[i]; });
    const el = document.getElementById('hfUse');
    if (!u || u.error) {
      for (let i = 0; i < 5; i++) { const k = document.getElementById('k' + i); if (k) k.textContent = '—'; }
      if (el) el.innerHTML = '<div style="color:#6b6f78">用量数据暂不可用</div>';
      return;
    }
    const t2 = u.today || {};
    const modelSet = new Set();
    for (const a of (u.agents || [])) for (const m of (a.models || [])) modelSet.add(m.model);
    const st0 = LAST_STATE || {};
    const tot0 = st0.totals || {};
    const vals = [
      fmtTok(t2.tokens || 0),
      '$' + (t2.costUsd || 0).toFixed(4),
      String(tot0.tools || 0),
      String(st0.rate || 0),
      String((st0.agents || []).length)
    ];
    vals.forEach((v, i) => { const kEl = document.getElementById('k' + i); if (kEl) kEl.textContent = v; });
    const segs = document.querySelectorAll('.kpi .seg i');
    const widths = [
      Math.min(100, (t2.tokens || 0) / 3e8 * 100),
      Math.min(100, (t2.costUsd || 0) * 50),
      Math.min(100, (t2.calls || 0) / 500 * 100),
      (t2.hit || 0) * 100,
      Math.min(100, modelSet.size * 10)
    ];
    segs.forEach((el2, i) => { el2.style.width = Math.max(2, Math.round(widths[i] || 2)) + '%'; });

    if (el) {
      const rows = [];
      const win = (u.days > 1) ? ('近' + u.days + '天') : '今日';
      rows.push('<div>' + win + '合计 <b>' + fmtTok(t2.tokens || 0) + ' tok</b> · $' + (t2.costUsd || 0).toFixed(4) + ' · ' + (t2.calls || 0) + ' 次 · 命中 ' + ((t2.hit || 0) * 100).toFixed(0) + '%</div>');
      for (const a of (u.agents || []).slice(0, 4)) {
        const mm = (a.models && a.models[0]) ? ' · ' + String(a.models[0].model).slice(0, 22) : '';
        rows.push('<div>' + a.name + ' <b>' + fmtTok(a.tokens || 0) + '</b> · $' + (a.costUsd || 0).toFixed(4) + mm + '</div>');
      }
      if (!(u.agents || []).length) rows.push('<div style="color:#6b6f78">窗口内无可计费用量</div>');
      if (u.unpricedModels && u.unpricedModels.length) rows.push('<div style="color:#6b6f78">未定价模型按 $0 计：' + u.unpricedModels.slice(0, 2).join('、') + '</div>');
      rows.push('<div style="color:#6b6f78">' + (u.note || '') + '</div>');
      el.innerHTML = rows.join('');
    }
  }

  async function pollUsage() {
    try {
      const u = await (await fetch('/usage', { cache: 'no-store' })).json();
      paintUsage(u);
    } catch (e) {}
  }
  pollUsage();
  setInterval(pollUsage, 5000);
  setTimeout(pollUsage, 1500);

  window.__HF = { read: () => ({ ...C }), hist: H, get activity() { return AC; } };
})();
