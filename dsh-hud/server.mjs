import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { join, extname, resolve, normalize } from 'node:path';
import { homedir } from 'node:os';
import zlib from 'node:zlib';

const HOST = '127.0.0.1';
const PORT = Number(process.env.HUD_PORT || 7788);
const ROOT = resolve(process.argv[2] || '.');
const STATIC_DIR = join(ROOT, 'haloflux');
import { collectAgents, collectUsage } from './agents.mjs';
const SESSIONS = join(homedir(), '.dsh', 'sessions');
const POLL_MS = 500;
const ACTIVE_WINDOW = 45 * 60 * 1000;   // 会话保留 45 分钟：卡片生命周期是 40 分钟

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg', '.json': 'application/json; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};

/* ---------------- workspace name decode ---------------- */
function decodeWs(enc) {
  const body = enc.replace(/^--/, '').replace(/--$/, '');
  let out = '';
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '~') { out += String.fromCharCode(parseInt(body.slice(i + 1, i + 5), 16)); i += 4; }
    else out += body[i];
  }
  return out.replace(/^-+|-+$/g, '').replace(/-/g, '\\') || enc;
}

/* ---------------- session discovery (cached 3s) ---------------- */
let dirCache = { at: 0, files: [] };
function listSessionFiles() {
  if (Date.now() - dirCache.at < 3000) return dirCache.files;
  const files = [];
  let wsDirs = [];
  try { wsDirs = readdirSync(SESSIONS, { withFileTypes: true }).filter(d => d.isDirectory()); } catch { return files; }
  for (const ws of wsDirs) {
    const wsPath = join(SESSIONS, ws.name);
    let sDirs = [];
    try { sDirs = readdirSync(wsPath, { withFileTypes: true }).filter(d => d.isDirectory() && d.name.startsWith('session-')); } catch { continue; }
    for (const s of sDirs) {
      const sPath = join(wsPath, s.name);
      let gens = [];
      try { gens = readdirSync(sPath).filter(f => f.startsWith('session.') && f.endsWith('.jsonl.zstd')).sort(); } catch { continue; }
      const gen = gens[gens.length - 1];
      if (gen) files.push({ key: s.name, ws: decodeWs(ws.name), file: join(sPath, gen) });
    }
  }
  dirCache = { at: Date.now(), files };
  return files;
}

/* ---------------- zstd: split on frame magic ---------------- */
const MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd]);
function decodeFrom(buf, start) {
  const parts = [];
  let pos = start;
  while (pos < buf.length - 3) {
    if (buf[pos] !== 0x28 || buf[pos + 1] !== 0xb5 || buf[pos + 2] !== 0x2f || buf[pos + 3] !== 0xfd) return { parts, pos, bad: true };
    // find next magic after pos
    let next = buf.indexOf(MAGIC, pos + 4);
    let done = null, end = -1;
    while (next !== -1) {
      try { done = zlib.zstdDecompressSync(buf.subarray(pos, next)); end = next; break; } catch { next = buf.indexOf(MAGIC, next + 1); }
    }
    if (!done) {
      try { done = zlib.zstdDecompressSync(buf.subarray(pos)); end = buf.length; } catch { /* incomplete tail */ }
    }
    if (!done) break;
    parts.push(done);
    pos = end;
    if (pos >= buf.length) break;
  }
  return { parts, pos, bad: false };
}

/* ---------------- per-session state ---------------- */
const sessions = new Map(); // key -> state
const toolLog = [];         // global recent tool calls: {t,name,ms,ok,ws,sid}
function newSess(entry) {
  return {
    key: entry.key, ws: entry.ws, file: entry.file,
    consumed: 0, tail: '', ready: false,
    title: '', model: '', events: 0, tools: 0, errors: 0, turns: 0, steps: 0, jobs: 0,
    turn: 0, step: 0, lastType: '', lastTime: 0, startedAt: 0,
    pending: new Map(),      // callId -> {name, t0, args}
    feed: [],                // recent tool calls
    rateTimes: [],           // event timestamps within 60s
    newTools: 0, newTurns: 0, newErrors: 0,
    err: null,
  };
}

