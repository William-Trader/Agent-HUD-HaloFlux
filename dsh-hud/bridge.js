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

  /* bottom "main row" boxes are content-configurable: each slot picks a module */
  const MODULES = {
    now: { label: '现在任务', render(el, st) {
      const sess = st.sessions || [], top = sess[0] || {}, tot = st.totals || {}, pend = top.currentTool;
      let icon = '○', verb = '空闲', what = '等你安排任务';
      if (pend) { icon = '▶'; verb = humanVerb(pend.name); what = humanObj(pend.name, pend.args) || '执行中…'; }
      else if (top.status === 'thinking') { icon = '◐'; verb = '思考中'; what = top.title ? '话题：' + top.title : '整理下一步'; }
      else if (top.status === 'tool' || (tot.activeTools || 0) > 0) { icon = '▶'; verb = '执行中'; what = '工具运行中'; }
      const na = (st.agents || []).filter(a => a && a.active && a.state && a.state !== '空闲' && a.state !== '未运行' && a.state !== '未安装');
      if (!pend && na.length) { const a = na[0]; icon = '◆'; verb = a.state; what = maskText(a.detail || a.name); }
      else if (!pend && window.__EXT && window.__EXT.busy) { const g = (window.__EXT.apps || [])[0] || {}; icon = '◆'; verb = g.state === '执行中' ? '执行中' : '思考中'; what = maskText(g.snippet || 'ChatGPT'); }
      const actAg = (st.agents || []).filter(a => a && a.active).length, actS = sess.filter(s => s && (s.status === 'tool' || s.status === 'thinking')).length, total = actAg + actS;
      el.className = 'feed';
      el.innerHTML = '<div class="mnow"><i>' + icon + '</i><b>' + esc(verb) + '</b>' + (total > 1 ? '<em class="mtag">' + total + ' 并行</em>' : '') + '</div>' +
        '<div>' + esc(maskText(what)).slice(0, 60) + '</div>' +
        (pend && pend.t0 ? '<div class="cap">已跑 ' + Math.max(1, Math.round((Date.now() - pend.t0) / 1000)) + ' 秒</div>' : '');
    } },
    tools: { label: '工具调用', render(el, st) {
      const acts = (st.feed || []).slice().reverse().slice(0, 5);
      el.className = 'feed';
      el.innerHTML = acts.map(f => {
        const tm = f.t ? new Date(f.t).toTimeString().slice(0, 5) : '';
        return '<div class="' + (f.ok === false ? 'bad' : '') + '"><i>' + tm + '</i><b>' + humanVerb(f.name) + '</b>' + esc(maskText(humanObj(f.name, f.args))) + '</div>';
      }).join('') || '<div>暂无动作</div>';
    } },
    rate: { label: '事件速率', render(el, st) {
      const v = H.samples.length ? H.samples[H.samples.length - 1].v : 0;
      el.className = 'feed';
      el.innerHTML = '<div class="rate-head"><b id="mRateVal">' + v + '</b><span>evt/min</span></div><canvas id="mRate"></canvas>';
    } },
    mix: { label: '工具分布', render(el, st) {
      const cnt = {}; for (const t of (H.tools || [])) { const k = humanVerb(t.name); cnt[k] = (cnt[k] || 0) + 1; }
      const tops = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3), mx = Math.max(1, ...tops.map(e => e[1]));
      el.className = 'feed';
      el.innerHTML = tops.map(e => '<div class="arow"><b>' + esc(e[0]) + '</b><i><span style="width:' + Math.max(2, Math.round(e[1] / mx * 100)) + '%"></span></i><em>x' + e[1] + '</em></div>').join('') || '<div class="arow"><b>暂无</b></div>';
    } },
    usage: { label: '用量·费用', render(el, st) {
      const U = window.__USAGE; el.className = 'hf-use';
      if (!U || !U.today) { el.innerHTML = '<div>读取中…</div>'; return; }
      const tk = U.today.tokens || ((U.today.i || 0) + (U.today.o || 0) + (U.today.cr || 0) + (U.today.cw || 0));
      const top = (U.agents || []).slice(0, 3);
      el.innerHTML = '<div>今日 <b>' + fmtToks(tk) + '</b> tok · <b>' + fmtCost(U.today.costUsd || 0) + '</b> · ' + (U.today.calls || 0) + ' 次</div>' +
        top.map(a => '<div><b>' + esc(a.name) + '</b> ' + fmtToks(a.tokens) + ' · ' + fmtCost(a.costUsd) + '</div>').join('');
    } },
    agents: { label: '其他 AI', render(el, st) {
      const rows = []; for (const a of (st.agents || [])) {
        if (!a || a.state === '未安装') continue;
        const on = a.active ? ' on' : '';
        const info = agentInfo(a) || (a.state || '');
        rows.push('<div class="' + on + '"><i style="background:' + (a.color || '#8d939c') + '"></i><b>' + esc(a.name) + '</b><span class="t">' + esc(info) + '</span></div>');
      }
      el.className = 'feed'; el.innerHTML = rows.join('') || '<div>暂无</div>';
    } },
    progress: { label: '进度', render(el, st) {
      const rows = [];
      for (const s of (st.sessions || [])) if (s && (s.turn || s.steps || s.step || s.tools)) rows.push({ name: 'DSH', turn: s.turn || 0, steps: s.steps || s.step || 0, active: s.status === 'tool' || s.status === 'thinking' });
      for (const a of (st.agents || [])) if (a && (a.turn || a.steps)) rows.push({ name: a.name || 'AI', turn: a.turn || 0, steps: a.steps || 0, active: !!a.active });
      rows.sort(function (x, y) { return (y.active ? 1 : 0) - (x.active ? 1 : 0) || (y.turn + y.steps) - (x.turn + x.steps); });
      el.className = '';
      if (!rows.length) { el.innerHTML = '<div class="mnow"><b>待命</b></div><div>各智能体暂无轮次记录</div>'; return; }
      let tSum = 0, sSum = 0; for (const r of rows) { tSum += r.turn; sSum += r.steps; }
      const maxS = Math.max.apply(null, rows.map(function (r) { return Math.max(1, r.turn + r.steps); }));
      const head = '<div class="mnow"><b>共 ' + tSum + ' 轮 · ' + sSum + ' 步</b></div>';
      const body = rows.slice(0, 4).map(function (r) {
        const pct = Math.max(8, Math.round(Math.min(1, (r.turn + r.steps) / maxS) * 100));
        return '<div style="display:flex;align-items:center;gap:6px;margin:2px 0;opacity:' + (r.active ? 1 : 0.6) + '">' +
          '<span style="flex:0 0 46px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(short(r.name, 7)) + '</span>' +
          '<span style="flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden"><i style="display:block;height:100%;width:' + pct + '%;background:' + (r.active ? 'var(--hp,#e8974a)' : '#5b6472') + '"></i></span>' +
          '<span style="flex:0 0 62px;text-align:right;font-variant-numeric:tabular-nums">轮' + r.turn + '·步' + r.steps + '</span></div>';
      }).join('');
      el.innerHTML = head + body;
    } },
    sessions: { label: '会话', render(el, st) {
      const rows = (st.sessions || []).slice(0, 4).map(s => '<div><b>' + esc(s && s.title ? short(s.title, 14) : '会话') + '</b> ' + (s && s.status === 'tool' ? '干活' : s && s.status === 'thinking' ? '思考' : '空闲') + '</div>');
      el.className = 'feed'; el.innerHTML = rows.join('') || '<div>无活跃会话</div>';
    } },
    errors: { label: '报错', render(el, st) {
      const bad = (st.feed || []).filter(f => f.ok === false).slice(-4).reverse();
      el.className = 'feed';
      el.innerHTML = bad.length ? bad.map(f => '<div class="bad"><b>' + humanVerb(f.name) + '</b>' + esc(maskText(humanObj(f.name, f.args)) || '') + '</div>').join('') : '<div><b>0</b> 报错 · 运行正常</div>';
    } },
    latency: { label: '耗时分布', render(el, st) {
      const durs = (st.feed || []).map(f => f.ms).filter(m => m > 0).slice(0, 40);
      const avg = durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : 0;
      const mx = durs.length ? Math.max.apply(null, durs) : 0;
      el.className = 'hf-use';
      el.innerHTML = '<div class="mnow"><b>' + (avg >= 1000 ? (avg / 1000).toFixed(1) + 's' : avg + 'ms') + '</b> 均耗时</div>' +
        '<div>最长 ' + (mx >= 1000 ? (mx / 1000).toFixed(1) + 's' : mx + 'ms') + ' · 样本 ' + durs.length + '</div>';
    } },
    context: { label: '上下文弧', render(el, st) {
      const U = window.__USAGE; const ags = U && U.agents ? U.agents.slice(0, 4) : [];
      const mx = Math.max(1, ...ags.map(function (a) { return a.tokens || 0; }));
      el.className = 'feed';
      el.innerHTML = ags.length ? ags.map(function (a) {
        return '<div class="arow"><b>' + esc(a.name) + '</b><i><span style="width:' + Math.max(2, Math.round((a.tokens || 0) / mx * 100)) + '%"></span></i><em>' + fmtToks(a.tokens || 0) + '</em></div>';
      }).join('') : '<div>读取上下文用量中…</div>';
    } },
    phase: { label: '相位语义', render(el, st) {
      const sess = st.sessions || []; const top = sess[0] || {}; const pend = top.currentTool;
      let ph = '观测', sig = '静止环';
      if (pend) { ph = '执行'; sig = '短弧顺时针跑'; }
      else if (top.status === 'thinking') { ph = '推理'; sig = '缓慢呼吸弧'; }
      else if ((st.feed || []).some(function (f) { return f && f.ok === false; })) { ph = '收束'; sig = '快速虚线扫'; }
      el.className = 'feed';
      el.innerHTML = '<div class="mnow"><b>' + ph + '</b><span class="t">' + sig + '</span></div>' +
        '<div class="cap">' + (pend ? humanVerb(pend.name) : (top.title ? ellip(top.title, 22) : '等待任务')) + '</div>';
    } },
    plan: { label: '规划进度', render(el, st) {
      const sess = st.sessions || [];
      const steps = sess.reduce(function (a, s) { return a + (s.steps || s.step || 0); }, 0);
      const turns = sess.reduce(function (a, s) { return a + (s.turn || 0); }, 0);
      const prog = Math.min(1, steps / 120);
      el.className = 'feed';
      el.innerHTML = '<div class="mnow"><b>' + steps + '</b> 步 · ' + turns + ' 轮</div>' +
        '<div class="arow"><i><span style="width:' + Math.round(prog * 100) + '%"></span></i><em>' + Math.round(prog * 100) + '%</em></div>';
    } }
  };
  const MAIN_ORDER = ['now', 'tools', 'rate', 'mix', 'usage', 'agents', 'progress', 'sessions', 'errors', 'latency', 'context', 'phase', 'plan'];
  const NATIVE_IDS = ['now', 'tools', 'rate', 'mix'];   // these four reproduce the ORIGINAL boxes exactly
  const STYLE_PANELS = {
    flow: ['now', 'tools', 'rate', 'mix'],
    cloud: ['now', 'tools', 'rate', 'mix'],
    orbital: ['now', 'tools', 'rate', 'mix'],
    grid: ['now', 'tools', 'rate', 'mix'],
    dash: ['now', 'tools', 'rate', 'mix'],
    aurora: ['now', 'tools', 'rate', 'mix']
  };
  function resolveSlots() {
    const custom = !!(HF_CFG.panelCustom && HF_CFG.panelMain && HF_CFG.panelMain.length === 4);
    const base = custom ? HF_CFG.panelMain : (STYLE_PANELS[HF_MODE] || STYLE_PANELS.flow);
    const W = (custom && HF_CFG.panelW && HF_CFG.panelW.length === 4) ? HF_CFG.panelW : [1.4, 1.9, 1.2, 1.3];
    const out = [];
    for (let i = 0; i < 4; i++) {
      const mid = base[i] || 'now';
      const nat = NATIVE_IDS.indexOf(mid) >= 0 ? mid : null;
      out.push({ idx: i, native: nat, mod: nat ? null : mid, w: Math.max(0.7, Math.min(2.6, W[i] || 1.4)) });
    }
    return out;
  }
  function renderMainModules(st) {
    const slots = resolveSlots();
    for (const s of slots) {
      if (s.native) continue;                 // native boxes are filled by the original renderPanels code
      const el = document.getElementById('pm' + s.idx); if (!el) continue;
      const mo = MODULES[s.mod] || MODULES.usage;
      try { mo.render(el, st); } catch (e) {}
    }
  }

  function buildPanels() {
    let wrap = document.getElementById('hf-bottom');
    const first = !wrap;
    if (first) {
      const sec = document.querySelector('.panels');
      if (!sec) return;
      wrap = document.createElement('div');
      wrap.id = 'hf-bottom';
      sec.replaceWith(wrap);
    }
    try { document.querySelectorAll('#hf-bottom #hf-bottom').forEach(function (n) { n.remove(); }); } catch (e) {}
    wrap.innerHTML = [
      '<section class="panels" id="hf-main" style="grid-template-columns:' + resolveSlots().map(function (s) { return s.w; }).join('fr ') + 'fr">',
      (function () {
        const slots = resolveSlots(); let h = '';
        for (const s of slots) {
          if (s.native === 'now') h += '<div class="p"><h3>现在任务</h3><div class="hf-now" id="hfNowIcon">○</div><div class="hf-nowtxt" id="hfNowVerb">空闲</div><div class="cap" id="hfNowWhat">等你安排任务</div><div class="cap" id="hfNowDur"></div><div class="cap" id="hfMulti"></div><div class="cap" id="hfSys"></div></div>';
          else if (s.native === 'tools') h += '<div class="p"><h3>工具调用</h3><div class="feed" id="hfActs"></div></div>';
          else if (s.native === 'rate') h += '<div class="p"><h3>事件速率</h3><div class="rate-head"><b id="mRateVal">0</b><span>evt/min</span></div><canvas id="mRate"></canvas></div>';
          else if (s.native === 'mix') h += '<div class="p"><h3>工具分布</h3><div class="feed" id="mMix"></div></div>';
          else { const mo = MODULES[s.mod] || MODULES.usage; h += '<div class="p"><h3>' + mo.label + '</h3><div class="pbody" id="pm' + s.idx + '" data-m="' + s.mod + '"></div></div>'; }
        }
        return h;
      })(),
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
    // container is placed above (first build only)

    if (first) {
    const css = document.createElement('style');
    css.textContent = [
      '#dsh-ext,#dsh-usage{display:none !important}',
      '#hf-bottom{display:block;padding:8px 12px 12px;background:linear-gradient(180deg,transparent,var(--strip,rgba(3,4,10,.5)));border-top:1px solid var(--hair,rgba(143,227,255,.18))}',
      '#hf-main{display:grid;gap:8px;padding:0 !important}',
      '#hf-mini{display:grid;grid-template-columns:1.15fr 1fr 1.3fr 0.95fr 0.95fr 1.1fr !important;gap:8px;padding:0 !important;margin-top:8px}',
      '#hf-bottom .p{background:var(--panel,rgba(10,13,20,.72));border:1px solid var(--line,rgba(255,255,255,.09));border-top:1px solid var(--hair,rgba(143,227,255,.28));height:clamp(100px,11vh,136px);padding:7px 10px 6px;overflow:hidden;display:flex;flex-direction:column;border-radius:3px}',
      '#hf-bottom[data-ps="glass"] .p{backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}',
      '#hf-bottom[data-ps="solid"] .p{background:rgba(8,10,15,.96)}',
      '#hf-bottom[data-ps="line"] .p{background:transparent}',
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
      '#mChatBody{justify-content:flex-start !important}',
      '#hf-main .p .pbody{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-start;gap:1px}',
      '#hf-main .pbody>div{font-size:9.5px;line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#b9bec7}',
      '#hf-main .pbody b{color:#e8eaee;font-weight:700}',
      '#hf-main .pbody .bad{color:#ff7d8a}',
      '#hf-main .pbody .cap{font-size:8.5px;color:#8d939c;white-space:normal;line-height:1.35}',
      '#hf-main .pbody .mnow{display:flex;align-items:baseline;gap:6px}',
      '#hf-main .pbody .mnow>i{font-style:normal;color:#8fe3ff;font-size:12px}',
      '#hf-main .pbody .mnow b{font-size:15px;font-weight:800;color:#fff}',
      '#hf-main .pbody .mtag{font:700 8px/1 ' + FONT + ';color:#0b0c0f;background:#8fe3ff;border-radius:2px;padding:2px 4px;font-style:normal;margin-left:auto}',
      '#hf-main .pbody div i[style]{width:6px;height:6px;border-radius:50%;display:inline-block;margin-right:5px;vertical-align:middle;flex:none}',
      '#hf-main .pbody div .t{color:#8d939c;margin-left:4px}',
      '#hf-main .pbody .arow{display:flex;align-items:center;gap:6px}',
      '#hf-main .pbody .arow b{width:4.1em;font-weight:400;color:#8d939c;flex:none}',
      '#hf-main .pbody .arow i{flex:1;height:5px;background:rgba(255,255,255,.08);display:block;min-width:0;border-radius:2px}',
      '#hf-main .pbody .arow i span{display:block;height:100%;background:rgba(235,238,244,.85)}',
      '#hf-main .pbody .arow em{font-style:normal;color:#b9bec7;width:2.6em;text-align:right;flex:none}',
      '#hf-main .pbody canvas{width:100%;flex:1;min-height:0}',
      '#hf-main .pbody .rate-head{display:flex;align-items:baseline;gap:5px;margin-bottom:2px}',
      '#hf-main .pbody .rate-head b{font:800 11px/1 ' + FONT + ';color:#fff}',
      '#hf-main .pbody .rate-head span{font:600 9px/1 ' + FONT + ';color:#9aa0aa}'
    ].join('\n');
    document.head.appendChild(css);
    setTimeout(() => { try { setParam('ringWidth', 1.72, true); } catch (e) {} }, 800);
    try { drawAdv = () => {}; drawDiff = () => {}; drawVal = () => {}; drawIdx = () => {}; } catch (e) {}
    setInterval(drawMini, 700);
    }
    PANELS_READY = true;
    applyTheme();
  }

  function canvasCtx(id) {
    const c = document.getElementById(id);
    if (!c) return null;
    const _t = perfTier();
    const dpr = _t === 'gpu' ? 2.5 : _t === 'saver' ? 1.3 : 1.8;   // supersampling scales with the machine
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
    renderMainModules(st);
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

    // 进度（聚合：DSH 会话 + 各外部智能体的真实轮/步）
    let pTurn = 0, pStep = 0, pTool = 0, pErr = 0;
    for (const s of sess) { pTurn += s.turn || 0; pStep += (s.steps || s.step || 0); pTool += s.tools || 0; pErr += s.errors || 0; }
    for (const a of (st.agents || [])) { pTurn += a.turn || 0; pStep += a.steps || 0; }
    if (!pTool) pTool = tot.tools || 0;
    if (!pErr) pErr = tot.errors || 0;
    const actAg = (st.agents || []).filter(a => a && a.active);
    if ($('hfProg')) $('hfProg').textContent = '第 ' + pTurn + ' 轮 · ' + pStep + ' 步';
    if ($('hfProgSub')) $('hfProgSub').textContent = '工具 ' + pTool + ' 次 · 报错 ' + pErr + ' 次';
    if ($('hfProgSub2')) {
      const activeN = actAg.length + sess.filter(s => s && (s.status === 'tool' || s.status === 'thinking')).length;
      const lead = top.title || (actAg[0] && (actAg[0].title || actAg[0].name)) || '';
      $('hfProgSub2').textContent = (sess.length ? sess.length + ' 会话' : (st.agents || []).length + ' 个智能体') + (activeN > 1 ? ' · ' + activeN + ' 活跃并行' : '') + (lead ? ' · ' + short(lead, 12) : '');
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
      wl.push('<div>第 ' + pTurn + ' 轮 · ' + pStep + ' 步</div>');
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
    { id: 'phase', name: '相位环 PHASE' },
    { id: 'arc', name: '上下文弧 ARC' },
    { id: 'plan', name: '进度环 PLAN' },
  ];
  const HF_CFG = (function () {
    const d = { accent: '#8fe3ff', density: 1, labels: true, perf: 'balanced', glow: 0.6, quiet: false, colorMode: 'cat', bgMode: 'ink', bgTint: 0.6, panelStyle: 'glass', panelMain: null, panelW: null, panelCustom: false };
    /* first run: pick a tier that matches the machine instead of assuming a GPU */
    try {
      const hw = navigator.hardwareConcurrency || 8;
      const mem = navigator.deviceMemory || 8;
      d.perf = 'auto';
    } catch (e) {}
    try { return Object.assign(d, JSON.parse(localStorage.getItem('hf.cfg') || '{}')); } catch (e) { return d; }
  })();
  function hfSaveCfg() { try { localStorage.setItem('hf.cfg', JSON.stringify(HF_CFG)); } catch (e) {} }
  /* theme the DOM panels to match the scene, so top (canvas) and bottom (panels)
     are one colour world. Callable any time; safe before the panels exist. */
  function applyTheme() {
    try {
      const acc = HF_CFG.accent, mode = HF_CFG.bgMode || 'ink', tint = HF_CFG.bgTint == null ? 0.6 : HF_CFG.bgTint;
      document.documentElement.style.setProperty('--hp', acc);
      const hb = document.getElementById('hf-bottom');
      if (!hb) return;
      hb.setAttribute('data-ps', HF_CFG.panelStyle || 'glass');
      let panel, line, hair, strip;
      if (mode === 'accent') { panel = hexA(acc, 0.10 + 0.12 * tint); hair = hexA(acc, 0.42); line = hexA(acc, 0.22); strip = hexA(mixHex('#03040a', acc, 0.30 * tint), 0.62); }
      else if (mode === 'void') { panel = 'rgba(6,8,14,.70)'; hair = hexA(acc, 0.22); line = 'rgba(255,255,255,.07)'; strip = 'rgba(2,3,8,.5)'; }
      else if (mode === 'tint') { panel = hexA(acc, 0.06); hair = hexA(acc, 0.30); line = 'rgba(255,255,255,.09)'; strip = 'rgba(3,5,11,.55)'; }
      else { panel = 'rgba(10,13,20,.72)'; hair = hexA(acc, 0.30); line = 'rgba(255,255,255,.09)'; strip = 'rgba(3,4,10,.55)'; }
      hb.style.setProperty('--panel', panel);
      hb.style.setProperty('--line', line);
      hb.style.setProperty('--hair', hair);
      hb.style.setProperty('--strip', strip);
    } catch (e) {}
  }

  /* ---------- per-style parameters: every mode gets its own tunables ---------- */
  const STY_META = {
    flow: [
      { k: 'beam', label: '光束强度', min: 0, max: 2, step: 0.05, d: 1 },
      { k: 'ring', label: '环带速度', min: 0.2, max: 2.5, step: 0.05, d: 1 },
      { k: 'haze', label: '雾与粒子', min: 0, max: 2, step: 0.05, d: 1 },
      { k: 'runner', label: '跑灯密度', min: 0, max: 2, step: 0.05, d: 1 }
    ],
    cloud: [
      { k: 'scale', label: '云团尺度', min: 0.6, max: 1.8, step: 0.05, d: 1 },
      { k: 'puff', label: '原恒星寿命', min: 0.4, max: 2.5, step: 0.05, d: 1 },
      { k: 'dust', label: '尘带浓度', min: 0, max: 1.5, step: 0.05, d: 0.8 },
      { k: 'spin', label: '云团流动', min: 0, max: 2.5, step: 0.05, d: 1 }
    ],
    orbital: [
      { k: 'radius', label: '系统尺度', min: 0.6, max: 1.5, step: 0.05, d: 1 },
      { k: 'tilt', label: '轨道倾角', min: 0.2, max: 2, step: 0.05, d: 1 },
      { k: 'tail', label: '彗尾长度', min: 0, max: 2, step: 0.05, d: 1 },
      { k: 'moons', label: '卫星数量', min: 0.2, max: 2, step: 0.05, d: 1 },
      { k: 'speed', label: '公转速度', min: 0, max: 2.5, step: 0.05, d: 1 }
    ],
    grid: [
      { k: 'dend', label: '树突数量', min: 0.4, max: 2, step: 0.05, d: 1 },
      { k: 'speed', label: '传导速度', min: 0.2, max: 2.5, step: 0.05, d: 1 },
      { k: 'myelin', label: '髓鞘节段', min: 0, max: 2, step: 0.05, d: 1 },
      { k: 'spark', label: '放电强度', min: 0, max: 2.5, step: 0.05, d: 1 }
    ],
    dash: [
      { k: 'channels', label: '通道数', min: 3, max: 9, step: 1, d: 7 },
      { k: 'drop', label: '水滴密度', min: 0.2, max: 2.5, step: 0.05, d: 1 },
      { k: 'ripple', label: '落地涟漪', min: 0, max: 2, step: 0.05, d: 1 },
      { k: 'width', label: '通道宽度', min: 0.6, max: 1.6, step: 0.05, d: 1 }
    ],
    aurora: [
      { k: 'bands', label: '光带数量', min: 3, max: 8, step: 1, d: 6 },
      { k: 'thick', label: '光带厚度', min: 0.4, max: 2, step: 0.05, d: 1 },
      { k: 'amp', label: '摆动振幅', min: 0.2, max: 2, step: 0.05, d: 1 },
      { k: 'knot', label: '光结密度', min: 0, max: 2, step: 0.05, d: 1 },
      { k: 'speed', label: '流速', min: 0, max: 2.5, step: 0.05, d: 1 }
    ]
  };
  const POST_META = [
    { k: 'bloom', label: '辉光溢出', min: 0, max: 0.3, step: 0.01, d: 0.12 },
    { k: 'vignette', label: '暗角', min: 0, max: 0.8, step: 0.02, d: 0 },
    { k: 'grain', label: '胶片颗粒', min: 0, max: 0.6, step: 0.02, d: 0 },
    { k: 'scan', label: '扫描线', min: 0, max: 0.4, step: 0.01, d: 0 },
    { k: 'scrim', label: '读数暗底', min: 0, max: 1, step: 0.05, d: 0.9 },
    { k: 'drift', label: '镜头漂移', min: 0, max: 2, step: 0.05, d: 1 }
  ];
  /* presets: one click per style, then fine-tune below */
  const STY_PRESETS = {
    flow: [
      { name: '素净', v: { beam: 0.5, ring: 0.8, haze: 0.5, runner: 0.5 } },
      { name: '标准', v: { beam: 1, ring: 1, haze: 1, runner: 1 } },
      { name: '浓郁', v: { beam: 1.6, ring: 1.3, haze: 1.6, runner: 1.5 } }
    ],
    cloud: [
      { name: '稀薄星云', v: { scale: 0.8, puff: 0.7, dust: 0.4, spin: 0.6 } },
      { name: '标准', v: { scale: 1, puff: 1, dust: 0.8, spin: 1 } },
      { name: '深空浓云', v: { scale: 1.4, puff: 1.7, dust: 1.3, spin: 1.3 } }
    ],
    orbital: [
      { name: '紧凑仪表', v: { radius: 0.75, tilt: 0.7, tail: 0.5, moons: 0.6, speed: 0.8 } },
      { name: '标准', v: { radius: 1, tilt: 1, tail: 1, moons: 1, speed: 1 } },
      { name: '宏大星系', v: { radius: 1.3, tilt: 1.25, tail: 1.7, moons: 1.6, speed: 1.2 } }
    ],
    grid: [
      { name: '静息网络', v: { dend: 0.7, speed: 0.6, myelin: 0.6, spark: 0.5 } },
      { name: '标准', v: { dend: 1, speed: 1, myelin: 1, spark: 1 } },
      { name: '高频放电', v: { dend: 1.4, speed: 1.7, myelin: 1.3, spark: 1.9 } }
    ],
    dash: [
      { name: '细流', v: { channels: 5, drop: 0.6, ripple: 0.6, width: 0.85 } },
      { name: '标准', v: { channels: 7, drop: 1, ripple: 1, width: 1 } },
      { name: '暴雨', v: { channels: 9, drop: 1.8, ripple: 1.5, width: 1.15 } }
    ],
    aurora: [
      { name: '薄纱', v: { bands: 4, thick: 0.7, amp: 0.7, knot: 0.6, speed: 0.7 } },
      { name: '标准', v: { bands: 6, thick: 1, amp: 1, knot: 1, speed: 1 } },
      { name: '极光风暴', v: { bands: 8, thick: 1.5, amp: 1.6, knot: 1.6, speed: 1.5 } }
    ]
  };
  const HF_ST = (function () { try { return JSON.parse(localStorage.getItem('hf.style') || '{}') || {}; } catch (e) { return {}; } })();
  const HF_POST = (function () { try { return JSON.parse(localStorage.getItem('hf.post') || '{}') || {}; } catch (e) { return {}; } })();
  function hfSaveStyle() {
    try {
      localStorage.setItem('hf.style', JSON.stringify(HF_ST));
      localStorage.setItem('hf.post', JSON.stringify(HF_POST));
    } catch (e) {}
  }
  function styDef(k) {
    const m = STY_META[HF_MODE]; if (!m) return 1;
    for (let i = 0; i < m.length; i++) if (m[i].k === k) return m[i].d;
    return 1;
  }
  function sv(k) {
    const s = HF_ST[HF_MODE];
    const v = s && s[k] != null ? s[k] : styDef(k);
    return isFinite(v) ? v : 1;
  }
  function pv(k) {
    const v = HF_POST[k] != null ? HF_POST[k] : (function () {
      for (let i = 0; i < POST_META.length; i++) if (POST_META[i].k === k) return POST_META[i].d;
      return 0;
    })();
    return isFinite(v) ? v : 0;
  }
  function stySig() {
    const m = STY_META[HF_MODE] || [];
    const s = HF_ST[HF_MODE] || {};
    let out = '';
    for (let i = 0; i < m.length; i++) out += (s[m[i].k] == null ? m[i].d : s[m[i].k]) + ',';
    return out + '|' + pv('bloom') + pv('vignette') + pv('grain') + pv('scan') + '|' + (HF_CFG.colorMode || 'cat') + '|' + (HF_CFG.accent || '') + '|' + (HF_CFG.bgMode || 'ink') + '|' + (HF_CFG.bgTint == null ? 0.6 : HF_CFG.bgTint);
  }
  function applyPreset(i) {
    const list = STY_PRESETS[HF_MODE] || [];
    const p = list[i]; if (!p) return;
    HF_ST[HF_MODE] = Object.assign({}, p.v);
    hfSaveStyle();
    try { if (window.__hfStyleSync) window.__hfStyleSync(); } catch (e) {}
  }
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
    try { applyTheme(); } catch (e) {}
    try { if (!HF_CFG.panelCustom) { PANELS_READY = false; renderPanels(LAST_STATE || { sessions: [], agents: [], feed: [], totals: {} }); } } catch (e) {}
    /* the style console follows the selected mode */
    try { if (window.__hfStyleSync) window.__hfStyleSync(); } catch (e) {}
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
  let _PERF_TIER = null, _PERF_GPU = null, _PERF_LASTV = '__none__';
  function detectGPU() {
    /* one-shot probe so perfTier() (called many times/frame) is a cached string */
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) return 'none';
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const r = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
      try { const l = gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch (e) {}
      return r || 'unknown';
    } catch (e) { return 'unknown'; }
  }
  function computeTier() {
    const v = HF_CFG.perf || 'auto';
    if (v !== 'auto') return v;
    try {
      const hw = navigator.hardwareConcurrency || 4;
      const mem = navigator.deviceMemory || 4;
      if (_PERF_GPU === null) _PERF_GPU = detectGPU();
      const g = String(_PERF_GPU).toLowerCase();
      const software = /basic render|software|llvmpipe|swiftshader|mesa offscreen|no gpu|none/.test(g);
      const discrete = /nvidia|geforce|quadro|rtx|gtx|radeon (rx|hd)|apple m[0-9]|arc /.test(g);
      const integrated = /intel.*(hd graphics|uhd|iris)|microsoft basic/.test(g) && !/arc/.test(g);
      const px = (window.innerWidth || 1920) * (window.innerHeight || 1080) * (window.devicePixelRatio || 1);
      /* full-screen glow at high dpr is brutal on integrated GPUs / software rasterisers */
      if (software || hw <= 2 || mem <= 2) return 'saver';
      if (discrete && hw >= 8) return 'gpu';
      if (integrated && px > 3.2e6) return 'saver';
      if (integrated && px > 2.0e6) return 'balanced';
      if (hw >= 12 && mem >= 8 && !integrated) return 'gpu';
      if (hw >= 6) return 'balanced';
      return 'saver';
    } catch (e) { return 'balanced'; }
  }
  function perfTier() {
    const v = HF_CFG.perf || 'auto';
    if (_PERF_TIER !== null && v === _PERF_LASTV) return _PERF_TIER;
    _PERF_LASTV = v; _PERF_TIER = computeTier();
    return _PERF_TIER;
  }
  function resetPerf() { _PERF_TIER = null; _PERF_LASTV = '__none__'; }
  const F_DISPLAY = '"Bahnschrift SemiCondensed","Segoe UI Semibold","DIN Alternate",Segoe UI,sans-serif';
  const FX = { scene: null, bloom: null, overlay: null, key: '', okey: '' };
  function ensureFX(w, h, dpr) {
    const key = w + 'x' + h + 'x' + dpr;
    if (FX.key !== key || !FX.scene) {
      FX.key = key;
      const mk = function (sc) {
        const c = document.createElement('canvas');
        c.width = Math.max(2, Math.round(w * dpr * sc));
        c.height = Math.max(2, Math.round(h * dpr * sc));
        return c;
      };
      FX.scene = mk(1);
      FX.bloom = mk(0.26);
      FX.overlay = null; FX.okey = '';
    }
    /* the filmic overlay costs two full-size canvases: build it only when a layer is on */
    const vn = pv('vignette'), gr = pv('grain'), sc = pv('scan');
    if (!(vn > 0 || gr > 0 || sc > 0)) { FX.overlay = null; FX.okey = ''; return FX; }
    const okey = key + '|' + vn + ',' + gr + ',' + sc;
    if (FX.okey === okey && FX.overlay) return FX;
    FX.okey = okey;
    const o = FX.overlay && FX.overlay.width === Math.round(w * dpr) ? FX.overlay : document.createElement('canvas');
    o.width = Math.round(w * dpr); o.height = Math.round(h * dpr);
    const g = o.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (vn > 0) {
      const vg = g.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.30, w * 0.5, h * 0.5, Math.max(w, h) * 0.80);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(0.55, 'rgba(0,0,0,' + (0.25 * vn).toFixed(3) + ')');
      vg.addColorStop(1, 'rgba(0,0,0,' + Math.min(0.95, vn).toFixed(3) + ')');
      g.fillStyle = vg; g.fillRect(0, 0, w, h);
    }
    if (sc > 0) {
      g.fillStyle = 'rgba(0,0,0,' + sc.toFixed(3) + ')';
      for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
    }
    if (gr > 0) {
      const tile = document.createElement('canvas'); tile.width = tile.height = 128;
      const tg = tile.getContext('2d');
      const id = tg.createImageData(128, 128);
      for (let i = 0; i < id.data.length; i += 4) {
        const v = 200 + Math.random() * 55;
        id.data[i] = v; id.data[i + 1] = v; id.data[i + 2] = v;
        id.data[i + 3] = 16 + Math.random() * 20;
      }
      tg.putImageData(id, 0, 0);
      g.globalAlpha = Math.min(1, gr);
      g.fillStyle = g.createPattern(tile, 'repeat');
      g.fillRect(0, 0, w, h);
      g.globalAlpha = 1;
    }
    FX.overlay = o;
    return FX;
  }
  function composite(x, c, fx, qp) {
    const tt = performance.now() / 1000;
    /* a very slow camera drift + breathing bloom keeps the frame from reading as a static sticker */
    const dr = HF_CFG.quiet ? 0 : pv('drift');
    const ox = dr ? Math.sin(tt * 0.21) * 2.2 * dr : 0;
    const oy = dr ? Math.cos(tt * 0.17) * 1.5 * dr : 0;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1;
    x.fillStyle = '#03040a';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(fx.scene, ox, oy);
    const tier = perfTier();
    const tierK = tier === 'gpu' ? 1 : tier === 'saver' ? 0.35 : 0.7;
    const wantBloom = pv('bloom') * tierK;
    if (qp > 0.5 && wantBloom > 0.004) {
      const b = fx.bloom.getContext('2d');
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalCompositeOperation = 'source-over';
      b.clearRect(0, 0, fx.bloom.width, fx.bloom.height);
      b.drawImage(fx.scene, 0, 0, fx.bloom.width, fx.bloom.height);
      b.globalCompositeOperation = 'multiply';
      b.drawImage(fx.scene, 0, 0, fx.bloom.width, fx.bloom.height);
      b.globalCompositeOperation = 'source-over';
      x.globalCompositeOperation = 'lighter';
      const breathe = HF_CFG.quiet ? 0 : 0.06 * tierK * Math.sin(tt * 0.7);
      x.globalAlpha = Math.max(0, Math.min(1, wantBloom + breathe));
      x.drawImage(fx.bloom, ox, oy, c.width, c.height);
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
    }
    if (fx.overlay) x.drawImage(fx.overlay, 0, 0, c.width, c.height);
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
    /* cache key must follow accent + style params, or edits look like they did nothing */
    const ck = key + '|' + (HF_CFG.accent || '') + '|' + stySig();
    const rec = BG_CACHE.get(ck);
    if (rec && rec.w === w && rec.h === h && rec.dpr === dpr) return rec.c;
    const c = rec ? rec.c : document.createElement('canvas');
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    paint(g);
    BG_CACHE.set(ck, { c: c, w: w, h: h, dpr: dpr });
    if (BG_CACHE.size > 12) BG_CACHE.clear();
    return c;
  }
  /* graded ink + key light: the scene must carry light before any post FX reads */
  /* the whole scene background is customisable and can follow the accent,
     so the canvas and the DOM panels below share one colour world */
  function stageBg(g, w, h, box, hue) {
    const mode = HF_CFG.bgMode || 'ink';
    const tint = HF_CFG.bgTint == null ? 0.6 : HF_CFG.bgTint;
    const acc = HF_CFG.accent;
    let top, mid, bot, key;
    if (mode === 'accent') {
      top = mixHex('#0a0e1a', acc, 0.36 * tint);
      mid = mixHex('#070a13', acc, 0.24 * tint);
      bot = mixHex('#03040a', acc, 0.12 * tint);
      key = mixHex(hue, acc, 0.55);
    } else if (mode === 'tint') {
      top = mixHex('#0a0e1a', acc, 0.16 * tint);
      mid = mixHex('#070a13', acc, 0.10 * tint);
      bot = '#03040a';
      key = hue;
    } else if (mode === 'void') {
      top = '#06070d'; mid = '#04050a'; bot = '#020206';
      key = mixHex(hue, '#000000', 0.45);
    } else {
      top = '#0a0e1a'; mid = '#070a13'; bot = '#03040a'; key = hue;
    }
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, top);
    bg.addColorStop(0.45, mid);
    bg.addColorStop(1, bot);
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    blitGlow(g, key, w * 0.5, box.y + box.h * 0.40, Math.max(w, h) * 0.52, mode === 'void' ? 0.16 : 0.30);
    blitGlow(g, mode === 'accent' ? mixHex('#0d1a33', acc, 0.4) : '#0d1a33', w * 0.18, box.bot, Math.max(w, h) * 0.34, mode === 'void' ? 0.34 : 0.46);
    const hz = g.createLinearGradient(0, box.bot - 110, 0, box.bot + 40);
    hz.addColorStop(0, 'rgba(0,0,0,0)');
    hz.addColorStop(1, hexA(key, mode === 'void' ? 0.06 : 0.12));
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
    /* real aggregate usage today (tokens / cost) from the /usage feed */
    let tok = 0, cost = 0;
    try { const U = window.__USAGE; if (U && U.today) { tok = U.today.tokens || ((U.today.i || 0) + (U.today.o || 0) + (U.today.cr || 0) + (U.today.cw || 0)); cost = U.today.costUsd || 0; } } catch (e) {}
    const cells = [
      ['调用', String(now.calls.length), accent],
      ['成功', String(okN), '#7ef0a8'],
      ['失败', String(badN), badN ? '#ff7d8a' : '#4a4e57'],
      ['均耗时', avg ? (avg >= 1000 ? (avg / 1000).toFixed(1) + 's' : avg + 'ms') : '—', '#c9d2e0'],
      ['速率', String(now.rate || 0), accent],
      ['今日tok', tok ? fmtToks(tok) : '—', '#c9d2e0'],
      ['今日费', cost ? fmtCost(cost) : '—', '#f0a6c6']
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
    const scr = pv('scrim');
    if (scr > 0) blitGlow(x, '#02030a', px0 + pw / 2, py0 + ph / 2, pw * 0.92, 0.9 * scr);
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
    x.font = fsz(8.5, 600); x.fillStyle = 'rgba(186,194,206,.78)';
    x.fillText('智能体 / WORKERS · ' + workers.length, rx, ry);
    let yy = ry + 18 * LBL;
    workers.slice(0, 9).forEach(function (w) {
      const live = w.load > 0.25;
      x.beginPath(); x.arc(rx + 4, yy + 5 * LBL, 2.8 * LBL, 0, Math.PI * 2);
      x.fillStyle = hexA(w.color, live ? 1 : 0.34); x.fill();
      if (live) blitGlow(x, w.color, rx + 4, yy + 5 * LBL, 16 * LBL, 0.4);
      x.font = fsz(9.5, 600); x.fillStyle = live ? 'rgba(226,231,238,.96)' : 'rgba(166,173,184,.58)';
      x.fillText(ellip(w.name, 17), rx + 13 * LBL, yy);
      x.textAlign = 'right';
      x.font = fsz(8.5, 500);
      x.fillStyle = live ? hexA(w.color, 0.9) : 'rgba(146,153,164,.42)';
      x.fillText(ellip(agentInfo(w), 14), rx + rw, yy + 1);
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
        state: s.status || 'idle', task: s.title || '', turn: s.turn || 0, steps: s.steps || s.step || 0,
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
        tool: '', args: '', at: a.at || 0, feed: [], calls: [], model: a.model || '',
        turn: a.turn || 0, steps: a.steps || 0
      });
    });
    workers.forEach(function (w) {
      const age = w.at ? Math.max(0, (nowMs - w.at) / 1000) : 9999;
      w.age = age;
      w.load = w.dormant ? 0 : (w.active ? 1 : Math.max(0, Math.min(1, Math.exp(-age / 90))));
      if (w.calls.length) w.load = Math.max(w.load, Math.max.apply(null, w.calls.map(function (c) { return Math.exp(-c.age / 120); })));
    });
    /* join the /usage aggregate (tokens / cost / calls / model) onto each worker so
       the scene and readouts show real facts, not bare dots */
    const uIdx = {};
    try { const U = window.__USAGE; if (U && U.agents) { for (const x of U.agents) uIdx[x.id] = x; } } catch (e) {}
    workers.forEach(function (w) {
      const key = w.kind === 'sess' ? 'dsh' : String(w.id || '').replace('a:', '');
      const u = uIdx[key];
      w.u = u ? { tokens: u.tokens || 0, cost: u.costUsd || 0, calls: u.calls || 0, hit: u.hit || 0 } : null;
      if (!w.model && u && u.models && u.models[0]) w.model = u.models[0].model;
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
    markEvents(workers);
    return {
      st: st, workers: workers, focus: focus, calls: allCalls,
      busy: busy, status: status, phase: phase, toolName: toolName,
      toolArgs: toolArgs, liveTool: liveTool, newest: newest,
      recentLabel: liveTool ? '当前任务' : '最近调用',
      recentColor: liveTool ? null : (newest ? newest.cat.color : null),
      agentName: focus ? focus.name : 'LOCAL',
      agentColor: focus ? focus.color : HF_CFG.accent,
      title: (focus && focus.task) || (allCalls[0] ? ('最近：' + allCalls[0].name) : '本机智能体待命'),
      turn: workers.reduce(function (a, w) { return a + (w.turn || 0); }, 0),
      step: workers.reduce(function (a, w) { return a + (w.steps || 0); }, 0),
      events: tot.events || 0, tools: tot.tools || 0, errors: tot.errors || 0,
      rate: st.rate || 0, liveCount: workers.filter(function (w) { return w.load > 0.25; }).length
    };
  }

  /* ============================================================
     SHARED 3D MODEL — one independent cluster per agent.

     Hard rules this block obeys:
       1. Agents are NOT connected to each other. No line, orbit, field
          or fibre ever runs between two different agents.
       2. The only links drawn are agent -> its own tasks / tool calls.
       3. Every moving element is derived from real data: the call name,
          its duration, its ok flag and its age. Nothing animates on a
          decorative timer pretending to be work.
       4. Depth is real: perspective projection (cam3), scene rotation
          (rot3), depth fog (fogA) and painter-order z sorting.
       5. Text is sized from the real canvas width (fsz) so a 4K
          wallpaper stays as legible as the DOM text in FLOW.
     ============================================================ */
  const SEEN_CALLS = new Map();
  const FLASH_AT = new Map();
  /* a newly arrived call fires a 0.9 s flash on that agent only */
  function markEvents(workers) {
    const t = performance.now();
    for (let i = 0; i < workers.length; i++) {
      const wk = workers[i];
      const n = wk.calls.length;
      const prev = SEEN_CALLS.get(wk.id);
      if (prev != null && n > prev) FLASH_AT.set(wk.id, t);
      SEEN_CALLS.set(wk.id, n);
    }
    if (FLASH_AT.size > 64) FLASH_AT.clear();
  }
  function flashOf(id) {
    const t = FLASH_AT.get(id);
    return t ? Math.max(0, 1 - (performance.now() - t) / 900) : 0;
  }
  let LBL = 1;                                   /* label scale, set per frame from canvas width */
  function fsz(px, weight) { return (weight || 700) + ' ' + (px * LBL).toFixed(1) + 'px ' + FONT; }
  function fsd(px, weight) { return (weight || 700) + ' ' + (px * LBL).toFixed(1) + 'px ' + F_DISPLAY; }
  function hashStr(s) {
    let h = 0; s = String(s || '');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
    return h;
  }
  /* deterministic placement on a 3D shell; the busy agent sits nearest */
  function clusterLayout(now, box, opt) {
    const ws = now.workers.slice(0, opt.max || 9);
    const n = ws.length;
    const spin = HF_CFG.quiet ? 0 : M_T * (opt.spin == null ? 0.05 : opt.spin);
    const ca = Math.cos(spin), sa = Math.sin(spin), cb = Math.cos(spin * 0.45), sb = Math.sin(spin * 0.45);
    const out = [];
    for (let i = 0; i < n; i++) {
      const wk = ws[i];
      const focus = !!(now.focus && wk.id === now.focus.id);
      const seed = hashStr(wk.id);
      const t = n === 1 ? 0.5 : (i + 0.5) / n;
      const a = i * 2.399963 - Math.PI / 2;
      const yz = (1 - 2 * t) * (opt.flat == null ? 0.82 : opt.flat);
      const ring = Math.sqrt(Math.max(0.06, 1 - yz * yz));
      const rr = (opt.r0 == null ? 0.60 : opt.r0) + 0.30 * Math.sqrt(t);
      const px = Math.cos(a) * ring * rr;
      const py = yz * rr;
      const pz = Math.sin(a) * ring * rr * (opt.depth == null ? 1 : opt.depth) + (focus ? 0.5 : 0);
      const p = rot3(px, py, pz, ca, sa, cb, sb);
      const P = cam3(p.x, p.y, p.z, box.cx, box.cy, opt.sc);
      /* anisotropic spread: use the real width of a 16:9 stage instead of a circle */
      if (opt.sx && opt.sx !== 1) P.x = box.cx + (P.x - box.cx) * opt.sx;
      if (opt.sy && opt.sy !== 1) P.y = box.cy + (P.y - box.cy) * opt.sy;
      /* keep every system inside the usable stage: nothing may be clipped by the
         right-hand worker rail or by the top/bottom furniture */
      /* each agent breathes on its own slow clock: the field never looks frozen,
         and dormant agents stay put so the layout still reads as stable */
      if (!wk.dormant && !HF_CFG.quiet) {
        P.x += Math.sin(M_T * 0.11 + seed * 0.0011) * 12 * (0.4 + 0.6 * wk.load);
        P.y += Math.cos(M_T * 0.09 + seed * 0.0017) * 9 * (0.4 + 0.6 * wk.load);
      }
      const padL = opt.padL == null ? 96 : opt.padL;
      const padR = opt.padR == null ? 372 : opt.padR;
      /* padB keeps clusters clear of the per-style readout along the bottom */
      const padB = opt.padB == null ? 168 : opt.padB;
      P.x = Math.max(padL, Math.min(box.w - padR, P.x));
      P.y = Math.max(box.top + 52, Math.min(box.bot - padB, P.y));
      out.push({
        wk: wk, i: i, n: n, focus: focus, X: P.x, Y: P.y, k: P.k, z: p.z,
        calls: wk.calls, load: wk.load, dormant: !!wk.dormant, seed: seed,
        color: agentCol(wk), col: actCol(wk), flash: flashOf(wk.id),
        live: !!(now.focus && now.focus.id === wk.id && now.liveTool)
      });
    }
    out.sort(function (A, B) { return A.z - B.z; });
    return out;
  }
  /* a call's own phase: derived from when it really happened, never random */
  function callPhase(c, span) {
    const seed = (c.at || 0) % 9973;
    return ((seed / 9973) + (c.age || 0) / (span || 60)) % 1;
  }
  function durLabel(c) {
    if (!c.ms) return '';
    return c.ms >= 1000 ? (c.ms / 1000).toFixed(1) + 's' : Math.round(c.ms) + 'ms';
  }
  /* real per-agent facts (model / tokens / cost / calls) from the /usage feed */
  function fmtToks(n) { if (!n) return ''; return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(0) + 'k' : '' + n; }
  function fmtCost(c) { if (!c) return ''; return '$' + (c < 0.01 ? c.toFixed(3) : c < 1 ? c.toFixed(2) : c.toFixed(0)); }
  function shortMdl(m) { m = String(m || ''); m = m.replace(/^[\w.-]+\//, ''); return (m.split(/[-\s(]/)[0] || '').slice(0, 16); }
  function agentInfo(w) {
    const b = [];
    if (w.model) b.push(shortMdl(w.model));
    if (w.u) { if (w.u.tokens) b.push(fmtToks(w.u.tokens) + 'tok'); if (w.u.cost) b.push(fmtCost(w.u.cost)); }
    const c = (w.calls && w.calls.length) || (w.u && w.u.calls) || 0;
    if (c) b.push(c + '次');
    if (!b.length && w.state) b.push(w.state);
    return b.join(' · ');
  }
  /* ============================================================
     COLOUR + LIVE-TIMING PLUMBING (shared by every style)
     ============================================================ */
  /* colourMode: 'cat' = tool-category colours (default), 'agent' = the agent's own
     identity colour everywhere, 'accent' = one unified accent colour everywhere.
     All three are honoured by all six styles, so the accent picker is never a dead knob. */
  function agentCol(wk) {
    const m = HF_CFG.colorMode || 'cat';
    if (m === 'accent') return HF_CFG.accent;
    return (wk && wk.color) || HF_CFG.accent;
  }
  function callCol(ownerColor, c) {
    const m = HF_CFG.colorMode || 'cat';
    if (m === 'accent') return HF_CFG.accent;
    if (m === 'agent') return ownerColor || HF_CFG.accent;
    return (c && c.cat && c.cat.color) || HF_CFG.accent;
  }
  /* elapsed seconds of the tool that is running right now, measured locally from the
     moment that tool first appeared — real feedback, not a decorative stopwatch */
  const LIVE_SINCE = new Map();
  function liveElapsed(now) {
    if (!now.liveTool || !now.focus) { LIVE_SINCE.clear(); return 0; }
    const key = now.focus.id + '|' + now.toolName;
    const t = performance.now();
    if (!LIVE_SINCE.has(key)) { LIVE_SINCE.clear(); LIVE_SINCE.set(key, t); }
    return (t - LIVE_SINCE.get(key)) / 1000;
  }
  /* eased activity: gives every style the same continuous, FLOW-like response
     instead of snapping between idle and busy */
  let AC_SMOOTH = 0, RATE_SMOOTH = 0;
  function acSmooth(now) {
    const tgt = now.busy ? 1 : Math.min(1, (now.rate || 0) / 8);
    AC_SMOOTH += (tgt - AC_SMOOTH) * 0.09;
    RATE_SMOOTH += ((now.rate || 0) - RATE_SMOOTH) * 0.12;
    return AC_SMOOTH;
  }
  function fmtElapsed(s) {
    if (!(s > 0)) return '';
    return s >= 60 ? Math.floor(s / 60) + 'm' + String(Math.round(s % 60)).padStart(2, '0') + 's' : s.toFixed(1) + 's';
  }
  /* shared readout data: every style shows the same facts, only the shape differs */
  function readoutData(now) {
    const el = liveElapsed(now);
    const ac = acSmooth(now);
    const tool = now.toolName || (now.busy ? now.phase : '');
    const label = now.liveTool ? '正在执行' : (now.newest ? '最近调用' : '待命');
    return {
      tool: tool, args: now.toolArgs || '', label: label, phase: now.phase,
      elapsed: el, elapsedTxt: fmtElapsed(el), ac: ac, rate: RATE_SMOOTH,
      agent: now.agentName || 'LOCAL', color: now.agentColor || HF_CFG.accent,
      title: now.title || '', turn: now.turn || 0, step: now.step || 0,
      tools: now.tools || 0, calls: now.calls.length, busy: now.busy,
      prog: Math.min(1, el / 45), sweep: (performance.now() / 1000)
    };
  }
  /* thin glass plate used by several readouts; deliberately not the old shared box */
  function glassSlab(x, px, py, pw, ph, accent, a) {
    const g = x.createLinearGradient(0, py, 0, py + ph);
    g.addColorStop(0, 'rgba(14,18,26,' + (0.90 * a) + ')');
    g.addColorStop(1, 'rgba(5,7,12,' + (0.94 * a) + ')');
    x.fillStyle = g; rrect(x, px, py, pw, ph, 8 * LBL); x.fill();
    const hl = x.createLinearGradient(px, py, px + pw, py);
    hl.addColorStop(0, hexA(accent, 0)); hl.addColorStop(0.4, hexA(accent, 0.6 * a)); hl.addColorStop(1, hexA(accent, 0));
    x.fillStyle = hl; x.fillRect(px + 8 * LBL, py + 0.4, pw - 16 * LBL, 1);
    x.strokeStyle = hexA(accent, 0.22 * a); x.lineWidth = M_HAIR * LBL;
    rrect(x, px, py, pw, ph, 8 * LBL); x.stroke();
  }

  /* 4-point diffraction spike: reads as a star, not as a node in a graph */
  function starSpike(x, px, py, r, col, a) {
    if (!(r > 0)) return;
    x.strokeStyle = hexA(col, a * 0.55); x.lineWidth = M_HAIR * LBL;
    x.beginPath();
    x.moveTo(px - r, py); x.lineTo(px + r, py);
    x.moveTo(px, py - r); x.lineTo(px, py + r);
    x.stroke();
  }
  /* load gauge: a real ring for a real number, so brightness/size read as data */
  function loadArc(x, cx2, cy2, r, load, col, a, lw) {
    if (!(r > 0)) return;
    x.beginPath(); x.arc(cx2, cy2, r, 0, Math.PI * 2);
    x.strokeStyle = hexA(col, a * 0.14); x.lineWidth = lw * 0.7; x.stroke();
    if (load > 0.01) {
      x.beginPath();
      x.arc(cx2, cy2, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, load));
      x.strokeStyle = hexA(col, a * 0.82); x.lineWidth = lw; x.stroke();
    }
  }
  /* small dark plate behind a floating label so it never fights the scene */
  function labelScrim(x, tx, ty, tw, th, a) {
    x.fillStyle = 'rgba(4,6,12,' + (a * 0.58) + ')';
    x.fillRect(tx - 4 * LBL, ty - th * 0.72, Math.max(4, tw + 8 * LBL), th);
  }
  /* colour helpers: activation tinting so dormant agents read as grey */
  function hex2rgb(h) {
    const s = String(h || '#8d939c').replace('#', '');
    const n = (s.length === 3 ? s.split('').map(function (c) { return c + c; }).join('') : s).padEnd(6, '0').slice(0, 6);
    return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
  }
  function mixHex(c1, c2, t) {
    const A = hex2rgb(c1), B = hex2rgb(c2);
    const k = Math.max(0, Math.min(1, t));
    return '#' + [0, 1, 2].map(function (i) {
      return Math.round(A[i] + (B[i] - A[i]) * k).toString(16).padStart(2, '0');
    }).join('');
  }
  /* a dormant / never-seen agent is desaturated: activation is visible at a glance */
  function actCol(wk) {
    const base = agentCol(wk);
    if (wk && wk.dormant) return mixHex(base, '#5b6472', 0.78);
    return base;
  }
  /* ============================================================
     READOUT 1 · NEBULA — 星表拨盘：外环事件速率、内环实时耗时扫描、
     中心相位；右侧红移条显示真实耗时分布。
     ============================================================ */
  function readoutNebula(x, w, h, box, now) {
    const d = readoutData(now);
    const R = 46 * LBL, cx = 30 + R + 8 * LBL, cy = box.bot - R - 20 * LBL;
    const accent = HF_CFG.accent;
    /* dial body */
    blitGlow(x, accent, cx, cy, R * 2.1, 0.16 + 0.16 * d.ac);
    x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2);
    x.fillStyle = 'rgba(5,7,13,.82)'; x.fill();
    x.strokeStyle = hexA(accent, 0.30); x.lineWidth = M_HAIR * 1.4 * LBL; x.stroke();
    /* outer ring: real event rate (0..20) */
    const rateFrac = Math.max(0.02, Math.min(1, d.rate / 20));
    x.beginPath(); x.arc(cx, cy, R * 0.94, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rateFrac);
    x.strokeStyle = hexA(accent, 0.85); x.lineWidth = 2.6 * LBL; x.stroke();
    /* inner ring: elapsed sweep of the running tool */
    if (d.busy) {
      const sw = -Math.PI / 2 + (d.sweep * 1.6) % (Math.PI * 2);
      x.beginPath(); x.arc(cx, cy, R * 0.72, sw, sw + 0.9 + 0.5 * d.ac);
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2.2 * LBL; x.stroke();
      x.beginPath(); x.arc(cx, cy, R * 0.72, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, d.prog));
      x.strokeStyle = hexA(d.color, 0.55); x.lineWidth = 1.4 * LBL; x.stroke();
    }
    /* ticks: one per real tool call, up to 24 */
    const ticks = Math.min(24, d.calls);
    for (let i = 0; i < ticks; i++) {
      const a2 = -Math.PI / 2 + (i / Math.max(1, ticks)) * Math.PI * 2;
      const c = now.calls[i];
      x.beginPath();
      x.moveTo(cx + Math.cos(a2) * R * 0.84, cy + Math.sin(a2) * R * 0.84);
      x.lineTo(cx + Math.cos(a2) * R * 0.90, cy + Math.sin(a2) * R * 0.90);
      x.strokeStyle = hexA(callCol(d.color, c), c && c.ok === false ? 0.95 : 0.55);
      x.lineWidth = (c && c.idx === 0 ? 2.2 : 1.2) * LBL; x.stroke();
    }
    /* hub */
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = fsd(13, 700); x.fillStyle = d.busy ? '#ffffff' : 'rgba(226,232,242,.86)';
    x.fillText(d.busy ? d.phase : (d.calls ? '收束' : '待命'), cx, cy - 5 * LBL);
    x.font = fsz(8, 500); x.fillStyle = hexA(accent, 0.9);
    x.fillText(d.elapsedTxt || (d.rate ? d.rate.toFixed(1) + '/s' : '—'), cx, cy + 10 * LBL);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';

    /* readout slab to the right of the dial */
    const sx = cx + R + 16 * LBL, sw2 = Math.min(430, w * 0.26), sh = 74 * LBL, sy = cy - sh / 2;
    glassSlab(x, sx, sy, sw2, sh, accent, 1);
    x.textBaseline = 'top';
    x.font = fsz(8, 600); x.fillStyle = hexA(accent, 0.85);
    x.fillText(d.label + ' · ' + ellip(d.agent, 12), sx + 12 * LBL, sy + 9 * LBL);
    x.font = fsd(16, 700); x.fillStyle = '#ffffff';
    x.fillText(ellip(d.tool || '—', 22), sx + 12 * LBL, sy + 22 * LBL);
    x.font = fsz(9, 500); x.fillStyle = 'rgba(178,186,198,.88)';
    x.fillText(ellip(d.args || ('T' + d.turn + ' · S' + d.step + ' · ' + d.tools + ' 工具'), 40), sx + 12 * LBL, sy + 45 * LBL);
    /* duration bar: average of the real call durations */
    const durs = now.calls.filter(function (c) { return c.ms > 0; }).map(function (c) { return c.ms; });
    const avg = durs.length ? durs.reduce(function (a2, b2) { return a2 + b2; }, 0) / durs.length : 0;
    const maxd = durs.length ? Math.max.apply(null, durs) : 0;
    const bw = sw2 - 24 * LBL;
    x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(sx + 12 * LBL, sy + sh - 12 * LBL, bw, 3 * LBL);
    if (maxd > 0) {
      x.fillStyle = hexA(accent, 0.9);
      x.fillRect(sx + 12 * LBL, sy + sh - 12 * LBL, bw * Math.min(1, avg / maxd), 3 * LBL);
    }
    x.textBaseline = 'alphabetic';
  }

  /* ============================================================
     READOUT 2 · ORBIT — 轨道仪：三层同心弧（回合/耗时/速率），
     一颗彗星沿弧扫过，工具名沿切线引出。
     ============================================================ */
  function readoutOrbit(x, w, h, box, now) {
    const d = readoutData(now);
    const accent = HF_CFG.accent;
    const R = 40 * LBL;
    const cx = w * 0.5, cy = box.bot - R - 22 * LBL;
    blitGlow(x, d.color, cx, cy, R * 1.35, 0.08 + 0.10 * d.ac);
    /* three concentric gauges, each a real number */
    const rings = [
      { r: 1.00, frac: Math.min(1, d.step / 40), col: accent, lw: 2.4, lab: 'STEP ' + d.step },
      { r: 0.78, frac: Math.min(1, d.prog), col: d.color, lw: 2.4, lab: d.elapsedTxt || 'ELAPSED' },
      { r: 0.56, frac: Math.min(1, d.rate / 20), col: '#8fe3ff', lw: 2.0, lab: 'RATE ' + (d.rate || 0).toFixed(0) }
    ];
    rings.forEach(function (rg) {
      const rr = R * rg.r;
      x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI * 2);
      x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = rg.lw * LBL * 0.7; x.stroke();
      if (rg.frac > 0.005) {
        x.beginPath(); x.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rg.frac);
        x.strokeStyle = hexA(rg.col, 0.92); x.lineWidth = rg.lw * LBL; x.stroke();
      }
    });
    /* comet sweeping the outer ring while a tool runs */
    if (d.busy && !HF_CFG.quiet) {
      const a2 = -Math.PI / 2 + (d.sweep * 1.9) % (Math.PI * 2);
      const px2 = cx + Math.cos(a2) * R, py2 = cy + Math.sin(a2) * R;
      for (let q = 1; q <= 6; q++) {
        const aa = a2 - q * 0.09;
        x.beginPath(); x.arc(cx + Math.cos(aa) * R, cy + Math.sin(aa) * R, Math.max(0.4, 2.4 * LBL * (1 - q / 7)), 0, Math.PI * 2);
        x.fillStyle = 'rgba(255,255,255,' + (0.5 * (1 - q / 7)) + ')'; x.fill();
      }
      blitGlow(x, '#ffffff', px2, py2, 12 * LBL, 0.6);
    }
    /* hub: the star of the current system */
    starSpike(x, cx, cy, R * 0.26 * (0.6 + 0.4 * d.ac), '#ffffff', 0.32);
    x.beginPath(); x.arc(cx, cy, (2.4 + 1.6 * d.ac) * LBL, 0, Math.PI * 2);
    x.fillStyle = 'rgba(255,255,255,.82)'; x.fill();

    /* leader line out to a real glass slab, so the readout never floats on the rings */
    const la = -Math.PI * 0.78;
    const lx0 = cx + Math.cos(la) * R * 1.02, ly0 = cy + Math.sin(la) * R * 1.02;
    const pw2 = Math.min(300, w * 0.175), ph2 = 54 * LBL;
    const px2 = Math.max(24, cx - R * 2.1 - pw2), py2 = Math.max(box.y + 6, cy - R * 1.5 - ph2 * 0.5);
    hline(x, lx0, ly0, px2 + pw2, py2 + ph2 * 0.5, hexA(accent, 0.42), M_HAIR * 1.2 * LBL);
    glassSlab(x, px2, py2, pw2, ph2, accent, 1);
    x.fillStyle = hexA(d.color, 0.95); x.fillRect(px2, py2 + 9 * LBL, 2.2 * LBL, ph2 - 18 * LBL);
    x.textAlign = 'left'; x.textBaseline = 'top';
    x.font = fsz(8, 600); x.fillStyle = hexA(accent, 0.92);
    x.fillText(d.label + ' · ' + ellip(d.agent, 12), px2 + 11 * LBL, py2 + 8 * LBL);
    x.font = fsd(13.5, 700); x.fillStyle = '#ffffff';
    x.fillText(ellip(d.tool || '—', 20), px2 + 11 * LBL, py2 + 19 * LBL);
    x.font = fsz(8, 500); x.fillStyle = 'rgba(180,188,200,.88)';
    x.fillText(ellip(d.args || ('T' + d.turn + ' · S' + d.step + ' · 调用 ' + d.calls), 30), px2 + 11 * LBL, py2 + 37 * LBL);
    if (d.elapsedTxt) {
      x.textAlign = 'right'; x.font = fsd(11, 700); x.fillStyle = hexA(accent, 0.95);
      x.fillText(d.elapsedTxt, px2 + pw2 - 11 * LBL, py2 + 8 * LBL);
    }
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    /* right-hand mirror: ring legends */
    rings.forEach(function (rg, i) {
      const yy = cy - R * 0.6 + i * 15 * LBL;
      x.fillStyle = hexA(rg.col, 0.95); x.fillRect(cx + R * 1.5, yy, 9 * LBL, 2.4 * LBL);
      x.font = fsz(8, 500); x.fillStyle = 'rgba(186,194,206,.85)';
      x.fillText(rg.lab, cx + R * 1.5 + 14 * LBL, yy + 3 * LBL);
    });
  }

  /* ============================================================
     READOUT 3 · SYNAPSE — 读数挂在「正在执行的那个神经元」上：
     从胞体引出一条轴突支线到终末读数牌，牌上是流式同款的
     工具名/参数/耗时提取，只是换成了突触Raster 的展示方式。
     ============================================================ */
  function readoutSynapse(x, w, h, box, now, cl) {
    const d = readoutData(now);
    const accent = HF_CFG.accent;
    /* anchor on the neuron that is actually running the task */
    let host = null;
    if (cl && cl.length) {
      for (let i = 0; i < cl.length; i++) if (cl[i].focus) { host = cl[i]; break; }
      if (!host) host = cl[cl.length - 1];
    }
    const pw = Math.min(248, w * 0.155), ph = 58 * LBL;
    let px, py, ax, ay;
    const crowded = cl && cl.length > 8;
    if (host && !crowded) {
      /* few nodes: sit the plaque just outside the host, toward the emptier side */
      const outward = host.X > w * 0.5;
      px = outward ? host.X - 84 * LBL - pw : host.X + 84 * LBL;
      py = Math.max(box.y + 8, Math.min(box.bot - ph - 8, host.Y - ph * 0.45));
      ax = host.X; ay = host.Y;
    } else if (host) {
      /* crowded: pin to the top-left corner so it never covers another neuron,
         a leader line still ties it to the executing node */
      px = 26; py = box.y + 6; ax = host.X; ay = host.Y;
    } else { px = 30; py = box.bot - ph - 14; ax = px; ay = py; }
    /* keep the whole plaque on screen and clear of the right-hand rail */
    px = Math.max(20, Math.min(w - pw - 344, px));

    /* axon branch from the soma to the plaque, with travelling spikes */
    const ex = px < ax ? px + pw : px;
    hline(x, ax, ay, ex, py + ph * 0.5, hexA(d.color, 0.34), M_HAIR * 1.6 * LBL);
    if (d.busy && !HF_CFG.quiet) {
      for (let q = 0; q < 3; q++) {
        const t2 = ((d.sweep * 0.9 + q / 3) % 1);
        const sx2 = ax + (ex - ax) * t2, sy2 = ay + (py + ph * 0.5 - ay) * t2;
        blitGlow(x, '#dff0ff', sx2, sy2, 11 * LBL, 0.55);
        x.beginPath(); x.arc(sx2, sy2, 1.9 * LBL, 0, Math.PI * 2);
        x.fillStyle = 'rgba(255,255,255,.95)'; x.fill();
      }
    }
    /* the plaque */
    glassSlab(x, px, py, pw, ph, d.color, 1);
    x.fillStyle = hexA(d.color, 0.9); x.fillRect(px, py + 9 * LBL, 2.2 * LBL, ph - 18 * LBL);
    x.textBaseline = 'top'; x.textAlign = 'left';
    x.font = fsz(7.5, 600); x.fillStyle = hexA(d.color, 1);
    x.fillText(d.label + ' · ' + ellip(d.agent, 12), px + 11 * LBL, py + 8 * LBL);
    x.font = fsd(12.5, 700); x.fillStyle = '#ffffff';
    x.fillText(ellip(d.tool || '—', 20), px + 11 * LBL, py + 18 * LBL);
    x.font = fsz(7.5, 500); x.fillStyle = 'rgba(222,229,238,.97)';
    x.fillText(ellip(d.args || d.title || '', 30), px + 11 * LBL, py + 33 * LBL);
    /* raster: the last real calls as ticks, height = duration, red = failed */
    const rx0 = px + 11 * LBL, ry0 = py + ph - 15 * LBL, rw = pw - 22 * LBL;
    x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(rx0, ry0 + 8 * LBL, rw, M_HAIR * LBL);
    const n = Math.min(18, now.calls.length);
    const maxms = Math.max(1, now.calls.slice(0, n).reduce(function (m, c) { return Math.max(m, c.ms || 0); }, 1));
    for (let i = 0; i < n; i++) {
      const c = now.calls[i];
      const bx = rx0 + (i / Math.max(1, n)) * rw;
      const bh = Math.max(2 * LBL, (c.ms || 0) / maxms * 12 * LBL);
      x.fillStyle = hexA(callCol(d.color, c), c.ok === false ? 0.95 : 0.72);
      x.fillRect(bx, ry0 + 8 * LBL - bh, Math.max(1.4 * LBL, rw / n * 0.5), bh);
    }
    x.font = fsz(7, 500); x.fillStyle = 'rgba(150,158,170,.78)';
    x.fillText('最近 ' + n + ' 次调用', rx0, ry0 + 11 * LBL);
    if (d.elapsedTxt) {
      x.textAlign = 'right'; x.font = fsd(11, 700); x.fillStyle = hexA(accent, 0.95);
      x.fillText(d.elapsedTxt, px + pw - 12 * LBL, py + 9 * LBL);
      x.textAlign = 'left';
    }
    x.textBaseline = 'alphabetic';
  }

  /* ============================================================
     READOUT 4 · CASCADE — 水尺：竖直量水柱，水位＝当前工具已耗时，
     刻度是真实调用，水面标签跟着水位走，底部按真实调用起涟漪。
     ============================================================ */
  function readoutCascade(x, w, h, box, now) {
    const d = readoutData(now);
    const accent = HF_CFG.accent;
    const NEARY = box.bot - 40;                 // same near baseline as the lanes
    const gw = 34 * LBL, gh = Math.min(box.h * 0.66, NEARY - (box.y + 150));
    const gx = 34, gy = NEARY - gh;
    /* gauge body */
    x.fillStyle = 'rgba(6,9,15,.80)'; rrect(x, gx, gy, gw, gh, 5 * LBL); x.fill();
    x.strokeStyle = hexA(accent, 0.30); x.lineWidth = M_HAIR * 1.3 * LBL; rrect(x, gx, gy, gw, gh, 5 * LBL); x.stroke();
    /* water level = elapsed of the running tool (0..45 s full scale) */
    const frac = d.busy ? Math.max(0.03, Math.min(1, d.prog)) : Math.max(0.02, Math.min(1, d.rate / 20));
    const wh = gh * frac;
    const wg = x.createLinearGradient(0, gy + gh - wh, 0, gy + gh);
    wg.addColorStop(0, hexA(accent, 0.55));
    wg.addColorStop(1, hexA(accent, 0.16));
    x.fillStyle = wg; x.fillRect(gx + 2 * LBL, gy + gh - wh, gw - 4 * LBL, wh);
    /* meniscus + travelling highlight */
    x.fillStyle = hexA('#ffffff', 0.75); x.fillRect(gx + 2 * LBL, gy + gh - wh, gw - 4 * LBL, 1.4 * LBL);
    if (d.busy && !HF_CFG.quiet) {
      const yy = gy + gh - wh + ((d.sweep * 26) % Math.max(8, wh));
      x.fillStyle = hexA('#ffffff', 0.16); x.fillRect(gx + 2 * LBL, yy, gw - 4 * LBL, 2 * LBL);
    }
    /* graduations: one tick per real call, length by duration */
    const n = Math.min(14, now.calls.length);
    const maxms = Math.max(1, now.calls.slice(0, n).reduce(function (m, c) { return Math.max(m, c.ms || 0); }, 1));
    for (let i = 0; i < n; i++) {
      const c = now.calls[i];
      const ty = gy + gh - 6 * LBL - (i / Math.max(1, n)) * (gh - 14 * LBL);
      const tl = (5 + 13 * ((c.ms || 0) / maxms)) * LBL;
      x.fillStyle = hexA(callCol(d.color, c), c.ok === false ? 0.95 : 0.6);
      x.fillRect(gx + gw - tl, ty, tl, Math.max(1.2, 1.6 * LBL));
    }
    /* floating tag rides the water line */
    const tw = Math.min(286, w * 0.155), th = 56 * LBL;
    const tx = gx + gw + 14 * LBL, ty2 = Math.max(gy, Math.min(gy + gh - th, gy + gh - wh - th * 0.5));
    hline(x, gx + gw, gy + gh - wh, tx, ty2 + th * 0.5, hexA(accent, 0.4), M_HAIR * 1.2 * LBL);
    glassSlab(x, tx, ty2, tw, th, accent, 1);
    x.textBaseline = 'top'; x.textAlign = 'left';
    x.font = fsz(8, 600); x.fillStyle = hexA(accent, 0.9);
    x.fillText(d.label + ' · ' + ellip(d.agent, 12) + (d.elapsedTxt ? ' · ' + d.elapsedTxt : ''), tx + 11 * LBL, ty2 + 8 * LBL);
    x.font = fsd(15, 700); x.fillStyle = '#ffffff';
    x.fillText(ellip(d.tool || '—', 20), tx + 11 * LBL, ty2 + 21 * LBL);
    x.font = fsz(8.5, 500); x.fillStyle = 'rgba(178,186,198,.86)';
    x.fillText(ellip(d.args || ('速率 ' + (d.rate || 0).toFixed(1) + ' · 调用 ' + d.calls), 34), tx + 11 * LBL, ty2 + 40 * LBL);
    x.textBaseline = 'alphabetic';
    /* scale caption */
    x.font = fsz(7.5, 500); x.fillStyle = 'rgba(150,158,170,.78)'; x.textAlign = 'left';
    x.fillText('水尺 · 45s 满量程', gx, gy - 8 * LBL);
  }

  /* ============================================================
     READOUT 5 · AURORA — 幕帘读数：工具名做成一条发光的极光幕，
     幕宽＝真实耗时进度，竖向条纹的流动速度＝真实事件速率。
     ============================================================ */
  function readoutAurora(x, w, h, box, now) {
    const d = readoutData(now);
    const accent = HF_CFG.accent;
    const cw = Math.min(560, w * 0.34), ch = 40 * LBL;
    const cx0 = (w - cw) * 0.42, cy0 = box.y + 10 * LBL;
    /* curtain backing */
    x.fillStyle = 'rgba(4,6,12,.72)'; rrect(x, cx0, cy0, cw, ch, 6 * LBL); x.fill();
    /* the curtain itself: width = real progress / rate */
    const frac = d.busy ? Math.max(0.04, Math.min(1, d.prog)) : Math.max(0.03, Math.min(1, d.rate / 20));
    const fw = cw * frac;
    const cg = x.createLinearGradient(cx0, cy0, cx0 + fw, cy0);
    cg.addColorStop(0, hexA(d.color, 0.10));
    cg.addColorStop(0.55, hexA(d.color, 0.42));
    cg.addColorStop(1, hexA(accent, 0.62));
    x.save();
    x.beginPath(); rrect(x, cx0, cy0, Math.max(4, fw), ch, 6 * LBL); x.clip();
    x.fillStyle = cg; x.fillRect(cx0, cy0, fw, ch);
    /* vertical striations drift at the real event rate */
    const spd = HF_CFG.quiet ? 0 : (10 + d.rate * 7);
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const sx2 = cx0 + ((i * 23 + d.sweep * spd) % cw);
      if (sx2 > cx0 + fw) continue;
      const hh = ch * (0.35 + 0.5 * ((i * 37) % 9) / 9);
      const sg = x.createLinearGradient(0, cy0 + ch - hh, 0, cy0 + ch);
      sg.addColorStop(0, hexA(accent, 0));
      sg.addColorStop(1, hexA(accent, 0.22));
      x.fillStyle = sg; x.fillRect(sx2, cy0 + ch - hh, 1.6 * LBL, hh);
    }
    x.globalCompositeOperation = 'source-over';
    x.restore();
    x.strokeStyle = hexA(accent, 0.34); x.lineWidth = M_HAIR * 1.3 * LBL; rrect(x, cx0, cy0, cw, ch, 6 * LBL); x.stroke();
    /* text rides inside the curtain */
    x.textBaseline = 'middle'; x.textAlign = 'left';
    x.font = fsz(8, 600); x.fillStyle = hexA(accent, 0.95);
    x.fillText(d.label + ' · ' + ellip(d.agent, 12), cx0 + 12 * LBL, cy0 + 11 * LBL);
    x.font = fsd(15, 700); x.fillStyle = '#ffffff';
    x.fillText(ellip(d.tool || '—', 24), cx0 + 12 * LBL, cy0 + 27 * LBL);
    x.textAlign = 'right';
    x.font = fsd(13, 700); x.fillStyle = d.busy ? '#ffffff' : hexA(accent, 0.9);
    x.fillText(d.elapsedTxt || ((d.rate || 0).toFixed(1) + '/s'), cx0 + cw - 12 * LBL, cy0 + 20 * LBL);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    /* sub-line: args + real counters */
    x.font = fsz(8.5, 500); x.fillStyle = 'rgba(186,194,206,.85)';
    x.fillText(ellip(d.args || ('T' + d.turn + ' · S' + d.step + ' · ' + d.tools + ' 工具 · 调用 ' + d.calls), 62), cx0 + 2 * LBL, cy0 + ch + 14 * LBL);
  }

  /* ============================================================
     Shared furniture — the readout is now per-style, so this only
     draws the worker rail, frame, numeric strip and header.
     ============================================================ */
  function modeFurniture(x, w, box, now, kicker, cn) {
    const railW = Math.min(330, w * 0.21), rx0 = w - railW - 30;
    agentRail(x, rx0, box.y + 4, railW, now.workers, Math.max(21 * LBL, Math.min(34 * LBL, (box.h - 120) / Math.max(1, now.workers.length))));
    sciFrame(x, box, HF_CFG.accent);
    statStrip(x, Math.max(30, w - 620), 44, 590, now, HF_CFG.accent);
    head(x, w, kicker, cn, now.liveCount + ' 活跃 · ' + ellip(now.title, 24));
  }

  /* ============================================================
     PHASE 相位环 — the ring's MOTION SIGNATURE encodes what the focus
     agent is really doing (Ke-wood / Michael-ZAG state semantics):
     思考=缓慢呼吸弧 · 流式=短弧顺时针跑 · 调工具=快速虚线扫 · 等待=不画.
     Agents sit around the ring as their own systems; failed calls pin red.
     ============================================================ */
  function drawPhase(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    const accent = HF_CFG.accent;
    const bg = bgLayer('phase', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#1f6f7a');
      blitGlow(g, '#082a30', box.cx, box.cy, Math.max(w, h) * 0.42, 0.7);
    });
    x.drawImage(bg, 0, 0, w, h);
    if (!now.workers.length) return;
    const cx = box.cx, cy = box.cy;
    const R = Math.min(box.w, box.h) * 0.30;
    const d = readoutData(now);
    const phase = now.phase;
    const spin = HF_CFG.quiet ? 0 : M_T * (phase === '执行' ? 0.9 : phase === '推理' ? 0.22 : 0.4);
    const breath = phase === '推理' ? (0.5 + 0.5 * Math.sin(M_T * 1.1)) : 1;
    x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2);
    x.strokeStyle = hexA(accent, 0.10); x.lineWidth = 10 * LBL; x.stroke();
    let arcLen, arcCol, dash;
    if (phase === '执行') { arcLen = 0.55 + 0.3 * Math.sin(M_T * 3); arcCol = d.color; dash = []; }
    else if (phase === '推理') { arcLen = 0.30 * breath; arcCol = accent; dash = []; }
    else if (phase === '收束') { arcLen = 0.92; arcCol = '#78e6c1'; dash = [6 * LBL, 6 * LBL]; }
    else { arcLen = 0.12; arcCol = accent; dash = []; }
    x.save(); x.translate(cx, cy); x.rotate(spin); if (dash.length) x.setLineDash(dash);
    x.beginPath(); x.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * arcLen);
    x.strokeStyle = hexA(arcCol, 0.85); x.lineWidth = 7 * LBL; x.stroke(); x.setLineDash([]); x.restore();
    if (!HF_CFG.quiet && phase !== '观测') { const ha = -Math.PI / 2 + spin + Math.PI * 2 * arcLen; blitGlow(x, arcCol, cx + Math.cos(ha) * R, cy + Math.sin(ha) * R, 20 * LBL, 0.7); }
    const ws = now.workers;
    ws.forEach(function (wk, i) {
      const a0 = (i / ws.length) * Math.PI * 2 - Math.PI / 2;
      const nx = cx + Math.cos(a0) * R, ny = cy + Math.sin(a0) * R;
      const col = actCol(wk), load = wk.load;
      x.beginPath(); x.arc(nx, ny, (4 + 7 * load) * LBL, 0, Math.PI * 2);
      const ng = x.createRadialGradient(nx, ny, 0, nx, ny, (6 + 8 * load) * LBL);
      ng.addColorStop(0, 'rgba(255,255,255,' + (0.2 + 0.7 * load) + ')'); ng.addColorStop(1, hexA(col, 0.15));
      x.fillStyle = ng; x.fill();
      if (load > 0.25) blitGlow(x, col, nx, ny, 18 * LBL * (0.6 + load), 0.5);
      if (wk.calls.some(function (c) { return c.ok === false; })) {
        const ex = cx + Math.cos(a0) * (R + 16 * LBL), ey = cy + Math.sin(a0) * (R + 16 * LBL);
        x.beginPath(); x.moveTo(nx, ny); x.lineTo(ex, ey); x.strokeStyle = 'rgba(255,125,138,.8)'; x.lineWidth = 2 * LBL; x.stroke();
        x.beginPath(); x.arc(ex, ey, 2.4 * LBL, 0, Math.PI * 2); x.fillStyle = '#ff7d8a'; x.fill();
      }
      if (HF_CFG.labels) { x.font = fsz(8, 600); x.fillStyle = hexA(load > 0.25 ? '#fff' : col, 0.8); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ellip(wk.name, 10), cx + Math.cos(a0) * (R + 30 * LBL), cy + Math.sin(a0) * (R + 30 * LBL)); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; }
    });
    glassSlab(x, cx - 90 * LBL, cy - 30 * LBL, 180 * LBL, 60 * LBL, arcCol, 1);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = fsz(8, 600); x.fillStyle = hexA(accent, 0.9); x.fillText('相位 · ' + phase, cx, cy - 16 * LBL);
    x.font = fsd(18, 800); x.fillStyle = '#fff'; x.fillText(ellip(now.toolName || now.phase, 12), cx, cy + 2 * LBL);
    x.font = fsz(8, 500); x.fillStyle = 'rgba(200,208,220,.9)'; x.fillText(ellip(now.agentName, 12) + (d.elapsedTxt ? ' · ' + d.elapsedTxt : ''), cx, cy + 20 * LBL);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    modeFurniture(x, w, box, now, 'P H A S E', '相位环 · ' + phase);
  }

  /* ============================================================
     ARC 上下文弧 — a radial bar chart of REAL token usage per agent
     (Michael-ZAG context arc): each source is one ring whose swept
     angle = that agent's tokens today / the busiest agent.
     ============================================================ */
  function drawArc(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    const accent = HF_CFG.accent;
    const bg = bgLayer('arc', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#2a5a86');
      blitGlow(g, '#0a1830', box.cx, box.cy, Math.max(w, h) * 0.44, 0.7);
    });
    x.drawImage(bg, 0, 0, w, h);
    if (!now.workers.length) return;
    const cx = box.cx, cy = box.cy;
    const U = window.__USAGE || {};
    const todayTk = (U.today && (U.today.tokens || 0)) || 0;
    const ws = now.workers.slice(0, 8);
    const hasU = ws.some(function (k) { return k.u && k.u.tokens > 0; });
    const maxV = Math.max(1, ...ws.map(function (k) { return (k.u && k.u.tokens) || (k.calls.length * 1e5); }));
    const r0 = Math.min(box.w, box.h) * 0.15, step = Math.min(22 * LBL, (Math.min(box.w, box.h) * 0.33) / Math.max(1, ws.length));
    ws.forEach(function (wk, i) {
      const rr = r0 + i * step;
      const col = actCol(wk), load = wk.load;
      const tk = (wk.u && wk.u.tokens) || (wk.calls.length * 1e5);
      const frac = Math.max(0.04, Math.min(1, tk / maxV));
      x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI * 2);
      x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = step * 0.62; x.stroke();
      x.beginPath(); x.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      x.strokeStyle = hexA(col, 0.35 + 0.55 * load); x.lineWidth = step * 0.62; x.lineCap = 'round'; x.stroke(); x.lineCap = 'butt';
      const ha = -Math.PI / 2 + Math.PI * 2 * frac; blitGlow(x, col, cx + Math.cos(ha) * rr, cy + Math.sin(ha) * rr, 12 * LBL, 0.45);
      if (HF_CFG.labels) { x.font = fsz(7.5, 600); x.fillStyle = hexA(col, 0.85); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(ellip(wk.name, 9) + '  ' + fmtToks(tk), cx + rr + 7 * LBL, cy); x.textBaseline = 'alphabetic'; x.textAlign = 'left'; }
    });
    glassSlab(x, cx - 84 * LBL, cy - 26 * LBL, 168 * LBL, 52 * LBL, accent, 1);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = fsz(8, 600); x.fillStyle = hexA(accent, 0.9); x.fillText('今日上下文', cx, cy - 13 * LBL);
    x.font = fsd(17, 800); x.fillStyle = '#fff'; x.fillText(fmtToks(todayTk) + ' tok', cx, cy + 5 * LBL);
    x.font = fsz(8, 500); x.fillStyle = 'rgba(200,208,220,.85)';
    x.fillText((hasU ? fmtCost((U.today && U.today.costUsd) || 0) : '按 token 占比') + ' · ' + ((U.today && U.today.calls) || now.calls.length) + ' 次', cx, cy + 20 * LBL);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    modeFurniture(x, w, box, now, 'A R C', '上下文弧 · ' + ws.length + ' 源');
  }

  /* ============================================================
     PLAN 进度环 — planning progress ring (caihao373-star/agent-halo):
     outer fill = real cumulative steps, per-agent spokes = their real
     turn counts, each agent a node on the ring.
     ============================================================ */
  function drawPlan(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    const accent = HF_CFG.accent;
    const bg = bgLayer('plan', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#1f7a4a');
      blitGlow(g, '#08241a', box.cx, box.cy, Math.max(w, h) * 0.42, 0.7);
    });
    x.drawImage(bg, 0, 0, w, h);
    if (!now.workers.length) return;
    const cx = box.cx, cy = box.cy;
    const sess = now.st.sessions || [];
    const totalTurn = sess.reduce(function (a, s) { return a + (s.turn || 0); }, 0);
    const totalStep = Math.max(1, sess.reduce(function (a, s) { return a + (s.steps || s.step || 0); }, 0));
    const R = Math.min(box.w, box.h) * 0.26;
    const prog = Math.min(1, totalStep / 120);
    x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 12 * LBL; x.stroke();
    x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog); x.strokeStyle = hexA(accent, 0.85); x.lineWidth = 12 * LBL; x.lineCap = 'round'; x.stroke(); x.lineCap = 'butt';
    const ws = now.workers.slice(0, 8);
    ws.forEach(function (wk, i) {
      const a0 = (i / ws.length) * Math.PI * 2 - Math.PI / 2;
      const nseg = Math.min(6, (wk.turn || wk.calls.length || 0));
      for (let s = 0; s < nseg; s++) {
        const sa = a0 + (s - (nseg - 1) / 2) * 0.05;
        x.beginPath();
        x.moveTo(cx + Math.cos(sa) * (R + 8 * LBL), cy + Math.sin(sa) * (R + 8 * LBL));
        x.lineTo(cx + Math.cos(sa) * (R + 18 * LBL), cy + Math.sin(sa) * (R + 18 * LBL));
        x.strokeStyle = hexA(actCol(wk), wk.load > 0.25 ? 0.9 : 0.4); x.lineWidth = 2.2 * LBL; x.stroke();
      }
      const nx = cx + Math.cos(a0) * R, ny = cy + Math.sin(a0) * R, col = actCol(wk);
      x.beginPath(); x.arc(nx, ny, (5 + 6 * wk.load) * LBL, 0, Math.PI * 2); x.fillStyle = hexA(col, 0.85); x.fill();
      if (wk.load > 0.25) blitGlow(x, col, nx, ny, 16 * LBL, 0.5);
      if (HF_CFG.labels) { x.font = fsz(7.5, 600); x.fillStyle = hexA(col, 0.82); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ellip(wk.name, 9), cx + Math.cos(a0) * (R + 34 * LBL), cy + Math.sin(a0) * (R + 34 * LBL)); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; }
    });
    glassSlab(x, cx - 84 * LBL, cy - 26 * LBL, 168 * LBL, 52 * LBL, accent, 1);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = fsz(8, 600); x.fillStyle = hexA(accent, 0.9); x.fillText('规划进度', cx, cy - 13 * LBL);
    x.font = fsd(16, 800); x.fillStyle = '#fff'; x.fillText('步 ' + totalStep, cx, cy + 5 * LBL);
    x.font = fsz(8, 500); x.fillStyle = 'rgba(200,208,220,.85)'; x.fillText('轮 ' + totalTurn + ' · ' + ws.length + ' 源', cx, cy + 20 * LBL);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    modeFurniture(x, w, box, now, 'P L A N', '进度环 · ' + Math.round(prog * 100) + '%');
  }

  /* ============================================================
     NEBULA 星云 — a real emission nebula per agent: layered gas,
     dust lanes, a bright stellar core and embedded protostars.
     Each cloud is its own system; clouds never link to each other.
     ============================================================ */
  function drawCloud(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    const bg = bgLayer('nebula', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#3a2a86');
      /* deep-field gas: broad, low-contrast, so the clouds sit in space */
      const gas = ['#241a4e', '#0c2b3e', '#3a1430', '#0d2f38', '#1d1738', '#2a1f5c'];
      gas.forEach(function (cl, i) {
        blitGlow(g, cl, w * (0.14 + 0.15 * (i % 4)), box.cy + (i - 2.5) * box.h * 0.16, Math.max(w, h) * 0.42, 0.7);
      });
      /* faint background stars: fixed positions, no per-frame jitter */
      g.fillStyle = 'rgba(226,234,246,.5)';
      for (let i = 0; i < 90; i++) {
        const sx = ((i * 7919) % 1000) / 1000 * w;
        const sy = ((i * 104729) % 1000) / 1000 * h;
        const sr = ((i * 31) % 3) * 0.35 + 0.35;
        g.globalAlpha = 0.25 + ((i * 17) % 5) / 8;
        g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
    });
    x.drawImage(bg, 0, 0, w, h);
    if (!now.workers.length) return;

    const P_SC = sv('scale'), P_PUFF = sv('puff'), P_DUST = sv('dust'), P_SPIN = sv('spin');
    /* Staggered two-row lattice instead of a 3D shell: a shell let big clouds overlap
       and left holes; a lattice guarantees separation, fills the stage evenly and still
       reads in depth (far row smaller + dimmer + higher, near row larger + brighter). */
    const nC = Math.min(now.workers.length, 8);
    const colsN = Math.max(1, Math.ceil(nC / 2));
    const ux0 = 116, ux1 = Math.max(ux0 + 240, w - 386), uy0 = box.y + 76, uy1 = box.bot - 88;
    const cellW = (ux1 - ux0) / colsN;
    const drift = HF_CFG.quiet ? 0 : Math.sin(M_T * 0.07 * P_SPIN) * 9;
    const cl = [];
    for (let i = 0; i < nC; i++) {
      const wk = now.workers[i];
      const row = i % 2;                        /* 0 = far row, 1 = near row */
      const col = Math.floor(i / 2);
      const z = row ? 0.42 : -0.42;
      cl.push({
        wk: wk, i: i, n: nC, focus: !!(now.focus && wk.id === now.focus.id),
        X: ux0 + cellW * (col + 0.5) + (row ? cellW * 0.20 + drift : -cellW * 0.08 - drift),
        Y: (row ? uy1 - (uy1 - uy0) * 0.20 : uy0 + (uy1 - uy0) * 0.20),
        k: 1 / (1 + z * 0.55), z: z, calls: wk.calls, load: wk.load,
        dormant: !!wk.dormant, seed: hashStr(wk.id), color: wk.color || HF_CFG.accent,
        flash: flashOf(wk.id), live: !!(now.focus && now.focus.id === wk.id && now.liveTool)
      });
    }
    cl.sort(function (A, B) { return A.z - B.z; });

    cl.forEach(function (o) {
      const k = o.k, a = fogA(k, 1);
      const R = (54 + 62 * o.load) * k * P_SC * (o.focus ? 1.12 : 1);
      const seed = o.seed;
      const warm = '#6f5bd6', cool = '#2f7fa8', hot = o.col;

      /* --- emission gas: additive lobes, sizes from real load --- */
      x.globalCompositeOperation = 'lighter';
      const lobes = Math.max(6, Math.round(dens(11) * (0.55 + 0.5 * k)));
      for (let i = 0; i < lobes; i++) {
        const ang = i * 2.399963 + seed * 0.013 + (HF_CFG.quiet ? 0 : M_T * 0.012 * P_SPIN);
        const rad = R * (0.20 + 0.52 * ((i * 37 + seed) % 11) / 11);
        const lx = o.X + Math.cos(ang) * rad;
        const ly = o.Y + Math.sin(ang) * rad * 0.62;
        const lr = R * (0.34 + 0.34 * ((i * 53 + seed) % 7) / 7);
        const tone = i % 4 === 0 ? hot : (i % 4 === 1 ? warm : (i % 4 === 2 ? cool : '#8f6ad8'));
        blitGlow(x, tone, lx, ly, lr, a * (0.10 + 0.13 * o.load) * (o.dormant ? 0.4 : 1));
      }
      x.globalCompositeOperation = 'source-over';

      /* --- dust lane: a dark sweep that gives the cloud volume --- */
      if (P_DUST > 0) {
        x.save();
        x.translate(o.X, o.Y);
        x.rotate(((seed % 60) - 30) * Math.PI / 180);
        x.globalAlpha = a * 0.42 * P_DUST;
        x.fillStyle = '#04050c';
        x.beginPath();
        x.ellipse(0, R * 0.06, R * 0.92, R * 0.20, 0, 0, Math.PI * 2);
        x.fill();
        x.globalAlpha = a * 0.22 * P_DUST;
        x.beginPath();
        x.ellipse(-R * 0.18, -R * 0.22, R * 0.55, R * 0.13, 0.4, 0, Math.PI * 2);
        x.fill();
        x.restore();
        x.globalAlpha = 1;
      }

      /* --- ionisation front: bright rim on the lit side --- */
      x.beginPath();
      x.ellipse(o.X, o.Y, R * 0.86, R * 0.56, ((seed % 40) - 20) * Math.PI / 180, -0.9, 1.5);
      x.strokeStyle = hexA(hot, a * (0.14 + 0.22 * o.load)); x.lineWidth = M_HAIR * 1.6 * LBL; x.stroke();

      /* load gauge around the cloud: this agent's real load, as a ring */
      loadArc(x, o.X, o.Y, R * 0.99, o.load, hot, a, M_HAIR * 2.2 * LBL);

      /* --- stellar core with diffraction spikes --- */
      const pulse = o.live && !HF_CFG.quiet ? 1 + 0.06 * Math.sin(M_T * 4.2) : 1;
      blitGlow(x, '#ffffff', o.X, o.Y, R * 0.30 * pulse, a * (0.30 + 0.34 * o.load));
      blitGlow(x, hot, o.X, o.Y, R * 0.52 * pulse, a * (0.22 + 0.28 * o.load));
      starSpike(x, o.X, o.Y, (9 + 12 * o.load) * k * pulse, '#ffffff', a);
      x.beginPath(); x.arc(o.X, o.Y, (2.6 + 2.4 * o.load) * k, 0, Math.PI * 2);
      x.fillStyle = 'rgba(255,255,255,' + a + ')'; x.fill();

      /* --- embedded protostars: one per real call, spiral by age --- */
      const nC = Math.min(o.calls.length, Math.max(1, Math.round(9 * P_PUFF)));
      for (let ci = 0; ci < nC; ci++) {
        const c = o.calls[ci];
        const life = Math.min(1, (c.age || 0) / (160 * P_PUFF));
        const ang = ci * 2.399963 + (c.at || 0) % 7 + (HF_CFG.quiet ? 0 : M_T * 0.05 * P_SPIN);
        const rad = R * (0.22 + 0.66 * life);
        const px2 = o.X + Math.cos(ang) * rad;
        const py2 = o.Y + Math.sin(ang) * rad * 0.6;
        const pr = Math.max(1.4, (4.2 - 1.8 * life) * k);
        blitGlow(x, callCol(o.col, c), px2, py2, pr * 4.2, a * (0.34 - 0.18 * life));
        x.beginPath(); x.arc(px2, py2, pr * 0.5, 0, Math.PI * 2);
        x.fillStyle = hexA(callCol(o.col, c), a * (0.95 - life * 0.45)); x.fill();
        /* bipolar jet on the newest call: this is what "a task arrived" looks like */
        if (ci === 0 && (c.age || 99) < 12 && !HF_CFG.quiet) {
          const jk = Math.max(0, 1 - (c.age || 0) / 12);
          const jl = R * 0.5 * jk;
          x.strokeStyle = hexA(callCol(o.col, c), a * 0.5 * jk); x.lineWidth = M_HAIR * 1.4 * LBL;
          x.beginPath();
          x.moveTo(px2 - Math.cos(ang) * jl, py2 - Math.sin(ang) * jl * 0.6);
          x.lineTo(px2 + Math.cos(ang) * jl, py2 + Math.sin(ang) * jl * 0.6);
          x.stroke();
        }
        if (!c.ok) {
          x.beginPath(); x.arc(px2, py2, pr * 1.9, 0, Math.PI * 2);
          x.strokeStyle = 'rgba(255,125,138,' + (a * 0.6) + ')'; x.lineWidth = M_HAIR * LBL; x.stroke();
        }
        if (ci === 0 && HF_CFG.labels && k > 0.8) {
          const txt = ellip(c.name, 14);
          const dl = durLabel(c);
          const lx2 = px2 + pr + 5 * LBL, ly2 = py2 - 9 * LBL;
          x.textBaseline = 'top'; x.textAlign = 'left';
          x.font = fsz(8.5);
          labelScrim(x, lx2, ly2 + 9 * LBL, Math.max(x.measureText(txt).width, dl ? x.measureText(dl).width * 0.9 : 0), 21 * LBL, a);
          x.fillStyle = hexA(callCol(o.col, c), a * 0.96);
          x.fillText(txt, lx2, ly2);
          if (dl) { x.font = fsz(7.5, 500); x.fillStyle = 'rgba(196,204,216,' + (a * 0.85) + ')'; x.fillText(dl, lx2, ly2 + 11 * LBL); }
        }
      }

      /* --- a real new call: the whole cloud lights up once --- */
      if (o.flash > 0) {
        x.globalCompositeOperation = 'lighter';
        blitGlow(x, '#ffffff', o.X, o.Y, R * (0.7 + 0.8 * (1 - o.flash)), o.flash * 0.30 * a);
        x.globalCompositeOperation = 'source-over';
      }

      if (HF_CFG.labels) {
        x.textBaseline = 'alphabetic'; x.textAlign = 'center';
        x.font = fsd(11, 700);
        x.fillStyle = o.load > 0.25 ? 'rgba(244,247,252,' + a + ')' : 'rgba(214,221,232,' + (a * 0.62) + ')';
        x.fillText(ellip(o.wk.name, 14), o.X, o.Y - R * 0.62 - 10 * LBL);
        x.font = fsz(8, 500);
        x.fillStyle = 'rgba(168,176,190,' + (a * 0.78) + ')';
        x.fillText(agentInfo(o.wk), o.X, o.Y - R * 0.62 + 1 * LBL);
        x.textAlign = 'left';
      }
    });

    x.textAlign = 'right'; x.font = fsz(9, 500); x.fillStyle = '#98a1af';
    x.fillText('星云 ' + now.workers.length + ' · 调用 ' + now.calls.length + ' · 事件 ' + now.events, w - 30, box.bot - 14);
    x.textAlign = 'left';
    readoutNebula(x, w, h, box, now);
    modeFurniture(x, w, box, now, 'N E B U L A', '星云 · ' + now.workers.length + ' 云');
  }

  /* ============================================================
     ORBIT 星轨 — every agent is its own star system in depth.
     Moons are that agent's calls. Systems never link.
     ============================================================ */
  function drawOrbital(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    const P_RAD = sv('radius'), P_TILT = sv('tilt'), P_TAIL = sv('tail'), P_MOON = sv('moons'), P_SPD = sv('speed');
    const cx = box.cx, cy = box.y + box.h * 0.50;
    const sc = Math.min(w * 0.34, box.h * 0.70) * P_RAD;
    const bg = bgLayer('orbit', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#2f55b8');
      const vg = g.createRadialGradient(cx, cy, sc * 0.05, cx, cy, sc * 2.4);
      vg.addColorStop(0, hexA(HF_CFG.accent, gA(0.07)));
      vg.addColorStop(0.45, 'rgba(8,10,16,.42)');
      vg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = vg; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(226,234,246,.45)';
      for (let i = 0; i < 70; i++) {
        const sx = ((i * 6151) % 1000) / 1000 * w, sy = ((i * 15485) % 1000) / 1000 * h;
        g.globalAlpha = 0.18 + ((i * 13) % 5) / 9;
        g.beginPath(); g.arc(sx, sy, ((i * 29) % 3) * 0.3 + 0.3, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
    });
    x.drawImage(bg, 0, 0, w, h);
    if (!now.workers.length) return;

    const cl = clusterLayout(now, box, { sc: sc, spin: 0.03 * P_SPD, max: 8, flat: 0.80, depth: 1.2, sx: 1.42, sy: 1.22 });
    const TILT = 0.42 * P_TILT;

    cl.forEach(function (o) {
      const k = o.k, a = fogA(k, 1);
      const sysR = (o.focus ? 74 : 52) * k * P_RAD * (0.82 + 0.36 * o.load);
      const rings = o.calls.length ? Math.min(3, Math.max(1, Math.round(o.calls.length / 2))) : 1;
      for (let r = 1; r <= rings; r++) {
        const rr = sysR * (0.44 + r * 0.30);
        x.beginPath(); x.ellipse(o.X, o.Y, rr, rr * TILT, 0, 0, Math.PI * 2);
        x.strokeStyle = hexA(o.col, a * (o.focus ? 0.26 : 0.15)); x.lineWidth = M_HAIR * LBL; x.stroke();
      }
      /* load gauge: this system's real load, drawn as a ring around the star */
      loadArc(x, o.X, o.Y, sysR * 1.08, o.load, o.col, a, M_HAIR * 2.0 * LBL);
      blitGlow(x, o.col, o.X, o.Y, sysR * (0.72 + 0.5 * o.load), a * (0.28 + 0.3 * o.load));
      starSpike(x, o.X, o.Y, sysR * 0.34 * (0.6 + o.load), o.col, a * 0.7);
      x.beginPath(); x.arc(o.X, o.Y, (3.6 + 4.8 * o.load) * k, 0, Math.PI * 2);
      x.fillStyle = 'rgba(255,255,255,' + (a * 0.95) + ')'; x.fill();
      if (o.live && !HF_CFG.quiet) {
        const sp2 = (M_T * 1.6) % 6.283;
        x.beginPath(); x.ellipse(o.X, o.Y, sysR * 0.34, sysR * 0.34 * TILT, 0, sp2, sp2 + 1.1);
        x.strokeStyle = hexA(HF_CFG.accent, a * 0.9); x.lineWidth = M_HAIR * 2.4 * LBL; x.stroke();
      }

      const nM = Math.min(o.calls.length, Math.max(1, Math.round(6 * P_MOON)));
      for (let ci = 0; ci < nM; ci++) {
        const c = o.calls[ci];
        const ringI = 1 + (ci % rings);
        const mr = sysR * (0.44 + ringI * 0.30);
        const dir = ci % 2 ? -1 : 1;
        const spd = HF_CFG.quiet ? 0 : (0.22 + (ci % 3) * 0.06) * P_SPD * dir;
        const ang = ((c.at || 0) % 628) / 100 + M_T * spd + ci * 1.7;
        const mx = o.X + Math.cos(ang) * mr;
        const my = o.Y + Math.sin(ang) * mr * TILT;
        const mz = Math.sin(ang);
        const kk = k * (0.82 + 0.28 * (mz * 0.5 + 0.5));
        const pr = (1.9 + (c.idx === 0 ? 1.2 : 0) + Math.min(2.4, (c.ms || 0) / 900)) * kk;
        if (P_TAIL > 0 && !HF_CFG.quiet) {
          for (let q = 1; q <= Math.max(1, Math.round(5 * P_TAIL)); q++) {
            const aa = ang - q * 0.07 * dir;
            x.beginPath();
            x.arc(o.X + Math.cos(aa) * mr, o.Y + Math.sin(aa) * mr * TILT, Math.max(0.35, pr * (0.55 - q * 0.07)), 0, Math.PI * 2);
            x.fillStyle = hexA(callCol(o.col, c), fogA(kk, 0.32 * (1 - q / 7))); x.fill();
          }
        }
        if (mz > 0) blitGlow(x, callCol(o.col, c), mx, my, pr * 4.4, fogA(kk, 0.26));
        x.beginPath(); x.arc(mx, my, pr, 0, Math.PI * 2);
        x.fillStyle = hexA(callCol(o.col, c), fogA(kk, c.ok ? 0.95 : 0.55)); x.fill();
        if (!c.ok) {
          x.beginPath(); x.arc(mx, my, pr * 2.1, 0, Math.PI * 2);
          x.strokeStyle = 'rgba(255,125,138,' + fogA(kk, 0.55) + ')'; x.lineWidth = M_HAIR * LBL; x.stroke();
        }
        if (ci === 0 && HF_CFG.labels && k > 0.8) {
          x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = fsz(8);
          x.fillStyle = hexA(callCol(o.col, c), fogA(kk, 0.9));
          x.fillText(ellip(c.name, 12) + (durLabel(c) ? ' · ' + durLabel(c) : ''), mx + pr + 4 * LBL, my);
        }
      }

      if (o.flash > 0) {
        x.beginPath(); x.arc(o.X, o.Y, sysR * (0.5 + 1.3 * (1 - o.flash)), 0, Math.PI * 2);
        x.strokeStyle = hexA('#ffffff', o.flash * 0.45 * a); x.lineWidth = M_HAIR * 1.6 * LBL; x.stroke();
      }
      if (HF_CFG.labels && k > 0.78) {
        /* alternate above / below so neighbouring systems never collide */
        const below = o.i % 2 === 1;
        x.textBaseline = below ? 'top' : 'alphabetic'; x.textAlign = 'center';
        x.font = fsd(o.focus ? 11.5 : 10, 700);
        x.fillStyle = o.load > 0.25 ? 'rgba(244,247,252,' + a + ')' : 'rgba(206,214,226,' + (a * 0.6) + ')';
        x.fillText(ellip(o.wk.name, 16), o.X, below ? o.Y + sysR * (0.42 + 0.2 * TILT) + 10 * LBL : o.Y - sysR * (0.52 + 0.24 * TILT) - 8 * LBL);
        x.textAlign = 'left';
      }
    });

    x.textAlign = 'right'; x.font = fsz(9, 500); x.fillStyle = '#98a1af';
    x.fillText('星系 ' + now.workers.length + ' · 卫星 ' + now.calls.length + ' · 速率 ' + (now.rate || 0), w - 30, box.bot - 14);
    x.textAlign = 'left';
    readoutOrbit(x, w, h, box, now);
    modeFurniture(x, w, box, now, 'O R B I T', '星轨 · ' + now.phase);
  }

  /* ============================================================
     SYNAPSE 神经 — one neuron per agent, drawn in 3D. Dendrites and
     the axon belong to that neuron alone; spikes are fired by real
     tool calls, never by a decorative timer.
     ============================================================ */
  function drawGrid(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    const P_DEND = sv('dend'), P_SPD = sv('speed'), P_MYE = sv('myelin'), P_SPK = sv('spark');
    const sc = Math.min(box.w * 0.30, box.h * 0.44);
    const bg = bgLayer('synapse', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#2f6cff');
      blitGlow(g, '#131f3d', box.cx, box.cy, Math.max(w, h) * 0.44, 0.75);
      blitGlow(g, HF_CFG.accent, box.cx, box.cy, Math.max(w, h) * 0.24, 0.05);
    });
    x.drawImage(bg, 0, 0, w, h);
    if (!now.workers.length) return;

    const cl = clusterLayout(now, box, { sc: sc, spin: 0.026, max: 8, flat: 0.78, depth: 1.1, sx: 1.52, sy: 1.24 });
    const spinA = HF_CFG.quiet ? 0 : M_T * 0.05;
    const cA = Math.cos(spinA), sA = Math.sin(spinA);

    cl.forEach(function (o) {
      const k = o.k, a = fogA(k, 1);
      const somaR = (9 + 9 * o.load) * k;
      const territory = somaR * (4.6 + 1.5 * P_DEND);

      /* membrane: this neuron's own territory, so "one cell per agent" is unmistakable */
      const mg = x.createRadialGradient(o.X, o.Y, territory * 0.22, o.X, o.Y, territory);
      mg.addColorStop(0, hexA(o.col, a * 0.03));
      mg.addColorStop(0.74, hexA(o.col, a * (0.03 + 0.04 * o.load)));
      mg.addColorStop(1, hexA(o.col, 0));
      x.fillStyle = mg;
      x.beginPath(); x.arc(o.X, o.Y, territory, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(o.X, o.Y, territory, 0, Math.PI * 2);
      x.strokeStyle = hexA(o.col, a * 0.085); x.lineWidth = M_HAIR * LBL; x.stroke();

      /* dendritic arbor: tapered, two-level, depth-graded, kept inside this cell */
      /* crowding guard: more agents on screen -> fewer dendrites each, so one
         neuron's arbour never tangles into the next one */
      const lod = cl.length > 8 ? 0.55 : 1;
      const crowd = Math.max(0.4, 1.18 - cl.length * 0.08) * lod;
      const arms = Math.max(4, Math.round(dens(9 * P_DEND) * (0.6 + 0.5 * k) * crowd));
      for (let d = 0; d < arms; d++) {
        const ang = (d / arms) * Math.PI * 2 + o.i * 0.7;
        const lift = (((d * 53 + o.seed) % 7) / 7 - 0.5) * 0.9;
        const len = territory * (0.50 + 0.24 * ((d * 37 + o.seed) % 11) / 11);
        const p1 = rot3(Math.cos(ang) * len / sc, Math.sin(ang) * len / sc * 0.78, lift, cA, sA, 0, 0);
        const EX = o.X + p1.x * sc, EY = o.Y + p1.y * sc;
        const ek = k * (0.76 + 0.30 * (1 - Math.abs(lift)));
        let px0 = o.X, py0 = o.Y;
        for (let s = 1; s <= 3; s++) {
          const tx = o.X + (EX - o.X) * (s / 3), ty = o.Y + (EY - o.Y) * (s / 3);
          hline(x, px0, py0, tx, ty,
            hexA(o.col, fogA(ek, (0.56 - 0.12 * s) * (0.5 + 0.8 * o.load))),
            Math.max(M_HAIR * 1.2 * LBL, (4.4 - 0.95 * s) * ek * LBL));
          px0 = tx; py0 = ty;
        }
        const nTwig = cl.length > 8 ? 1 : 3;
        for (let b2 = 0; b2 < nTwig; b2++) {
          const ba = ang + (b2 === 0 ? 0 : b2 === 1 ? 0.66 : -0.66);
          const bl = territory * (0.16 + 0.07 * b2);
          const bx = EX + Math.cos(ba) * bl, by = EY + Math.sin(ba) * bl * 0.72;
          hline(x, EX, EY, bx, by, hexA(o.col, fogA(ek, 0.30 * (0.5 + 0.7 * o.load))), M_HAIR * 1.2 * LBL);
          /* synaptic bouton at the dendrite tip */
          x.beginPath(); x.arc(bx, by, Math.max(0.8, 1.8 * ek), 0, Math.PI * 2);
          x.fillStyle = hexA(o.col, fogA(ek, 0.58 + 0.34 * o.load)); x.fill();
          if (o.live && !HF_CFG.quiet && cl.length <= 8) blitGlow(x, '#cfe0ff', bx, by, 6 * ek, fogA(ek, 0.22));
        }
      }

      /* 逐轮 / 会话 缔结: a ring of synaptic turn-nodes around THIS neuron's own soma.
         Count = the real turn number (DSH session neurons carry turn/steps); the newest
         turn is the live bouton. An idle neuron (turn 0) draws nothing — never faked. */
      const turnN = Math.max(0, Math.min(12, o.wk.turn || 0));
      if (turnN > 0) {
        const rr = somaR * 2.35;
        x.beginPath(); x.ellipse(o.X, o.Y, rr, rr * 0.82, 0, 0, Math.PI * 2);
        x.strokeStyle = hexA(o.col, a * 0.20); x.lineWidth = M_HAIR * 1.2 * LBL; x.stroke();
        for (let tn = 0; tn < turnN; tn++) {
          const ta = (tn / turnN) * Math.PI * 2 - Math.PI / 2 + spinA;
          const tx2 = o.X + Math.cos(ta) * rr, ty2 = o.Y + Math.sin(ta) * rr * 0.82;
          const cur = (tn === turnN - 1);
          hline(x, o.X, o.Y, tx2, ty2, hexA(cur ? '#dcecff' : o.col, a * (cur ? 0.62 : 0.22)), (cur ? M_HAIR * 1.8 : M_HAIR) * LBL);
          x.beginPath(); x.arc(tx2, ty2, (cur ? 3.7 : 2.2) * k, 0, Math.PI * 2);
          x.fillStyle = hexA(cur ? '#f2f7ff' : o.col, a * (cur ? 1 : 0.62)); x.fill();
          if (cur) blitGlow(x, '#bcd8ff', tx2, ty2, 16 * k, a * (o.live && !HF_CFG.quiet ? 0.66 : 0.32));
        }
        if (HF_CFG.labels) {
          x.font = fsz(8, 700); x.textAlign = 'center'; x.textBaseline = 'top';
          x.fillStyle = hexA('#cfe0ff', a * 0.85);
          x.fillText('轮 ' + turnN + (o.wk.steps ? ' · 步 ' + o.wk.steps : ''), o.X, o.Y + rr + 4 * LBL);
          x.textAlign = 'left'; x.textBaseline = 'alphabetic';
        }
      }

      /* Axon chains = information links of this agent's own tasks.
         One chain per recent task line (up to 3); different sessions are different
         neurons, so a busier agent visibly fans out more chains. */
      const chainCap = cl.length > 8 ? 2 : 4;
      const nChain = Math.max(1, Math.min(chainCap, o.calls.length ? Math.round(Math.min(chainCap, o.calls.length * Math.max(0.3, P_SPK))) : 1));
      const chains = [];
      for (let ci = 0; ci < nChain; ci++) {
        const c = o.calls[ci] || null;
        const ang = 0.30 + o.i * 0.09 + (ci - (nChain - 1) / 2) * 0.40;
        const len = territory * (0.86 + 0.30 * P_MYE) * (1 - ci * 0.10);
        chains.push({ c: c, x: o.X + Math.cos(ang) * len, y: o.Y + Math.sin(ang) * len * 0.52 });
      }
      chains.forEach(function (ch, ci) {
        const fade = 1 - ci * 0.24;
        const segs = P_MYE > 0 ? Math.max(2, Math.round(dens(5 * P_MYE))) : 0;
        for (let s = 0; s <= segs; s++) {
          const t0 = s / segs, t1 = Math.min(1, (s + 0.72) / segs);
          const wdt = (2.6 - 1.5 * t0) * k * LBL * fade;
          hline(x, o.X + (ch.x - o.X) * t0, o.Y + (ch.y - o.Y) * t0,
                o.X + (ch.x - o.X) * t1, o.Y + (ch.y - o.Y) * t1,
                hexA(s % 2 ? '#d6e6ff' : o.col, a * (0.26 - 0.08 * t0) * fade), Math.max(M_HAIR * LBL, wdt));
        }
        /* terminal bouton = that real call */
        const c = ch.c;
        const bcol = c ? callCol(o.col, c) : o.col;
        const br = c ? (2.2 + Math.min(2.6, (c.ms || 0) / 900) + (c.idx === 0 ? 1.0 : 0)) * k : 2.0 * k;
        blitGlow(x, bcol, ch.x, ch.y, br * 4.0, a * (c ? (0.30 + 0.22 * (c.idx === 0 ? 1 : 0.3)) : 0.12) * fade);
        x.beginPath(); x.arc(ch.x, ch.y, br, 0, Math.PI * 2);
        x.fillStyle = hexA(bcol, a * (c ? (c.ok === false ? 0.5 : 0.95) : 0.38)); x.fill();
        if (c && c.ok === false) {
          x.beginPath(); x.arc(ch.x, ch.y, br * 2.0, 0, Math.PI * 2);
          x.strokeStyle = 'rgba(255,125,138,' + (a * 0.55) + ')'; x.lineWidth = M_HAIR * LBL; x.stroke();
        }
        if (c && HF_CFG.labels && (k > 0.86 || o.focus)) {
          x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = fsz(8);
          x.fillStyle = hexA(bcol, a * 0.92);
          x.fillText(ellip(c.name, 14) + (durLabel(c) ? ' · ' + durLabel(c) : ''), ch.x + br + 5 * LBL, ch.y);
        }
      });

      /* spikes run along the chain that owns the live / newest call */
      const liveChain = chains[0];
      if (liveChain) {
        const spikes = [];
        if (o.live && !HF_CFG.quiet) {
          const rate = Math.max(0.4, Math.min(3, (now.rate || 0) / 6));
          const nSp = Math.max(1, Math.round(2 * P_SPK));
          for (let q = 0; q < nSp; q++) spikes.push((M_T * rate * P_SPD + q / nSp) % 1);
        }
        o.calls.filter(function (c) { return (c.age || 99) < 4.5; })
          .slice(0, Math.max(1, Math.round(2 * P_SPK)))
          .forEach(function (c) { spikes.push(Math.min(1, (c.age || 0) / 4.5)); });
        const ux = liveChain.x - o.X, uy = liveChain.y - o.Y, L = Math.hypot(ux, uy) || 1;
        spikes.forEach(function (tt) {
          if (!(tt >= 0 && tt <= 1)) return;
          const px2 = o.X + ux * tt, py2 = o.Y + uy * tt;
          for (let s2 = 1; s2 <= 5; s2++) {
            const t2 = tt - s2 * 0.045;
            if (t2 < 0) continue;
            const sx = o.X + ux * t2, sy = o.Y + uy * t2;
            hline(x, sx - ux / L * 3.6, sy - uy / L * 3.6, sx + ux / L * 3.6, sy + uy / L * 3.6,
              hexA('#8fb6ff', a * (0.36 * (1 - s2 / 6))), 2.6 * k * LBL);
          }
          blitGlow(x, '#dff0ff', px2, py2, 18 * k, a * 0.72);
          x.beginPath(); x.arc(px2, py2, 2.8 * k, 0, Math.PI * 2);
          x.fillStyle = 'rgba(255,255,255,' + a + ')'; x.fill();
        });
      }

      /* soma: shaded sphere with a nucleus, not a flat dot */
      blitGlow(x, o.col, o.X, o.Y, somaR * (2.2 + 1.1 * o.load), a * (0.10 + 0.15 * o.load));
      const gr = x.createRadialGradient(o.X - somaR * 0.34, o.Y - somaR * 0.38, somaR * 0.08, o.X, o.Y, somaR);
      gr.addColorStop(0, 'rgba(255,255,255,' + (a * 0.66) + ')');
      gr.addColorStop(0.40, hexA(o.col, a * (0.58 + 0.38 * o.load)));
      gr.addColorStop(1, hexA(o.col, a * 0.13));
      x.beginPath(); x.arc(o.X, o.Y, somaR, 0, Math.PI * 2); x.fillStyle = gr; x.fill();
      x.beginPath(); x.arc(o.X + somaR * 0.16, o.Y + somaR * 0.14, somaR * 0.34, 0, Math.PI * 2);
      x.fillStyle = hexA('#05070f', a * 0.35); x.fill();
      if (o.flash > 0) {
        x.beginPath(); x.arc(o.X, o.Y, somaR * (1.4 + 2.8 * (1 - o.flash)), 0, Math.PI * 2);
        x.strokeStyle = 'rgba(255,255,255,' + (o.flash * 0.5 * a) + ')'; x.lineWidth = M_HAIR * 1.8 * LBL; x.stroke();
      }
      if (HF_CFG.labels) {
        x.textBaseline = 'alphabetic'; x.textAlign = 'left';
        x.font = fsd(11, 700);
        x.fillStyle = o.load > 0.25 ? 'rgba(244,247,252,' + a + ')' : 'rgba(206,214,226,' + (a * 0.6) + ')';
        x.fillText(ellip(o.wk.name, 16), o.X + somaR + 7 * LBL, o.Y - 2 * LBL);
        x.font = fsz(8, 500); x.fillStyle = 'rgba(176,184,198,' + (a * 0.8) + ')';
        x.fillText(agentInfo(o.wk), o.X + somaR + 7 * LBL, o.Y + 11 * LBL);
      }
    });

    x.textAlign = 'right'; x.font = fsz(9, 500); x.fillStyle = '#98a1af';
    x.fillText('神经元 ' + now.workers.length + ' · 调用 ' + now.calls.length + ' · 速率 ' + (now.rate || 0), w - 30, box.bot - 14);
    x.textAlign = 'left';
    readoutSynapse(x, w, h, box, now, cl);
    modeFurniture(x, w, box, now, 'S Y N A P S E', '神经 · ' + now.phase);
  }

  /* ============================================================
     CASCADE 瀑布 — one channel per agent, laid out in depth.
     Droplets are real calls; the ripple fires on the real landing.
     ============================================================ */
  function drawDashboard(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    const P_CH = Math.max(2, Math.round(sv('channels'))), P_DROP = sv('drop'), P_RIP = sv('ripple'), P_W = sv('width');
    /* ONE vanishing point + baseline shared by the floor grid AND the lanes, so their
       angles match exactly. The old code gave lanes an independent horizontal far-line,
       which is why the agent tracks never lined up with the background perspective. */
    const VPX = box.cx, VPY = box.y + 150;         // vanishing point on the horizon
    const NEARY = box.bot - 40;                     // near baseline (bottom of the floor)
    const FAR = 0.74;                               // how far lanes recede toward the VP
    const lanePt = function (fx, fhw, t) {          // t: 0 near .. 1 at the horizon
      return { y: NEARY + (VPY - NEARY) * t, cx: fx + (VPX - fx) * t, hw: fhw * (1 - 0.94 * t) };
    };
    const bg = bgLayer('cascade', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#1f7fa8');
      blitGlow(g, '#0e2438', w * 0.5, box.top, w * 0.62, 0.75);
      /* radial floor lines, every one through the SAME VP */
      for (let i = -11; i <= 11; i++) {
        hline(g, VPX, VPY, VPX + i * (w * 0.105), NEARY + 26, 'rgba(140,206,240,0.15)', M_HAIR * LBL);
      }
      /* perspective-spaced depth lines between the outer rails */
      for (let r = 1; r <= 7; r++) {
        const t = r / 7, y = NEARY + (VPY - NEARY) * t, spread = 1 - t;
        hline(g, VPX - w * 1.15 * spread, y, VPX + w * 1.15 * spread, y, 'rgba(140,206,240,' + (0.05 + 0.07 * (1 - t)) + ')', M_HAIR * LBL);
      }
      /* horizon glow sits exactly on the vanishing line */
      const hg = g.createLinearGradient(0, VPY - 30, 0, VPY + 34);
      hg.addColorStop(0, 'rgba(120,190,225,0)');
      hg.addColorStop(0.55, hexA(HF_CFG.accent, 0.12));
      hg.addColorStop(1, 'rgba(120,190,225,0)');
      g.fillStyle = hg; g.fillRect(0, VPY - 30, w, 64);
      const surf = g.createLinearGradient(0, NEARY - 30, 0, NEARY + 22);
      surf.addColorStop(0, 'rgba(140,206,240,0)');
      surf.addColorStop(0.72, hexA(HF_CFG.accent, 0.07));
      surf.addColorStop(1, 'rgba(140,206,240,0)');
      g.fillStyle = surf; g.fillRect(0, NEARY - 30, w, 52);
    });
    x.drawImage(bg, 0, 0, w, h);
    /* 音阶 · 由远及近: a perspective scale-staircase walking down the centre axis toward the
       viewer. Walk speed = the real event rate; rungs light up for the most recent real calls
       (colour = call category, red = failed). Nothing moves on a decorative timer. */
    const RUNGS = 15;
    const beatSpd = Math.max(0.2, Math.min(2.6, (now.rate || 0) / 8));
    const scroll = HF_CFG.quiet ? 0 : (M_T * 0.12 * beatSpd) % 1;
    let prevY = 0, prevHw = 0, prevRc = null;
    for (let ri = RUNGS - 1; ri >= 0; ri--) {          // far -> near, so near treads sit on top
      let t = (ri + (1 - scroll)) / RUNGS;
      t = Math.max(0, Math.min(1, t));
      const yR = NEARY + (VPY - NEARY) * t;
      const spread = 1 - t;
      const hwR = 30 + w * 0.19 * spread;
      const call = now.calls[ri];
      const lit = !!call && (call.age || 99) < 10;
      const rc = lit ? callCol(HF_CFG.accent, call) : HF_CFG.accent;
      const ra = Math.min(0.8, (0.12 + 0.30 * spread) * (lit ? 1.5 : 0.8));
      if (prevY) {                                       // riser between this and the nearer rung = a step
        x.beginPath(); x.moveTo(VPX - prevHw, prevY); x.lineTo(VPX + prevHw, prevY);
        x.lineTo(VPX + hwR, yR); x.lineTo(VPX - hwR, yR); x.closePath();
        x.fillStyle = hexA(prevRc, ra * 0.14); x.fill();
      }
      hline(x, VPX - hwR, yR, VPX + hwR, yR, hexA(rc, ra), (M_HAIR * 1.2 + 3.4 * spread) * LBL);
      if (lit) blitGlow(x, rc, VPX, yR, hwR * 0.7, 0.16 * spread + 0.05);
      prevY = yR; prevHw = hwR; prevRc = rc;
    }
    const ws = now.workers.slice(0, P_CH);
    if (!ws.length) return;
    const cols = ws.length;
    const aspect = w / Math.max(1, h);
    const laneBase = 250 + Math.max(0, aspect - 1.78) * 240;
    const railW = Math.min(330, w * 0.21);
    const fieldL = 360 * LBL, fieldR = w - railW - 96;
    const fieldW = Math.max(160, fieldR - fieldL);
    /* cap to ~0.80 of the width and centre it: fills ultrawide without stretching the
       lanes to both edges, and keeps clear margins from the rail and the gauge */
    const spanW = Math.min(fieldW, cols * laneBase * P_W, w * 0.80);
    const left = fieldL + (fieldW - spanW) / 2;
    const colW = spanW / cols;

    ws.forEach(function (wk, i) {
      const fhw = colW * 0.36;
      const fx = left + colW * (i + 0.5);
      const near = { y: NEARY, cx: fx, hw: fhw };
      const far = lanePt(fx, fhw, FAR);
      const load = wk.load, col = actCol(wk), flash = flashOf(wk.id);
      const depth = Math.max(0.4, 1 - Math.abs(fx - VPX) / (w * 0.62));
      const dsc = 0.6 + 0.5 * depth;
      const a = Math.min(1, fogA(0.66 + 0.44 * depth, 1) * (1 + (1 - depth) * 0.6));

      /* lane body: trapezoid from the near baseline up to the far mouth, on the shared VP */
      const lg = x.createLinearGradient(0, far.y, 0, near.y);
      lg.addColorStop(0, hexA(col, a * 0.05));
      lg.addColorStop(1, hexA(col, a * (0.16 + 0.22 * load)));
      x.beginPath();
      x.moveTo(far.cx - far.hw, far.y); x.lineTo(far.cx + far.hw, far.y);
      x.lineTo(near.cx + near.hw, near.y); x.lineTo(near.cx - near.hw, near.y);
      x.closePath(); x.fillStyle = lg; x.fill();
      /* rails: soft body then crisp edge — both aim at the same VP as the floor */
      x.strokeStyle = hexA(col, a * 0.12); x.lineWidth = 3.2 * LBL;
      x.beginPath(); x.moveTo(far.cx - far.hw, far.y); x.lineTo(near.cx - near.hw, near.y); x.stroke();
      x.beginPath(); x.moveTo(far.cx + far.hw, far.y); x.lineTo(near.cx + near.hw, near.y); x.stroke();
      x.strokeStyle = hexA(col, a * (0.34 + 0.40 * load)); x.lineWidth = M_HAIR * 1.4 * LBL;
      x.beginPath(); x.moveTo(far.cx - far.hw, far.y); x.lineTo(near.cx - near.hw, near.y); x.stroke();
      x.beginPath(); x.moveTo(far.cx + far.hw, far.y); x.lineTo(near.cx + near.hw, near.y); x.stroke();
      if (load > 0.25) hline(x, far.cx, far.y, near.cx, near.y, hexA(col, a * 0.18), M_HAIR * LBL);
      /* far mouth ellipse, foreshortened */
      x.beginPath(); x.ellipse(far.cx, far.y, far.hw, far.hw * 0.26, 0, 0, Math.PI * 2);
      x.strokeStyle = hexA(col, a * (0.30 + 0.30 * load)); x.lineWidth = M_HAIR * 1.3 * LBL; x.stroke();
      blitGlow(x, col, far.cx, far.y, far.hw * 1.9, a * (0.12 + 0.20 * load));

      /* 3D signpost standing at the far mouth, scaled by depth, leaning to the VP */
      /* name plate at the near (front) of the lane, a full colW from its neighbours,
         so labels can never collide (the converged far mouth always did) */
      const plateW = Math.max(64, colW * 0.9), plateH = 26 * LBL;
      const py0 = near.y - 12 * LBL - plateH;
      const tilt = -((fx - VPX) / (w * 0.5)) * 0.2;
      hline(x, fx, py0 + plateH, fx, near.y - 2 * LBL, hexA(col, a * 0.4), M_HAIR * 1.2 * LBL);
      x.save();
      x.translate(fx, py0 + plateH * 0.5);
      x.transform(1, 0, tilt, 1, 0, 0);
      const pg = x.createLinearGradient(0, -plateH * 0.5, 0, plateH * 0.5);
      pg.addColorStop(0, hexA(col, a * 0.26));
      pg.addColorStop(1, 'rgba(6,9,15,' + (a * 0.86) + ')');
      x.fillStyle = pg; rrect(x, -plateW * 0.5, -plateH * 0.5, plateW, plateH, 4 * LBL); x.fill();
      x.strokeStyle = hexA(col, a * (load > 0.25 ? 0.82 : 0.36)); x.lineWidth = M_HAIR * 1.4 * LBL;
      rrect(x, -plateW * 0.5, -plateH * 0.5, plateW, plateH, 4 * LBL); x.stroke();
      x.fillStyle = hexA(col, a * (load > 0.25 ? 0.95 : 0.5)); x.fillRect(-plateW * 0.5, -plateH * 0.5 + 2 * LBL, 2.2 * LBL, plateH - 4 * LBL);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = fsd(cols > 7 ? 9 : 10.5, 700); x.fillStyle = hexA(load > 0.25 ? '#ffffff' : col, a * (load > 0.25 ? 0.98 : 0.62));
      x.fillText(ellip(wk.name, cols > 7 ? 10 : 13), 0, cols > 7 ? 0 : -plateH * 0.14);
      if (cols <= 7) {
        x.font = fsz(7.5, 500); x.fillStyle = hexA(col, a * 0.66);
        x.fillText(agentInfo(wk), 0, plateH * 0.28);
      }
      x.restore();
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';

      /* drops slide DOWN the lane along the SAME projection, growing as they near */
      const nD = Math.min(wk.calls.length, Math.max(1, Math.round(6 * P_DROP)));
      for (let ci = 0; ci < nD; ci++) {
        const c = wk.calls[ci];
        const ph = callPhase(c, 26);
        const e = ph * ph;                          // ease-in: slow far, fast near (acceleration)
        const pt = lanePt(fx, fhw, FAR * (1 - e));
        const scl = 0.30 + 1.22 * e;
        const dx = pt.cx + Math.sin(((c.at || 0) % 628) / 100) * pt.hw * 0.42;
        const r = (2.4 + (c.idx === 0 ? 1.6 : 0) + Math.min(2.2, (c.ms || 0) / 1100)) * scl;
        const cc = callCol(col, c);
        const fa = a * (0.42 + 0.58 * e);           // far drops fade into the depth fog
        x.fillStyle = hexA(cc, fa * 0.10); x.fillRect(dx - r * 0.28, pt.y - r * 7, r * 0.56, r * 7);
        x.fillStyle = hexA(cc, fa * 0.24); x.fillRect(dx - r * 0.20, pt.y - r * 3.4, r * 0.40, r * 3.4);
        blitGlow(x, cc, dx, pt.y, r * 3.6, fa * (0.42 + 0.26 * (c.idx === 0 ? 1 : 0)));
        x.beginPath();
        x.moveTo(dx, pt.y - r * 2.1);
        x.quadraticCurveTo(dx + r, pt.y - r * 0.2, dx, pt.y + r * 0.9);
        x.quadraticCurveTo(dx - r, pt.y - r * 0.2, dx, pt.y - r * 2.1);
        x.fillStyle = hexA(cc, fa * (c.ok ? 0.95 : 0.55)); x.fill();
        if (!c.ok) {
          x.beginPath(); x.arc(dx, pt.y, r * 1.9, 0, Math.PI * 2);
          x.strokeStyle = 'rgba(255,125,138,' + (a * 0.5) + ')'; x.lineWidth = M_HAIR * LBL; x.stroke();
        }
        if (ci === 0 && HF_CFG.labels && ph < 0.6) {
          x.textAlign = 'left'; x.textBaseline = 'top'; x.font = fsz(8.5);
          const _cn = ellip(c.name, 12);
          labelScrim(x, dx + r + 4 * LBL, pt.y - 10 * LBL + 9 * LBL, x.measureText(_cn).width, 24 * LBL, Math.min(1, a + 0.1));
          x.fillStyle = hexA(cc, Math.min(1, a + 0.12));
          x.fillText(_cn, dx + r + 4 * LBL, pt.y - 10 * LBL);
          const dl = durLabel(c);
          if (dl) { x.font = fsz(7.5, 500); x.fillStyle = 'rgba(190,198,210,' + (a * 0.7) + ')'; x.fillText(dl, dx + r + 4 * LBL, pt.y); }
        }
      }

      /* landing pool sits exactly on the near baseline, aligned with the floor */
      const refl = x.createLinearGradient(0, near.y, 0, near.y + 34 * dsc);
      refl.addColorStop(0, hexA(col, a * (0.18 + 0.16 * load)));
      refl.addColorStop(1, hexA(col, 0));
      x.fillStyle = refl; x.fillRect(fx - fhw, near.y - 2 * LBL, fhw * 2, 34 * dsc);
      x.beginPath(); x.ellipse(fx, near.y, fhw, fhw * 0.16, 0, 0, Math.PI * 2);
      x.strokeStyle = hexA(col, a * (0.28 + 0.26 * load)); x.lineWidth = M_HAIR * 1.3 * LBL; x.stroke();
      const fresh = wk.calls[0];
      if (fresh && P_RIP > 0 && !HF_CFG.quiet && (fresh.age || 99) < 6) {
        const k2 = 1 - fresh.age / 6;
        const rN = Math.max(1, Math.round(3 * P_RIP));
        for (let r2 = 0; r2 < rN; r2++) {
          x.beginPath();
          x.ellipse(fx, near.y, fhw * (0.4 + r2 * 0.5 * (1 - k2)), (2.2 + r2 * 3.2) * (1 - k2), 0, 0, Math.PI * 2);
          x.strokeStyle = hexA(callCol(col, fresh), a * (0.46 * k2 * (1 - r2 / (rN + 1)))); x.lineWidth = M_HAIR * LBL; x.stroke();
        }
      }
      if (flash > 0) blitGlow(x, col, fx, near.y, fhw * 1.9, flash * 0.55 * a);
    });

    x.textAlign = 'right'; x.font = fsz(9, 500); x.fillStyle = '#98a1af';
    x.fillText('通道 ' + cols + ' · 调用 ' + now.calls.length + ' · 速率 ' + (now.rate || 0), w - 30, box.bot - 8);
    x.textAlign = 'left';
    readoutCascade(x, w, h, box, now);
    modeFurniture(x, w, box, now, 'C A S C A D E', '瀑布 · ' + cols + ' 流');
  }

  /* ============================================================
     AURORA 极光 — one ribbon per agent at its own depth. Knots are
     that agent's calls; a new call ignites the ribbon.
     ============================================================ */
  function drawAurora(x, w, h, dpr) {
    const now = modeNow();
    const box = modeBox(w, h);
    const P_BANDS = Math.max(2, Math.round(sv('bands'))), P_TH = sv('thick'), P_AMP = sv('amp'), P_KNOT = sv('knot'), P_SPD = sv('speed');
    const bg = bgLayer('aurora', w, h, dpr, function (g) {
      stageBg(g, w, h, box, '#2b3fa8');
      blitGlow(g, '#101a3a', w * 0.5, box.cy, w * 0.62, 0.7);
      blitGlow(g, '#1a1430', w * 0.22, box.cy + box.h * 0.2, w * 0.4, 0.4);
      g.fillStyle = 'rgba(226,234,246,.4)';
      for (let i = 0; i < 60; i++) {
        const sx = ((i * 3571) % 1000) / 1000 * w, sy = ((i * 8191) % 1000) / 1000 * h;
        g.globalAlpha = 0.15 + ((i * 7) % 5) / 10;
        g.beginPath(); g.arc(sx, sy, ((i * 17) % 3) * 0.3 + 0.3, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      /* ground plane: a horizon under the sky is what sells the depth */
      const hz = g.createLinearGradient(0, box.bot - 150, 0, box.bot);
      hz.addColorStop(0, 'rgba(5,8,18,0)');
      hz.addColorStop(1, 'rgba(2,4,10,.88)');
      g.fillStyle = hz; g.fillRect(0, box.bot - 150, w, 150);
      g.fillStyle = hexA('#8fe3ff', 0.12); g.fillRect(0, box.bot - 151, w, 1);
    });
    x.drawImage(bg, 0, 0, w, h);
    const ws = now.workers.slice(0, P_BANDS);
    if (!ws.length) return;
    const bands = ws.length;
    const t = HF_CFG.quiet ? 0 : M_T * P_SPD;
    const step = 20;

    /* far ribbons first */
    const order = ws.map(function (wk, b) { return { wk: wk, b: b }; });
    order.sort(function (A, B) { return (A.b % 2) - (B.b % 2); });

    order.forEach(function (rec) {
      const wk = rec.wk, b = rec.b;
      const zz = bands === 1 ? 0 : (b / (bands - 1)) * 2 - 1;
      const kk = 1 / (1 + zz * 0.42);
      const a = fogA(kk, 1);
      const load = wk.load;
      const hue = actCol(wk);
      const flash = flashOf(wk.id);
      const yBase = box.y + 56 + (box.h - 120) * ((b + 0.5) / bands) - zz * 10;
      const parallax = HF_CFG.quiet ? 0 : Math.sin(M_T * 0.11 + b) * 16 * zz;
      const amp = (18 + 28 * load) * kk * P_AMP;
      const thick = (26 + 44 * load) * kk * P_TH;
      const yAt = function (px2) {
        return yBase + Math.sin(px2 * 0.0040 + t * 0.45 + b * 1.1) * amp * 0.55
          + Math.sin(px2 * 0.0011 + t * 0.2 + b) * amp;
      };

      /* curtain: vertical striations make it read as aurora, not a flat band */
      const g2 = x.createLinearGradient(0, yBase - thick, 0, yBase + thick * 1.5);
      g2.addColorStop(0, hexA(hue, 0));
      g2.addColorStop(0.42, hexA(hue, a * ((0.14 + 0.11 * load) * (0.5 + 0.5 * kk))));
      g2.addColorStop(0.56, hexA(hue, a * ((0.20 + 0.13 * load) * (0.5 + 0.5 * kk))));
      g2.addColorStop(1, hexA(hue, 0));
      x.beginPath();
      x.moveTo(0, yAt(0));
      for (let px2 = 0; px2 <= w; px2 += step) x.lineTo(px2, yAt(px2));
      for (let px2 = w; px2 >= 0; px2 -= step) x.lineTo(px2, yAt(px2) + thick);
      x.closePath(); x.fillStyle = g2; x.fill();

      x.globalCompositeOperation = 'lighter';
      const rays = Math.max(8, Math.round(dens(22) * kk));
      for (let rI = 0; rI < rays; rI++) {
        const px2 = (rI + 0.5) * (w / rays);
        const ph = ((rI * 37 + b * 11) % 13) / 13;
        const hh = thick * (0.5 + 0.9 * ph) * (0.6 + 0.6 * load);
        const yy = yAt(px2);
        const rg = x.createLinearGradient(0, yy - hh * 0.3, 0, yy + hh);
        rg.addColorStop(0, hexA(hue, 0));
        rg.addColorStop(0.5, hexA(hue, a * 0.10 * (0.4 + load)));
        rg.addColorStop(1, hexA(hue, 0));
        x.fillStyle = rg;
        x.fillRect(px2 - 1.2 * kk, yy - hh * 0.3, 2.4 * kk, hh * 1.3);
      }
      x.globalCompositeOperation = 'source-over';

      x.beginPath();
      for (let px2 = 0; px2 <= w; px2 += step) { const yy = yAt(px2); if (px2 === 0) x.moveTo(px2, yy); else x.lineTo(px2, yy); }
      x.strokeStyle = hexA(hue, a * (0.26 + 0.24 * load + flash * 0.4)); x.lineWidth = 1.2 * kk * LBL; x.stroke();

      const nK = Math.min(wk.calls.length, Math.max(1, Math.round(7 * P_KNOT)));
      for (let ci = 0; ci < nK; ci++) {
        const c = wk.calls[ci];
        const prog = callPhase(c, 90);
        const px2 = prog * w;
        const yy = yAt(px2) + thick * 0.35;
        const r = (2.4 + Math.min(3.2, (c.ms || 0) / 850) + (c.idx === 0 ? 1.3 : 0)) * kk;
        blitGlow(x, callCol(hue, c), px2, yy, r * 5.2, a * (0.32 + 0.3 * (c.idx === 0 ? 1 : 0.4)));
        x.beginPath(); x.arc(px2, yy, r, 0, Math.PI * 2);
        x.fillStyle = hexA(callCol(hue, c), a * (c.ok ? 0.95 : 0.5)); x.fill();
        if (!c.ok) {
          x.beginPath(); x.arc(px2, yy, r * 2, 0, Math.PI * 2);
          x.strokeStyle = 'rgba(255,125,138,' + (a * 0.5) + ')'; x.lineWidth = M_HAIR * LBL; x.stroke();
        }
        if (ci === 0 && HF_CFG.labels && kk > 0.82) {
          x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = fsz(8.5);
          x.fillStyle = hexA(callCol(hue, c), a * 0.95);
          x.fillText(ellip(c.name, 13) + (durLabel(c) ? ' · ' + durLabel(c) : ''), px2 + r + 5 * LBL, yy);
        }
      }

      if (flash > 0) {
        x.beginPath();
        for (let px2 = 0; px2 <= w; px2 += step) { const yy = yAt(px2); if (px2 === 0) x.moveTo(px2, yy); else x.lineTo(px2, yy); }
        x.strokeStyle = 'rgba(255,255,255,' + (flash * 0.5 * a) + ')'; x.lineWidth = 2.4 * kk * LBL; x.stroke();
      }

      if (HF_CFG.labels) {
        const lx = 30 + parallax * 0.2, ly = yBase - thick * 0.5;
        /* scrim so the label never fights the ribbon behind it */
        x.fillStyle = 'rgba(4,6,12,' + (a * 0.55) + ')';
        x.fillRect(lx - 6 * LBL, ly - 12 * LBL, 150 * LBL, 27 * LBL);
        x.textBaseline = 'alphabetic'; x.textAlign = 'left';
        x.font = fsd(11 * kk + 1, 700);
        x.fillStyle = load > 0.25 ? 'rgba(244,247,252,' + a + ')' : 'rgba(206,214,226,' + (a * 0.6) + ')';
        x.fillText(ellip(wk.name, 16), lx, ly);
        x.font = fsz(8, 500); x.fillStyle = 'rgba(176,184,198,' + (a * 0.8) + ')';
        x.fillText(agentInfo(wk), lx, ly + 12 * LBL);
      }
    });

    x.textAlign = 'right'; x.font = fsz(9, 500); x.fillStyle = '#98a1af';
    x.fillText('光带 ' + bands + ' · 调用 ' + now.calls.length + ' · 速率 ' + (now.rate || 0), w - 30, box.bot - 10);
    x.textAlign = 'left';
    readoutAurora(x, w, h, box, now);
    modeFurniture(x, w, box, now, 'A U R O R A', '极光 · ' + now.phase);
  }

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
            M_QP = Math.max(perfTier() === 'saver' ? 0.3 : 0.35, Math.min(cap, want));
          }

          const tierNow = perfTier();
          /* clarity first: keep native resolution and let M_QP cut particle counts instead */
          const dprMax = tierNow === 'gpu' ? 3 : tierNow === 'saver' ? 1.25 : 2;
          const devDpr = window.devicePixelRatio || 1;
          M_HAIR = 1 / Math.max(1, Math.min(devDpr, dprMax));
          const dpr = Math.max(1, Math.min(devDpr, dprMax));
          const w = Math.max(10, c.clientWidth), h = Math.max(10, c.clientHeight);
          LBL = Math.max(1, Math.min(1.7, w / 1440));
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
      else if (HF_MODE === 'phase') drawPhase(s, w, h, dpr);
      else if (HF_MODE === 'arc') drawArc(s, w, h, dpr);
      else if (HF_MODE === 'plan') drawPlan(s, w, h, dpr);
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
      '.hfs-btn:hover{border-color:#4a4f59;color:#fff}',
      /* the console must sit above every other layer, or the floating panels swallow the clicks */
      '#cpanel{z-index:2147483000 !important}',
      '#cpanel.open{z-index:2147483000 !important;display:flex}',
      '#cpanel *{pointer-events:auto}',
      '#hf-settings-btn{z-index:2147483001 !important}',
      '.hfs-pre{display:flex;gap:5px;flex-wrap:wrap;margin-top:2px}',
      '.hfs-pre button{flex:1 1 auto;background:#12141a;border:1px solid #2b2f36;color:#b9bec7;',
      '  font:600 9.5px ' + FONT + ';padding:5px 8px;cursor:pointer;transition:.14s;white-space:nowrap}',
      '.hfs-pre button:hover{border-color:#4a4f59;color:#fff;background:#171a20}',
      '.hfs-pre button.on{border-color:var(--hp);color:#fff;background:#181c23;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)}',
      '.hfs-note{font:500 8.5px ' + FONT + ';color:#6b6f78;margin-top:6px;line-height:1.5}'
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

    /* ---- 1b. per-style presets: one click, then fine-tune below ---- */
    const secPre = SEC('风格预设 / PRESET', '一键套用');
    const preWrap = document.createElement('div');
    preWrap.className = 'hfs-pre';
    secPre.appendChild(preWrap);

    /* ---- 1c. per-style parameters: only the current style's knobs ---- */
    const secStyle = SEC('风格参数 / STYLE', '仅当前风格');
    const styWrap = document.createElement('div');
    secStyle.appendChild(styWrap);
    const styNote = document.createElement('div');
    styNote.className = 'hfs-note';
    secStyle.appendChild(styNote);

    /* ---- 1d. post processing: shared by every style ---- */
    const secPost = SEC('后期 / POST', '全风格通用');
    const postWrap = document.createElement('div');
    secPost.appendChild(postWrap);

    let styRows = [], postRows = [];
    function addSlider(parent, meta, getV, setV) {
      const row = document.createElement('div');
      row.className = 'hfs-row';
      row.appendChild(document.createTextNode(meta.label));
      const inp = document.createElement('input');
      inp.type = 'range'; inp.min = String(meta.min); inp.max = String(meta.max); inp.step = String(meta.step);
      const out = document.createElement('b');
      const fmt = function (v) { return Number(v).toFixed(meta.step >= 1 ? 0 : 2); };
      inp.value = String(getV()); out.textContent = fmt(getV());
      inp.oninput = function () {
        const v = parseFloat(inp.value);
        if (!isFinite(v)) return;
        setV(v); out.textContent = fmt(v); hfSaveStyle(); renderPresets();
      };
      row.appendChild(inp); row.appendChild(out);
      parent.appendChild(row);
      return { inp: inp, out: out, fmt: fmt, get: getV };
    }
    function presetMatch(p) {
      const meta = STY_META[HF_MODE] || [];
      const cur = HF_ST[HF_MODE] || {};
      for (let i = 0; i < meta.length; i++) {
        const have = cur[meta[i].k] == null ? meta[i].d : cur[meta[i].k];
        const want = p.v[meta[i].k] == null ? meta[i].d : p.v[meta[i].k];
        if (Math.abs(have - want) > 0.001) return false;
      }
      return true;
    }
    function renderPresets() {
      const list = STY_PRESETS[HF_MODE] || [];
      preWrap.textContent = '';
      if (!list.length) return;
      list.forEach(function (p, i) {
        const b = document.createElement('button');
        b.textContent = p.name;
        if (presetMatch(p)) b.className = 'on';
        b.onclick = function () { applyPreset(i); };
        preWrap.appendChild(b);
      });
    }
    function renderStyle() {
      const meta = STY_META[HF_MODE] || [];
      styWrap.textContent = ''; styRows = [];
      meta.forEach(function (m) {
        styRows.push(addSlider(styWrap, m,
          function () { const s = HF_ST[HF_MODE]; return s && s[m.k] != null ? s[m.k] : m.d; },
          function (v) { if (!HF_ST[HF_MODE]) HF_ST[HF_MODE] = {}; HF_ST[HF_MODE][m.k] = v; }));
      });
      const cur = MODE_LIST.filter(function (m) { return m.id === HF_MODE; })[0];
      styNote.textContent = '当前风格：' + ((cur && cur.name) || HF_MODE) + ' · ' + meta.length + ' 项可调 · 参数只作用于本风格';
      renderPresets();
    }
    function renderPost() {
      postWrap.textContent = ''; postRows = [];
      POST_META.forEach(function (m) {
        postRows.push(addSlider(postWrap, m,
          function () { return HF_POST[m.k] == null ? m.d : HF_POST[m.k]; },
          function (v) { HF_POST[m.k] = v; }));
      });
    }
    renderStyle(); renderPost();
    window.__hfStyleSync = function () { renderStyle(); };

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

    /* ---- 2b. colour mode: the accent picker must reach every style ---- */
    const secCM = SEC('配色 / COLOUR', '全风格生效');
    const cmWrap = document.createElement('div');
    cmWrap.className = 'hfs-pre';
    const CM_LIST = [['cat', '类别色'], ['agent', '身份色'], ['accent', '统一主色']];
    function renderColourMode() {
      cmWrap.textContent = '';
      CM_LIST.forEach(function (o) {
        const b = document.createElement('button');
        b.textContent = o[1];
        b.dataset.cm = o[0];
        if ((HF_CFG.colorMode || 'cat') === o[0]) b.className = 'on';
        b.onclick = function () { HF_CFG.colorMode = o[0]; hfSaveCfg(); renderColourMode(); };
        cmWrap.appendChild(b);
      });
    }
    renderColourMode();
    secCM.appendChild(cmWrap);
    const cmNote = document.createElement('div');
    cmNote.className = 'hfs-note';
    cmNote.textContent = '类别色＝按工具类型着色（信息量最大）；身份色＝每个 agent 用自己的颜色；统一主色＝六个风格全部跟随上面的主色。';
    secCM.appendChild(cmNote);

    /* ---- 2c. background: unify scene + panels, fully customisable ---- */
    const secBg = SEC('背景 / BACKGROUND', '全风格生效');
    const bgWrap = document.createElement('div');
    bgWrap.className = 'hfs-pre';
    const BG_LIST = [['ink', '墨蓝'], ['accent', '跟随主色'], ['tint', '轻染'], ['void', '深邃']];
    function renderBgMode() {
      bgWrap.textContent = '';
      BG_LIST.forEach(function (o) {
        const b = document.createElement('button');
        b.textContent = o[1];
        if ((HF_CFG.bgMode || 'ink') === o[0]) b.className = 'on';
        b.onclick = function () { HF_CFG.bgMode = o[0]; hfSaveCfg(); renderBgMode(); applyAccentVar(); };
        bgWrap.appendChild(b);
      });
    }
    renderBgMode();
    secBg.appendChild(bgWrap);
    const btRow = document.createElement('div');
    btRow.className = 'hfs-row';
    btRow.appendChild(document.createTextNode('背景浓度'));
    const btIn = document.createElement('input');
    btIn.type = 'range'; btIn.min = '0'; btIn.max = '1'; btIn.step = '0.05'; btIn.value = HF_CFG.bgTint == null ? 0.6 : HF_CFG.bgTint;
    const btOut = document.createElement('b');
    btOut.textContent = Number(btIn.value).toFixed(2);
    btIn.oninput = function () { HF_CFG.bgTint = parseFloat(btIn.value); btOut.textContent = HF_CFG.bgTint.toFixed(2); hfSaveCfg(); applyAccentVar(); };
    btRow.appendChild(btIn); btRow.appendChild(btOut);
    secBg.appendChild(btRow);
    const psWrap = document.createElement('div');
    psWrap.className = 'hfs-pre';
    const PS_LIST = [['glass', '玻璃'], ['solid', '实色'], ['line', '描线']];
    function renderPanelStyle() {
      psWrap.textContent = '';
      PS_LIST.forEach(function (o) {
        const b = document.createElement('button');
        b.textContent = o[1];
        if ((HF_CFG.panelStyle || 'glass') === o[0]) b.className = 'on';
        b.onclick = function () { HF_CFG.panelStyle = o[0]; hfSaveCfg(); renderPanelStyle(); applyAccentVar(); };
        psWrap.appendChild(b);
      });
    }
    renderPanelStyle();
    secBg.appendChild(psWrap);
    const bgNote = document.createElement('div');
    bgNote.className = 'hfs-note';
    bgNote.textContent = '背景＝整幅场景与下方信息面板共用的底色；选「跟随主色」时二者一起染上主色，面板风格（玻璃 / 实色 / 描线）与上方画面统一。';
    secBg.appendChild(bgNote);

    /* ---- 2d. main-row panel content: pick what each of the 4 boxes shows ---- */
    const secPanel = SEC('面板 / PANELS', '下方四框 · 内容 / 宽度');
    const pmWrap = document.createElement('div');
    const W_OPTS = [['0.9', '窄'], ['1.4', '标准'], ['1.9', '宽'], ['2.6', '特大']];
    function ensureCustom() {
      if (!HF_CFG.panelCustom) {
        const base = STYLE_PANELS[HF_MODE] || STYLE_PANELS.flow;
        HF_CFG.panelMain = base.slice(); HF_CFG.panelW = [1.4, 1.9, 1.2, 1.3]; HF_CFG.panelCustom = true;
      }
    }
    function rebuildPanels() { hfSaveCfg(); PANELS_READY = false; try { renderPanels(LAST_STATE || { sessions: [], agents: [], feed: [], totals: {} }); } catch (e) {} }
    function renderPanelPickers() {
      pmWrap.textContent = '';
      const slots = resolveSlots();
      for (const s of slots) {
        const i = s.idx, cur = s.native || s.mod;
        const row = document.createElement('div'); row.className = 'hfs-row';
        row.appendChild(document.createTextNode('框 ' + (i + 1)));
        const sel = document.createElement('select');
        MAIN_ORDER.forEach(function (mid) {
          const op = document.createElement('option'); op.value = mid; op.textContent = MODULES[mid].label;
          op.selected = cur === mid; sel.appendChild(op);
        });
        sel.onchange = function () { ensureCustom(); HF_CFG.panelMain[i] = sel.value; rebuildPanels(); renderPanelPickers(); };
        row.appendChild(sel);
        const wsel = document.createElement('select'); wsel.title = '框宽度'; wsel.style.maxWidth = '68px'; wsel.style.marginLeft = '6px';
        let matched = false;
        W_OPTS.forEach(function (o) { const op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; if (Math.abs(s.w - parseFloat(o[0])) < 0.06) { op.selected = true; matched = true; } wsel.appendChild(op); });
        if (!matched) { const op = document.createElement('option'); op.value = String(s.w); op.textContent = '宽 ' + s.w; op.selected = true; wsel.appendChild(op); }
        wsel.onchange = function () { ensureCustom(); HF_CFG.panelW[i] = parseFloat(wsel.value); rebuildPanels(); renderPanelPickers(); };
        row.appendChild(wsel);
        pmWrap.appendChild(row);
      }
    }
    renderPanelPickers();
    secPanel.appendChild(pmWrap);
    const resetBtn = document.createElement('button');
    resetBtn.textContent = '恢复默认 · 跟随当前风格';
    resetBtn.style.cssText = 'margin-top:6px;padding:5px 10px;background:#1b1f27;color:#dfe3ea;border:1px solid #2c313b;border-radius:4px;cursor:pointer;font-size:11px';
    resetBtn.onclick = function () { HF_CFG.panelCustom = false; HF_CFG.panelMain = null; HF_CFG.panelW = null; rebuildPanels(); renderPanelPickers(); };
    secPanel.appendChild(resetBtn);
    const pNote = document.createElement('div'); pNote.className = 'hfs-note';
    pNote.textContent = '默认：下方四框完全沿用原版布局，并按当前风格自动微调（星云/星轨/神经/极光各有侧重），铺满整行。只有改动某框内容或宽度后才进入自定义模式；「恢复默认」即回到跟随风格的原始排布。';
    secPanel.appendChild(pNote);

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
      HF_CFG.labels = true; HF_CFG.quiet = false; HF_CFG.perf = 'auto'; HF_CFG.colorMode = 'cat';
      for (const k in HF_ST) delete HF_ST[k];
      for (const k in HF_POST) delete HF_POST[k];
      hfSaveCfg(); hfSaveStyle(); syncControls(); applyAccentVar();
      renderStyle(); renderPost();
    };
    rRow.appendChild(rBtn);
    secPerf.appendChild(rRow);

    body.insertBefore(secPerf, body.firstChild);
    body.insertBefore(secFeel, body.firstChild);
    body.insertBefore(secPost, body.firstChild);
    body.insertBefore(secStyle, body.firstChild);
    body.insertBefore(secPre, body.firstChild);
    body.insertBefore(secPanel, body.firstChild);
    body.insertBefore(secBg, body.firstChild);
    body.insertBefore(secCM, body.firstChild);
    body.insertBefore(secColor, body.firstChild);
    body.insertBefore(secMode, body.firstChild);

    function applyAccentVar() {
      try { cp.style.setProperty('--hp', HF_CFG.accent); } catch (e) {}
      if (custom) custom.value = HF_CFG.accent;
      swWrap.querySelectorAll('span').forEach(function (s) {
        s.classList.toggle('on', String(s.dataset.color).toLowerCase() === String(HF_CFG.accent).toLowerCase());
      });
      applyTheme();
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
      styRows.forEach(function (r) { const v = r.get(); r.inp.value = String(v); r.out.textContent = r.fmt(v); });
      postRows.forEach(function (r) { const v = r.get(); r.inp.value = String(v); r.out.textContent = r.fmt(v); });
      try { renderPresets(); } catch (e) {}
      try { renderColourMode(); } catch (e) {}
      try { renderBgMode(); renderPanelStyle(); btIn.value = HF_CFG.bgTint == null ? 0.6 : HF_CFG.bgTint; btOut.textContent = Number(btIn.value).toFixed(2); } catch (e) {}
    }
    function setAccent(c, fromPicker) {
      HF_CFG.accent = c;
      hfSaveCfg();
      applyAccentVar();
      if (!fromPicker) { try { custom.value = c; } catch (e) {} }
    }
    window.__hfSyncPanel = syncControls;
    try { applyAccentVar(); } catch (e) {}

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
    /* FLOW style params scale the upstream shot parameters */
    const S_BEAM = sv('beam'), S_RING = sv('ring'), S_HAZE = sv('haze'), S_RUN = sv('runner');
    target = {
      tempo: 0.40 + 2.10 * t,
      ringSpeed: 3.0 * t * S_RING,
      ringPause: 3.0 - 2.8 * t,
      dataFlicker: 4.0 * t,
      webSpin: 1.5 * t * S_RING,
      webPulseAmp: 0.9 * t,
      runnerCount: 620 * t * S_RUN,
      runnerSpeed: 0.85 * t * S_RUN,
      cometPerBeat: 2.6 * t,
      cometBurst: 8 * t,
      cometTrickle: 2.5 * t,
      beamBright: 2.4 * t * S_BEAM,
      beamGlow: 3.5 * t * S_BEAM,
      beamLen: (0.2 + 1.6 * t) * S_BEAM,
      beamBounce: 2 * t * S_BEAM,
      dashBright: 2 * t,
      hazeCount: 18 * t * S_HAZE,
      hazeBright: 2.4 * t * S_HAZE,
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