function summarizeArgs(name, args) {
  try {
    const a = typeof args === 'string' ? JSON.parse(args) : (args || {});
    const pick = a.description || a.command || a.path || a.file_path || a.pattern || a.query || a.url || a.prompt || a.title || '';
    return String(pick).replace(/\s+/g, ' ').trim().slice(0, 110);
  } catch { return ''; }
}

function onEvent(s, ev) {
  const t = ev.type, d = ev.data || {}, time = ev.time || Date.now();
  s.events++; s.lastType = t; s.lastTime = time;
  s.rateTimes.push(time);
  const cwd = ev.cwd || d.cwd;
  if (t === 'session' && cwd) { s.cwd = cwd; s.ws = String(cwd).split(/[\\/]/).filter(Boolean).pop() || s.ws; }
  if (t === 'session') s.startedAt = ev.createdAt || d.createdAt || s.startedAt || 0;
  if (t === 'session/title' && d.title) s.title = d.title;
  if (t === 'request/header') s.model = d?.header?.config?.model || s.model;
  if (t === 'turn/start') { s.newTurns++; s.turn = d.turn || s.turn; s.turns = Math.max(s.turns, s.turn); }
  if (t === 'step/start') { s.step = d.step || s.step; s.steps++; }
  if (t === 'job/registered') s.jobs++;
  if (t === 'job/settled') s.jobs = Math.max(0, s.jobs - 1);
  if (t === 'tool/call') {
    s.tools++; s.newTools++;
    const id = d.callId || `x${s.events}`;
    s.pending.set(id, { name: d.name || '?', t0: time, args: summarizeArgs(d.name, d.arguments), at: time });
  }
  if (t === 'tool/result') {
    const id = d.toolCallId || d?.message?.toolCallId;
    const p = id && s.pending.get(id);
    const isErr = !!(d.isError || d?.message?.isError);
    if (isErr) { s.errors++; s.newErrors++; }
    if (p) {
      const item = { t: p.t0, name: p.name, args: p.args, ms: Math.max(0, time - p.t0), ok: !isErr, ws: s.ws, sid: s.key.replace('session-', '').slice(0, 8) };
      s.feed.push(item);
      if (s.feed.length > 40) s.feed.splice(0, s.feed.length - 40);
      toolLog.push(item);
      if (toolLog.length > 500) toolLog.splice(0, toolLog.length - 500);
      s.pending.delete(id);
    }
  }
}

function updateSession(entry) {
  let st;
  try { st = statSync(entry.file); } catch { sessions.delete(entry.key); return null; }
  let s = sessions.get(entry.key);
  if (!s) { s = newSess(entry); sessions.set(entry.key, s); }
  else if (s.file !== entry.file) { s = newSess(entry); sessions.set(entry.key, s); }

  if (st.size < s.consumed) { s = newSess(entry); sessions.set(entry.key, s); }
  if (st.size === s.consumed) return s;

  let buf;
  try { buf = readFileSync(entry.file); } catch (e) { s.err = String(e.message || e); return s; }
  const { parts, pos, bad } = decodeFrom(buf, s.consumed);
  if (bad) { s = newSess(entry); sessions.set(entry.key, s); return s; }
  if (!parts.length) return s;
  s.consumed = pos;
  const text = Buffer.concat(parts).toString('utf8');
  s.tail += text;
  const lines = s.tail.split('\n');
  s.tail = lines.pop() || '';
  for (const line of lines) {
    if (!line.trim()) continue;
    try { onEvent(s, JSON.parse(line)); } catch { /* partial/corrupt line */ }
  }
  s.ready = true;
  return s;
}

/* ---------------- aggregate ---------------- */
let lastBursts = { tools: 0, turns: 0, errors: 0 };
const lastPushAt = { t: 0 };

function summarize(s) {
  const now = Date.now();
  s.rateTimes = s.rateTimes.filter(t => t > now - 60000);
  // a call that never got a result (interrupted / killed) must not pin the HUD in "working"
  for (const [id, p] of s.pending) if (now - p.t0 > 90000) s.pending.delete(id);
  const rate = s.rateTimes.length;
  const pending = s.pending.size;
  let status = 'idle';
  if (s.lastType === 'tool/call' || pending) status = 'tool';
  else if (['turn/start', 'step/start', 'assistant/message', 'tool/result'].includes(s.lastType)) status = 'thinking';
  let cur = null;
  for (const pp of s.pending.values()) if (!cur || pp.t0 > cur.t0) cur = pp;
  return {
    id: s.key.replace('session-', '').slice(0, 8),
    currentTool: cur ? { name: cur.name, args: cur.args, t0: cur.t0 } : null,
    jobsActive: s.jobs || 0,
    startedAt: s.startedAt || 0,
    ws: s.ws, title: s.title || '(untitled)', model: s.model,
    status, turn: s.turn, step: s.step, rate,
    events: s.events, tools: s.tools, errors: s.errors, steps: s.steps,
    lastType: s.lastType, lastTime: s.lastTime, age: now - s.lastTime,
    activeTools: pending,
    feed: s.feed.slice(-6).reverse(),
  };
}

function aggregate() {
  const now = Date.now();
  const list = [...sessions.values()].filter(s => s.ready && now - s.lastTime < ACTIVE_WINDOW);
  list.sort((a, b) => b.lastTime - a.lastTime);
  const sums = list.map(summarize);
  const burst = { ...lastBursts };
  lastBursts = { tools: 0, turns: 0, errors: 0 };

  const rate = sums.reduce((a, s) => a + s.rate, 0);
  const rateShort = list.reduce((a, s) => a + s.rateTimes.filter(t => t > now - 4000).length, 0);
  const feed = [];
  for (const s of list) for (const f of s.feed) feed.push({ ...f, ws: s.ws, sid: s.key.replace('session-', '').slice(0, 8), title: s.title });
  feed.sort((a, b) => b.t - a.t);

  return {
    at: now,
    active: list.length,
    rate,
    rateShort,
    totals: {
      events: list.reduce((a, s) => a + s.events, 0),
      tools: list.reduce((a, s) => a + s.tools, 0),
      errors: list.reduce((a, s) => a + s.errors, 0),
      activeTools: sums.reduce((a, s) => a + s.activeTools, 0),
    },
    sessions: sums.slice(0, 8),
    feed: feed.slice(0, 12),
    toolLog: toolLog.slice(-160),
    bursts: burst,
  };
}

/* ---------------- local media session (QQ Music / Spotify / etc.) ---------------- */
const MEDIA_PS = join(ROOT, 'dsh-hud', 'media.ps1');
const MEDIA_TMP = join(ROOT, 'dsh-hud', '.media.json');
let mediaCache = { at: 0, data: { ok: false, title: '', artist: '', album: '', app: '', status: 'none' } };
let mediaBusy = false;

function refreshMedia(action = 'status') {
  if (mediaBusy) return;
  mediaBusy = true;
  let child;
  try {
    child = execFile('powershell.exe', [
      '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', MEDIA_PS,
      '-Action', action, '-OutFile', MEDIA_TMP,
    ], { windowsHide: true, stdio: 'ignore', timeout: 8000 }, () => {
      mediaBusy = false;
      try {
        const raw = readFileSync(MEDIA_TMP, 'utf8');
        mediaCache = { at: Date.now(), data: JSON.parse(raw) };
      } catch { /* no media session / script unavailable */ }
    });
    child.on('error', () => { mediaBusy = false; mediaCache = { at: Date.now(), data: { ok: false, title: '', artist: '', album: '', app: '', status: 'unavailable' } }; });
  } catch {
    mediaBusy = false;
  }
}
// polled on demand by the page (no background PowerShell churn when nobody asks)


/* ---------------- external AI apps (ChatGPT via UIA, WorkBuddy via OCR) ---------------- */
const EXTERNAL_PS = join(ROOT, 'dsh-hud', 'external.ps1');
const EXTERNAL_TMP = join(ROOT, 'dsh-hud', '.external.json');
let externalCache = { at: 0, data: { apps: [] } };
let externalBusy = false;
let externalPrevSnip = '';
let externalBusyUntil = 0;
let chatgptBusyUntil = 0;   // 只代表 ChatGPT 自身忙碌
// Codex Hook 事件（codex-hook.mjs 转发）
let lastHook = null;
// 最新 ChatGPT/Codex 线程（state_5.sqlite 的 threads 表）：卡片用它显示“当前对话”
let latestThread = null;
function cleanThreadTitle(raw) {
  let s = String(raw || '').replace(/\r/g, '');
  // 带附件提示的线程：取 "## My request:" 之后的内容
  const m = s.match(/##\s*My request:\s*([\s\S]+)$/);
  if (m) s = m[1];
  // 去掉 markdown 标题 / 图片附件说明
  s = s.split('\n').map(l => l.trim())
    .filter(l => l && !/^#/.test(l) && !/^Image attachment:/i.test(l) && !/^Distinguish instructions/i.test(l))
    .join(' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s.slice(0, 60);
}

async function refreshLatestThread() {
  try {
    // 1) 最新 rollout -> 当前会话 id（文件名第一个 UUID）
    const root = join(homedir(), '.codex', 'sessions');
    let newest = null;
    const walk = (dir, depth) => {
      if (depth > 3) return;
      let ents = [];
      try { ents = readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
      for (const e of ents) {
        const full = join(dir, e.name);
        try {
          if (e.isDirectory()) walk(full, depth + 1);
          else if (e.name.startsWith('rollout-') && e.name.endsWith('.jsonl')) {
            const st = statSync(full);
            if (!newest || st.mtimeMs > newest.mtimeMs) newest = { path: full, mtimeMs: st.mtimeMs };
          }
        } catch (e2) {}
      }
    };
    walk(root, 0);
    if (!newest) return;
    const idMatch = newest.path.match(/rollout-[\dT-]+-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})_/i);
    const sid = idMatch ? idMatch[1] : '';

    // 2) 标题：session_index 优先（名字干净），否则 state_5.threads.title（清洗）
    let title = '';
    try {
      const idxRaw = readFileSync(join(homedir(), '.codex', 'session_index.jsonl'), 'utf8');
      for (const ln of idxRaw.split('\n')) {
        if (!ln.includes(sid) || !sid) continue;
        try {
          const o = JSON.parse(ln);
          if (o && o.thread_name) title = String(o.thread_name);
        } catch (e) {}
      }
    } catch (e) {}
    if (!title) {
      try {
        const { DatabaseSync } = await import('node:sqlite');
        const db = new DatabaseSync(join(homedir(), '.codex', 'state_5.sqlite'), { readOnly: true });
        try {
          const row = sid ? db.prepare('select title from threads where id = ?').get(sid) : null;
          if (row && row.title) title = cleanThreadTitle(row.title);
        } finally { try { db.close(); } catch (e) {} }
      } catch (e) {}
    }
    if (!title) title = cleanThreadTitle('');

    // 3) 模型：rollout 头部里的 thread_settings
    let model = '';
    try {
      const buf = readFileSync(newest.path).subarray(0, 65536).toString('utf8');
      const mm = buf.match(/"model"\s*:\s*"([^"]+)"/);
      if (mm) model = mm[1];
    } catch (e) {}

    latestThread = { title: title || '', model, id: sid, at: Date.now() };
  } catch (e) {}
}
try { refreshLatestThread(); } catch (e) {}
setInterval(() => { if (clients.size > 0) refreshLatestThread(); }, 4000);
let hookBusyUntil = 0;
const hookLog = [];

function refreshExternal() {
  if (externalBusy) return;
  externalBusy = true;
  let child;
  try {
    child = execFile('powershell.exe', [
      '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', EXTERNAL_PS, '-OutFile', EXTERNAL_TMP,
    ], { windowsHide: true, stdio: 'ignore', timeout: 20000 }, () => {
      externalBusy = false;
      try {
        const next = JSON.parse(readFileSync(EXTERNAL_TMP, 'utf8'));
        const snip = (next.apps || []).map(a => a.snippet || '').join('|');
        // text changed since the last probe → the app is producing output right now
        const agent = (next.apps || []).some(a => a && a.agent === true);
        const thinking = (next.apps || []).some(a => a && (a.thinking === true || a.busy === true));
        if (agent) { externalBusyUntil = Date.now() + 6000; chatgptBusyUntil = externalBusyUntil; }
        else if (thinking) { externalBusyUntil = Date.now() + 5000; chatgptBusyUntil = externalBusyUntil; }
        else if (externalPrevSnip && snip && snip !== externalPrevSnip) { externalBusyUntil = Date.now() + 8000; chatgptBusyUntil = externalBusyUntil; }
        externalPrevSnip = snip;
        externalCache = { at: Date.now(), data: next };
      } catch {}
    });
    child.on('error', () => { externalBusy = false; });
  } catch { externalBusy = false; }
}


/* ---------------- usage / cost（下游只读聚合，实现见 agents.mjs collectUsage） ---------------- */
let usageCache = { at: 0, days: 0, data: null };

function buildUsage(opts) {
  try { return collectUsage(opts || {}); } catch (e) { return { error: String(e.message || e) }; }
}
/* ---------------- http ---------------- */
let dbg = { hidden: null, err: '', at: 0 };
const clients = new Set();
let lastClientAt = Date.now();   // 最后一次有壁纸页面连上的时间
let lastPagePollAt = Date.now(); // 最后一次页面主动轮询（/external）的时间

function sendJson(res, obj) {
  const b = Buffer.from(JSON.stringify(obj));
  res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': b.length });
  res.end(b);
}

/* ---------------- hardware probe (multi-GPU) ---------------- */
let hwCache = { at: 0, data: { cpu: null, gpus: [], ram: null, gpuUse: [], cpuUse: 0 } };
function refreshHardware() {
  const ps = [
    "$ErrorActionPreference='SilentlyContinue'",
    "$o=@{}",
    "$c=Get-CimInstance Win32_Processor | Select-Object -First 1",
    "$o.cpu=@{name=$c.Name;cores=$c.NumberOfCores;threads=$c.NumberOfLogicalProcessors}",
    // CPU load without Get-Counter (it fails inside the service process)
    `$pt=Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'"`,
    "$o.cpuUse=[math]::Round([double]$pt.PercentProcessorTime,0)",
    "$gs=@(Get-CimInstance Win32_VideoController | Where-Object {$_.Name -notmatch 'Microsoft Basic'})",
    "$os=Get-CimInstance Win32_OperatingSystem",
    "$o.ram=@{total=$os.TotalVisibleMemorySize*1024;free=$os.FreePhysicalMemory*1024}",
    // GPU engine rows are per pid+engine; fold them to luid -> engine type, then take the busiest type per luid
    "$tab=@{}",
    "foreach($x in @(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine)){" +
      "if($x.Name -match 'luid_(0x[0-9A-Fa-f]+_0x[0-9A-Fa-f]+)_phys_\\d+_eng_\\d+_engtype_(.*)$'){" +
      "$k=$matches[1]+'|'+$matches[2];if(-not $tab.ContainsKey($k)){$tab[$k]=0.0};$tab[$k]+=[double]$x.UtilizationPercentage}}",
    "$head=@{}",
    "foreach($k in $tab.Keys){$l=$k.Substring(0,$k.IndexOf('|'));$v=[math]::Min(100,[math]::Round($tab[$k],1));" +
      "if(-not $head.ContainsKey($l) -or $head[$l] -lt $v){$head[$l]=$v}}",
    "$ded=@{}",
    "foreach($m in @(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUAdapterMemory)){" +
      "if($m.Name -match 'luid_(0x[0-9A-Fa-f]+_0x[0-9A-Fa-f]+)'){$ded[$matches[1]]=[pscustomobject]@{ded=[double]$m.DedicatedUsage;sh=[double]$m.SharedUsage}}}",
    // nvidia-smi is authoritative for NVIDIA load and for real VRAM (Win32 AdapterRAM saturates at 4 GB)
    "$nv=@()",
    "$nx='C:\\Windows\\System32\\nvidia-smi.exe'",
    "if(Test-Path $nx){foreach($ln in @(& $nx '--query-gpu=name,utilization.gpu,memory.used,memory.total,driver_version' '--format=csv,noheader,nounits' 2>$null)){" +
      "if($ln){$f=$ln -split ',';if($f.Count -ge 4){$nv+=[pscustomobject]@{use=[double]$f[1].Trim();usedMB=[double]$f[2].Trim();totalMB=[double]$f[3].Trim();" +
      "driver=$(if($f.Count -ge 5){$f[4].Trim()}else{''})}}}}}",
    "$o.gpus=@()",
    "$taken=@{}",
    "$ni=0",
    "foreach($g in $gs){$nm=[string]$g.Name;$u=$null;$vm=[double]$g.AdapterRAM;$um=$null;$drv=[string]$g.DriverVersion;",
    "if($nm -match 'NVIDIA' -and $ni -lt $nv.Count){$q=$nv[$ni];$ni++;$u=$q.use;$vm=$q.totalMB*1MB;$um=$q.usedMB*1MB;",
    "if($q.driver){$drv=$q.driver}",
    // claim the luid whose dedicated-memory footprint matches nvidia-smi, so it is not counted as the iGPU
    "$best='';$bd=1e18;foreach($l in $ded.Keys){if($taken.ContainsKey($l)){continue};$d0=$ded[$l].ded;" +
      "if($d0 -le 0){continue};$d1=[math]::Abs($d0-$q.usedMB*1MB);if($d1 -lt $bd){$bd=$d1;$best=$l}}",
    "if(-not $best){foreach($l in $ded.Keys){if(-not $taken.ContainsKey($l) -and $ded[$l].ded -gt 0){$best=$l;break}}}",
    "if($best){$taken[$best]=1}}",
    "$o.gpus+=@{name=$nm;mem=$vm;used=$um;driver=$drv;use=$u}}",
    // idle / non-NVIDIA adapters get the busiest untaken luid first
    "$rest=@($ded.Keys | Where-Object {-not $taken.ContainsKey($_)} | Sort-Object {if($head.ContainsKey($_)){$head[$_]}else{0}} -Descending)",
    "foreach($gp in $o.gpus){if($gp.use -eq $null){if($rest.Count -gt 0){$l=$rest[0];$rest=@($rest | Select-Object -Skip 1);" +
      "$gp.use=[math]::Round([double]$head[$l],1);$gp.gused=$ded[$l].ded+$ded[$l].sh}else{$gp.use=0}}}",
    "$o.gpuUse=@($o.gpus | ForEach-Object {[double]($_.use + 0)})",
    "$o|ConvertTo-Json -Compress -Depth 6"
  ].join('\n');
  const encoded = Buffer.from(ps, 'utf16le').toString('base64');
  execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded], { timeout: 9000, windowsHide: true, maxBuffer: 1024 * 256 }, (err, stdout, stderr) => {
    console.log('[hw] err=' + (err && err.message || 'none') + ' outlen=' + (stdout || '').length + ' stderr=' + String(stderr || '').replace(/\s+/g, ' ').slice(0, 240));
    if (err || !stdout) return;
    try { hwCache = { at: Date.now(), data: JSON.parse(stdout) }; } catch (e) { console.log('[hw] parse fail ' + e.message); }
  });
}

const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');   // the wallpaper wrapper is loaded from file:// (Origin: null)
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const p = decodeURIComponent(url.pathname);

  if (p === '/stats') {
    const u = process.cpuUsage();
    return sendJson(res, {
      cpuMs: (u.user + u.system) / 1000,
      uptimeMs: Math.round(process.uptime() * 1000),
      rssMB: Math.round(process.memoryUsage().rss / 1e6),
      sessions: sessions.size,
      toolLog: toolLog.length,
      clients: clients.size,
      pageHidden: dbg.hidden,
      pageW: dbg.w, pageH: dbg.h2, pageDpr: dbg.dpr, pageFps: dbg.fps, pageVer: dbg.ver,
      pageErr: dbg.err,
      pageMode: dbg.mode, pageAg: dbg.ag,
      pageDbgAt: dbg.at,
    });
  }
  if (p === '/hardware') {
    if (Date.now() - hwCache.at > 5000) refreshHardware();
    return sendJson(res, hwCache.data);
  }
  if (p === '/hook') {
    const finish = (rawBody) => {
      let d = null;
      try { d = JSON.parse(rawBody || '{}'); } catch (e) {}
      if (!d || typeof d !== 'object') d = {};
      const ev = String(d.event || url.searchParams.get('event') || 'unknown').slice(0, 40);
      const tool = String(d.tool || url.searchParams.get('tool') || '').slice(0, 120);
      const now = Date.now();
      lastHook = { event: ev, tool, at: now };
      hookBusyUntil = now + (ev === 'PreToolUse' ? 5000 : (ev === 'Stop' || ev === 'Interrupt' ? 1500 : 3000));
      hookLog.unshift(lastHook);
      if (hookLog.length > 20) hookLog.length = 20;
      console.log('[hook]', ev, tool);
      return sendJson(res, { ok: true });
    };
    if (req.method === 'GET') return finish('');
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 8192) body = body.slice(0, 8192); });
    req.on('end', () => finish(body));
    return;
  }

  if (p === '/debug/state') {
    try {
      const q2 = url.searchParams;
      if (q2.has('h')) dbg.hidden = q2.get('h') === '1';
      if (q2.has('err')) dbg.err = String(q2.get('err')).slice(0, 300);
      if (q2.has('fps')) dbg.fps = Number(q2.get('fps'));
      if (q2.has('ver')) dbg.ver = String(q2.get('ver')).slice(0, 40);
      if (q2.has('w')) { dbg.w = Number(q2.get('w')); dbg.h2 = Number(q2.get('h2')); dbg.dpr = Number(q2.get('dpr')); }
      if (q2.has('mode')) dbg.mode = String(q2.get('mode')).slice(0, 20);
      if (q2.has('ag')) dbg.ag = Number(q2.get('ag'));
      dbg.at = Date.now();
    } catch (e) {}
    return sendJson(res, { ok: true });
  }

  if (p === '/external') {
    lastPagePollAt = Date.now();
    if (Date.now() - externalCache.at > 3000) refreshExternal();
    return sendJson(res, { ...externalCache.data, busy: Date.now() < chatgptBusyUntil, age: Date.now() - externalCache.at });
  }
  if (p === '/media') {
    if (Date.now() - mediaCache.at > 3000) refreshMedia('status');
    return sendJson(res, { ...mediaCache.data, age: Date.now() - mediaCache.at });
  }
  if (p === '/media/action') {
    const act = url.searchParams.get('do') || 'toggle';
    refreshMedia(['toggle', 'next', 'prev'].includes(act) ? act : 'toggle');
    return sendJson(res, { ok: true, action: act });
  }
  if (p === '/usage') {
    const days = Math.min(30, Math.max(1, Number(url.searchParams.get('days')) || 1));
    if (!usageCache.data || usageCache.days !== days || Date.now() - usageCache.at > 5000) {
      usageCache = { at: Date.now(), days, data: buildUsage({ days }) };
    }
    return sendJson(res, usageCache.data);
  }
  if (p === '/state') {
    const st2 = aggregate();
    st2.hook = lastHook; st2.hookLog = hookLog; st2.hookBusyUntil = hookBusyUntil;
    st2.codexThread = latestThread;
    try { st2.agents = collectAgents(); } catch (e) { st2.agents = []; }
    const b = Buffer.from(JSON.stringify(st2));
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': b.length });
    return res.end(b);
  }
  if (p === '/stream') {
    res.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-store', connection: 'keep-alive', 'x-accel-buffering': 'no',
    });
    res.write('retry: 1000\n\n');
    clients.add(res);
    lastClientAt = Date.now();
    try { tick(); } catch (e) {}
    req.on('close', () => clients.delete(res));
    return;
  }
  if (p === '/' || p === '/index.html' || p === '/live' || p === '/live.html' || p === '/wall' || p === '/wall.html') {
    const base = await readFile(join(STATIC_DIR, 'lab.html'), 'utf8');
    const bridge = await readFile(join(ROOT, 'dsh-hud', 'bridge.js'), 'utf8');
    const html = base.replace('</body>', () => `<script>${bridge}</script>\n</body>`);
    const b = Buffer.from(html);
    res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store', 'content-length': b.length });
    return res.end(b);
  }
  if (p.startsWith('/haloflux/') || p.startsWith('/audio/')) {
    const rel = normalize(p.startsWith('/audio/') ? p.slice(1) : p.slice('/haloflux/'.length)).replace(/^(\.\.[/\\])+/, '');
    const fp = join(STATIC_DIR, rel);
    if (!fp.startsWith(STATIC_DIR)) { res.writeHead(403); return res.end('forbidden'); }
    try {
      const b = await readFile(fp);
      res.writeHead(200, { 'content-type': MIME[extname(fp).toLowerCase()] || 'application/octet-stream', 'content-length': b.length, 'cache-control': 'no-cache' });
      return res.end(b);
    } catch { res.writeHead(404); return res.end('not found'); }
  }
  res.writeHead(404); res.end('not found');
});

/* ---------------- poll loop ---------------- */
function tick() {
  /* no HUD connected -> do nothing: saves the per-cycle log stat/decode + collectAgents + JSON */
  if (clients.size === 0) return;
  const files = listSessionFiles();
  const now = Date.now();
  for (const entry of files) {
    try {
      const st = statSync(entry.file);
      if (now - st.mtimeMs > ACTIVE_WINDOW) {
        // stale: only keep if already loaded (stop decoding)
        if (!sessions.has(entry.key)) continue;
        const s = sessions.get(entry.key);
        if (!s || s.consumed !== st.size) continue;
      }
      updateSession(entry);
    } catch { /* skip */ }
  }
  const payload = aggregate();
  payload.hook = lastHook; payload.hookLog = hookLog; payload.hookBusyUntil = hookBusyUntil;
  payload.codexThread = latestThread;
  try {
    payload.agents = collectAgents();
    // 任意外部 agent 活跃 → 光环也加速（不只看窗口探针）
    if ((payload.agents || []).some(a => a && a.active)) externalBusyUntil = Math.max(externalBusyUntil, Date.now() + 6000);

    const wb = ((externalCache.data && externalCache.data.apps) || []).find(a => a && a.name === 'WorkBuddy');
    const row = (payload.agents || []).find(a => a.id === 'workbuddy');
    if (row && wb) {
      row.active = !!wb.busy;
      if (wb.state) row.state = wb.busy ? wb.state : (wb.state === '空闲' ? '空闲' : wb.state);
      row.detail = wb.detail || '';
      row.fromProbe = true;
    }
  } catch (e) { payload.agents = []; }
  const msg = `event: state\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const c of clients) { try { c.write(msg); } catch { clients.delete(c); } }
}

tick();
setInterval(tick, POLL_MS);

/* 看门狗（v1.14 起）：只记录 + 每小时最多一次「干净重启 Lively」
   不再自动 setwp --file reload —— 每次 reload 都会遗弃一个 2~3.5GB 的 WebView2 GPU 进程，
   自动恢复反而在制造故障（社区实测会顶到 OOM 0xE0000008）。 */
let lastHealAt = 0;
setInterval(() => {
  const now = Date.now();
  const pageFresh = now - lastPagePollAt < 300000;
  if (clients.size > 0 && pageFresh) { lastClientAt = now; return; }
  if (now - lastClientAt < 300000) return;
  if (now - lastHealAt < 3600000) {
    console.log('[watchdog] page unhealthy, cooling down (last heal < 60min)');
    return;
  }
  lastHealAt = now; lastClientAt = now; lastPagePollAt = now;
  const LIVELY = 'C:\\Program Files\\Lively Wallpaper\\Lively.exe';
  console.log('[watchdog] page unhealthy -> clean restart Lively');
  try {
    execFile('taskkill', ['/IM', 'Lively.exe', '/F'], { windowsHide: true }, () => {
      setTimeout(() => { try { execFile(LIVELY, [], { windowsHide: true }, () => {}); } catch (e) {} }, 4000);
      setTimeout(() => {
        try { execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(ROOT, 'dsh-hud', 'cleanup-webviews.ps1')], { windowsHide: true }, () => {}); } catch (e) {}
        try { execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(ROOT, 'dsh-hud', 'fix-wallpaper-screen.ps1'), '-Quiet'], { windowsHide: true }, () => {}); } catch (e) {}
      }, 25000);
    });
  } catch (e) {}
}, 60000);

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') { console.log(`port ${PORT} already in use — HUD server is already running`); process.exit(0); }
  throw e;
});

process.on('uncaughtException', (e) => { console.error('[fatal] uncaught:', e && e.stack || e); process.exit(1); });
process.on('unhandledRejection', (e) => { console.error('[warn] unhandled rejection:', e && e.stack || e); });

server.listen(PORT, HOST, () => {
  console.log(`HUD live   http://${HOST}:${PORT}/`);
  console.log(`sessions   ${SESSIONS}`);
  console.log(`static     ${STATIC_DIR}`);
});
