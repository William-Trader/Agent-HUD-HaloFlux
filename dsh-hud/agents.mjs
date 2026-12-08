// 多 Agent 探测器：读取 Codex / WorkBuddy / Claude Code / Kimi Code / GitHub Copilot /
// Grok Build / ZCode / Pi 的本地会话记录，归一成统一结构交给 /state（桥渲染成底部身份条）。
// 只读本机文件，不读登录凭据；状态判定全部基于文件修改时间 + 最后一条事件类型。
// Kimi/Copilot/Grok/ZCode/Pi 五个探针与 CC Switch 的 session_log_sync 走同一条只读链路，
// 不改任何 AI 工具的配置。

import { readdirSync, statSync, openSync, readSync, closeSync, readFileSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { homedir } from 'node:os';

let DatabaseSync = null;
try { ({ DatabaseSync } = await import('node:sqlite')); } catch (e) {}

const HOME = homedir();
const ACTIVE_MS = 45 * 1000;        // 45 秒内有写入算“活跃”（停止后更快安静）
const BUSY_MS = 8 * 1000;           // 真在干活时日志是持续写入的：静默超过 8 秒就是空闲，不是“思考中”
const RECENT_MS = 30 * 60 * 1000;   // 30 分钟内出现过才算“最近用过”

const COLORS = {
  codex: '#10A37F',
  workbuddy: '#4C7DFF',
  claude: '#D97757',
  dsh: '#E8EAEE',
  kimi: '#C084FC',
  copilot: '#F472B6',
  grokbuild: '#FACC15',
  zcode: '#38BDF8',
  pi: '#A1A1AA'
};

/* 日志静默即空闲：事件流最后一条可能是 think/tool，但进程早已停下等输入。
   只有 BUSY_MS 内仍在写入，才允许报“思考/干活/输出”这类忙碌态。 */
function settle(state, agoMs) {
  const s = String(state || '');
  if (agoMs > BUSY_MS && /思考|干活|输出|执行|生成|运行|使用中/.test(s)) return '空闲';
  return state;
}

/* read + JSON.parse a log tail only when the file actually changed (mtime+size):
   idle agents stop re-parsing hundreds of KB every poll */
const _recCache = new Map();
function readRecs(file, bytes = 256 * 1024) {
  let st; try { st = statSync(file); } catch (e) { return []; }
  const hit = _recCache.get(file);
  if (hit && hit.mt === st.mtimeMs && hit.sz === st.size) return hit.recs;
  const recs = parseLines(tailLines(file, bytes));
  _recCache.set(file, { mt: st.mtimeMs, sz: st.size, recs });
  if (_recCache.size > 48) _recCache.clear();
  return recs;
}

function tailLines(file, bytes = 256 * 1024) {  let fd = null;
  try {
    const st = statSync(file);
    const start = Math.max(0, st.size - bytes);
    const len = st.size - start;
    const buf = Buffer.alloc(len);
    fd = openSync(file, 'r');
    readSync(fd, buf, 0, len, start);
    return buf.toString('utf8').split('\n').filter(Boolean);
  } catch (e) {
    return [];
  } finally {
    if (fd !== null) { try { closeSync(fd); } catch (e) {} }
  }
}

function parseLines(lines) {
  const out = [];
  for (const l of lines) {
    if (!l.trim()) continue;
    try { out.push(JSON.parse(l)); } catch (e) { /* 半行跳过 */ }
  }
  return out;
}

// 在目录里找最近修改的匹配文件（限制深度/数量，避免扫描爆炸）
function newestFile(dir, match, maxDepth = 5, limit = 400) {
  let best = null, seen = 0;
  const walk = (d, depth) => {
    if (depth > maxDepth || seen > limit) return;
    let entries;
    try { entries = readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const e of entries) {
      if (seen++ > limit) return;
      const p = join(d, e.name);
      if (e.isDirectory()) { walk(p, depth + 1); continue; }
      if (!match(e.name)) continue;
      try {
        const m = statSync(p).mtimeMs;
        if (!best || m > best.mtimeMs) best = { path: p, mtimeMs: m };
      } catch (e2) {}
    }
  };
  if (dir) walk(dir, 0);
  return best;
}

// 固定两层目录扫描：只看 root/<子目录>/*.jsonl，不递归更深的子树。
// WorkBuddy 的 projects/ 有 150+ 工作区目录、每个会话目录下还有 tool-results 子树
//（成百个 txt），通用 newestFile 的条目预算(400)会被它们耗尽，扫不到最新会话。
function newestShallowJsonl(root, maxSub = 800) {
  let best = null, subs;
  try { subs = readdirSync(root, { withFileTypes: true }); } catch (e) { return null; }
  let n = 0;
  for (const s of subs) {
    if (!s.isDirectory()) continue;
    if (++n > maxSub) break;
    let files;
    try { files = readdirSync(join(root, s.name), { withFileTypes: true }); } catch (e) { continue; }
    for (const f of files) {
      if (!f.isFile() || !f.name.endsWith('.jsonl')) continue;
      const p = join(root, s.name, f.name);
      try {
        const m = statSync(p).mtimeMs;
        if (!best || m > best.mtimeMs) best = { path: p, mtimeMs: m };
      } catch (e2) {}
    }
  }
  return best;
}

function asText(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map((x) => (x && typeof x === 'object' ? (x.text || x.content || '') : x)).join(' ');
  if (typeof v === 'object') return v.text || v.content || v.message || '';
  return String(v);
}

function shortText(s, n = 46) {
  const v = asText(s).replace(/\s+/g, ' ').trim();
  return v.length > n ? v.slice(0, n - 1) + '…' : v;
}


/* Codex 会话元信息：模型名（rollout 里的 thread_settings）+ 线程标题（session_index.jsonl） */
let CODEX_META_CACHE = { at: 0, path: '', model: '', title: '' };
function codexMeta(rolloutPath, now) {
  if (CODEX_META_CACHE.path === rolloutPath && now - CODEX_META_CACHE.at < 5000) return CODEX_META_CACHE;
  let model = '', title = '';
  try {
    const fd = openSync(rolloutPath, 'r');
    const buf = Buffer.alloc(65536);
    const n = readSync(fd, buf, 0, buf.length, 0);
    closeSync(fd);
    const head = buf.subarray(0, n).toString('utf8');
    const mm = head.match(/"model"\s*:\s*"([^"]+)"/);
    if (mm) model = mm[1];
  } catch (e) {}
  try {
    const idx = readFileSync(join(HOME, '.codex', 'session_index.jsonl'), 'utf8');
    const lines = idx.split('\n').filter(Boolean);
    let best = null;
    for (const ln of lines) {
      try {
        const o = JSON.parse(ln);
        if (!o || !o.thread_name) continue;
        const ts = Date.parse(o.updated_at || '') || 0;
        if (!best || ts > best.ts) best = { ts, name: o.thread_name };
      } catch (e2) {}
    }
    if (best) title = shortText(best.name, 44);
  } catch (e) {}
  CODEX_META_CACHE = { at: now, path: rolloutPath, model, title };
  return CODEX_META_CACHE;
}

function probeCodex(now) {
  const root = join(HOME, '.codex', 'sessions');
  const f = newestFile(root, (n) => n.startsWith('rollout-') && n.endsWith('.jsonl'), 5, 4000);
  if (!f) return { id: 'codex', name: 'Codex', color: COLORS.codex, state: '未运行', detail: '', active: false, at: 0 };
  const ago = now - f.mtimeMs;
  if (ago > RECENT_MS) return { id: 'codex', name: 'Codex', color: COLORS.codex, state: '未运行', detail: '', active: false, at: f.mtimeMs };
  const recs = readRecs(f.path);
  let state = '空闲', detail = '', at = f.mtimeMs;
  for (let i = recs.length - 1; i >= 0; i--) {
    const r = recs[i], p = r.payload || {};
    const ts = r.timestamp ? Date.parse(r.timestamp) : 0;
    if (ts && !at) at = ts;
    if (r.type === 'event_msg') {
      if (p.type === 'task_complete') { state = '空闲'; detail = shortText(p.last_agent_message || ''); break; }
      if (p.type === 'task_started') { state = '思考'; detail = '开始处理任务'; break; }
      if (p.type === 'token_count') { state = '输出'; detail = '正在生成'; break; }
      if (p.type === 'agent_message') { state = '输出'; detail = shortText(p.message || ''); break; }
    }
    if (r.type === 'response_item' && (p.type === 'function_call' || p.type === 'custom_tool_call' || p.type === 'tool_call')) {
      state = '干活'; detail = shortText(p.name || p.tool || ''); break;
    }
  }
  const active = ago < ACTIVE_MS;
  const meta = codexMeta(f.path, now);
  const model = meta.model || '';
  const title = meta.title || '';
  if (!active) state = '空闲';
  let cTurns = 0, cSteps = 0;
  for (const r of recs) { const p = r.payload || {};
    if (r.type === 'event_msg' && p.type === 'task_started') cTurns++;
    else if (r.type === 'response_item' && (p.type === 'function_call' || p.type === 'custom_tool_call' || p.type === 'tool_call')) cSteps++;
  }
  return { id: 'codex', name: 'Codex', color: COLORS.codex, state: settle(state, ago), detail, active, at, model, title, turn: cTurns, steps: cSteps };
}

/* ---------------- WorkBuddy ----------------
 * 记录格式（追加式 JSONL）：~/.workbuddy/projects/<workspace>/<sessionId>.jsonl
 * 事件类型：session-meta / message(user|assistant) / reasoning / function_call /
 *           function_call_result / credit-usage / ai-title / file-history-snapshot
 * 元数据在 ~/.workbuddy/workbuddy.db（sqlite，sessions 表有 status 列）。
 */

/* WorkBuddy 会话元信息：workbuddy.db 的 sessions 表（title / custom_title / model / last_activity_at） */
let WB_CACHE = { at: 0, data: null };
function workbuddySession(now) {
  if (WB_CACHE.data && now - WB_CACHE.at < 5000) return WB_CACHE.data;
  let data = null;
  try {
    if (DatabaseSync) {
      const dbPath = join(HOME, '.workbuddy', 'workbuddy.db');
      const db = new DatabaseSync(dbPath, { readOnly: true });
      try {
        let row = null;
        const activeFile = newestFile(join(HOME, '.workbuddy', 'sessions'), (n) => n.endsWith('.json'), 2);
        if (activeFile) {
          try {
            const j = JSON.parse(readFileSync(activeFile.path, 'utf8'));
            if (j && j.sessionId) row = db.prepare('select id,title,custom_title,model,last_activity_at from sessions where id = ?').get(j.sessionId);
          } catch (e2) {}
        }
        if (!row) row = db.prepare('select id,title,custom_title,model,last_activity_at from sessions order by last_activity_at desc limit 1').get();
        if (row) data = { title: (row.custom_title || row.title || ''), model: row.model || '', id: row.id, lastActivity: Number(row.last_activity_at) || 0 };
      } finally { try { db.close(); } catch (e) {} }
    }
  } catch (e) {}
  WB_CACHE = { at: now, data };
  return data;
}
function probeWorkBuddy(now) {
  const root = join(HOME, '.workbuddy', 'projects');
  const f = newestShallowJsonl(root);
  if (!f) return { id: 'workbuddy', name: 'WorkBuddy', color: COLORS.workbuddy, state: '未运行', detail: '', active: false, at: 0 };
  const ago = now - f.mtimeMs;
  if (ago > RECENT_MS) return { id: 'workbuddy', name: 'WorkBuddy', color: COLORS.workbuddy, state: '未运行', detail: '', active: false, at: f.mtimeMs };

  const recs = readRecs(f.path, 512 * 1024);
  let state = '空闲', detail = '', lastAt = f.mtimeMs, lastTs = 0;
  for (let i = recs.length - 1; i >= 0; i--) {
    const r = recs[i];
    if (!r || typeof r !== 'object') continue;
    if (r.timestamp) lastTs = Math.max(lastTs, r.timestamp);
    const type = r.type || '';
    if (type === 'file-history-snapshot' || type === 'session-meta') continue;
    if (type === 'reasoning') { state = '思考'; detail = '深度思考中'; break; }
    if (type === 'function_call') { state = '干活'; detail = String(r.name || '工具调用'); break; }
    if (type === 'function_call_result') { state = '干活'; detail = String(r.name || '工具返回'); break; }
    if (type === 'message') {
      const txt = asText(r.content);
      if (r.role === 'assistant') { state = '输出'; detail = shortText(txt); }
      else if (r.role === 'user') { state = '思考'; detail = shortText(txt) || '等待回复'; }
      if (detail) break;
    }
    if (type === 'ai-title' && r.aiTitle) { detail = shortText(r.aiTitle); break; }
  }
  // 最后一条事件的时间比文件 mtime 更可信
  if (lastTs) lastAt = Math.max(lastAt, lastTs);
  const active = (now - lastAt) < ACTIVE_MS && (now - f.mtimeMs) < ACTIVE_MS;
  if (!active) state = '空闲';
  const meta = workbuddySession(now);
  if (meta && meta.title) detail = shortText(meta.title, 44);
  let wTurns = 0, wSteps = 0;
  for (const r of recs) { const t = r.type;
    if (t === 'message' && r.role === 'user') wTurns++;
    else if (t === 'function_call') wSteps++;
  }
  return {
    id: 'workbuddy', name: 'WorkBuddy', color: COLORS.workbuddy, state, detail, active, at: lastAt,
    model: (meta && meta.model) || '', title: (meta && meta.title) || '', turn: wTurns, steps: wSteps
  };
}

/* ---------------- Claude Code ---------------- */
function probeClaude(now) {
  const root = join(HOME, '.claude', 'projects');
  const f = newestFile(root, (n) => n.endsWith('.jsonl'), 2, 4000);
  if (!f) return { id: 'claude', name: 'Claude Code', color: COLORS.claude, state: '未安装', detail: '', active: false, at: 0 };
  const ago = now - f.mtimeMs;
  if (ago > RECENT_MS) return { id: 'claude', name: 'Claude Code', color: COLORS.claude, state: '未运行', detail: '', active: false, at: f.mtimeMs };
  const recs = readRecs(f.path);
  let state = '空闲', detail = '';
  for (let i = recs.length - 1; i >= 0; i--) {
    const r = recs[i];
    const m = r.message || {};
    const txt = Array.isArray(m.content)
      ? (m.content.find((c) => c && c.text) || {}).text
      : m.content;
    if (r.type === 'assistant') {
      const tool = Array.isArray(m.content) ? m.content.find((c) => c && c.type === 'tool_use') : null;
      if (tool) { state = '干活'; detail = shortText(tool.name || ''); }
      else { state = '输出'; detail = shortText(txt || ''); }
      break;
    }
    if (r.type === 'user') { state = '思考'; detail = '等待回复'; break; }
  }
  const active = ago < ACTIVE_MS;
  if (!active) state = '空闲';
  let clTurns = 0, clSteps = 0;
  for (const r of recs) {
    if (r.type === 'user') clTurns++;
    else if (r.type === 'assistant') { const m = r.message || {}; if (Array.isArray(m.content)) for (const c of m.content) if (c && c.type === 'tool_use') clSteps++; }
  }
  return { id: 'claude', name: 'Claude Code', color: COLORS.claude, state: settle(state, ago), detail, active, at: f.mtimeMs, turn: clTurns, steps: clSteps };
}

/* ---------------- Kimi Code ----------------
 * 会话日志：~/.kimi-code/sessions/<workdir>/<session-id>/agents/<main|agent-N>/wire.jsonl
 * 关键事件：turn.prompt（用户输入，input 数组）/ context.append_message（message.role
 *           user|assistant，assistant 可能带 toolCalls）/ context.append_loop_event
 *           （event.part.type think|text|tool*，step.begin 等结构事件跳过）/
 *           turn.ended（replyModel.model）/ prompt.completed|aborted / turn.cancel
 * 会话元信息：同会话目录 state.json（title / lastPrompt / archived）。
 */
function kimiMeta(wirePath) {
  try {
    const sessionDir = dirname(dirname(dirname(wirePath)));
    const j = JSON.parse(readFileSync(join(sessionDir, 'state.json'), 'utf8'));
    if (j && j.title) return shortText(j.title, 44);
  } catch (e) {}
  return '';
}

function probeKimi(now) {
  const base = { id: 'kimi', name: 'Kimi Code', color: COLORS.kimi };
  const root = join(HOME, '.kimi-code', 'sessions');
  const f = newestFile(root, (n) => n === 'wire.jsonl', 5, 4000);
  if (!f) return { ...base, state: '未安装', detail: '', active: false, at: 0 };
  const ago = now - f.mtimeMs;
  if (ago > RECENT_MS) return { ...base, state: '未运行', detail: '', active: false, at: f.mtimeMs };
  const recs = readRecs(f.path, 512 * 1024);
  let model = '';
  for (let i = recs.length - 1; i >= 0; i--) {
    const r = recs[i];
    if (r && r.type === 'turn.ended' && r.replyModel && r.replyModel.model) { model = String(r.replyModel.model); break; }
  }
  let state = '空闲', detail = '';
  for (let i = recs.length - 1; i >= 0; i--) {
    const r = recs[i];
    if (!r || typeof r !== 'object') continue;
    const t = r.type || '';
    if (t === 'turn.prompt') { state = '思考'; detail = shortText(r.input) || '等待回复'; break; }
    if (t === 'context.append_message') {
      const m = r.message || {};
      if (m.role === 'assistant') {
        const tc = Array.isArray(m.toolCalls) ? m.toolCalls[0] : null;
        if (tc) { state = '干活'; detail = shortText(tc.name || (tc.function && tc.function.name) || '工具调用'); }
        else { state = '输出'; detail = shortText(asText(m.content)); }
      } else { state = '思考'; detail = shortText(asText(m.content)) || '等待回复'; }
      break;
    }
    if (t === 'context.append_loop_event') {
      const part = (r.event || {}).part || {};
      const pt = String(part.type || '');
      if (pt === 'think') { state = '思考'; detail = '深度思考中'; break; }
      if (pt.indexOf('tool') >= 0) { state = '干活'; detail = shortText(part.name || part.toolName || '工具调用'); break; }
      if (pt === 'text') { state = '输出'; detail = shortText(part.text || ''); break; }
      continue;
    }
    if (t === 'turn.ended') { state = '空闲'; detail = '本轮结束'; break; }
    if (t === 'prompt.completed') { state = '空闲'; detail = '本轮完成'; break; }
    if (t === 'prompt.aborted' || t === 'turn.cancel') { state = '空闲'; detail = '已取消'; break; }
  }
  const active = ago < ACTIVE_MS;
  if (!active) state = '空闲';
  let kTurns = 0, kMsgTool = 0, kLoopTool = 0;
  for (const r of recs) { const t = r.type;
    if (t === 'turn.prompt') kTurns++;
    else if (t === 'context.append_message') { const m = r.message || {}; if (m.role === 'assistant' && Array.isArray(m.toolCalls)) kMsgTool += m.toolCalls.length; }
    else if (t === 'context.append_loop_event') { const pt = String((((r.event || {}).part) || {}).type || ''); if (pt.indexOf('tool') >= 0 && pt.indexOf('begin') >= 0) kLoopTool++; }
  }
  const kSteps = Math.max(kMsgTool, kLoopTool);
  return { ...base, state: settle(state, ago), detail, active, at: f.mtimeMs, model, title: kimiMeta(f.path), turn: kTurns, steps: kSteps };
}

/* ---------------- GitHub Copilot ----------------
 * 会话日志：~/.copilot/session-state/<sessionId>/events.jsonl
 * 关键事件：user.message / assistant.message（含 model、content）/
 *           assistant.turn_start|turn_end / tool.execution_start|complete（含 toolName、model）/
 *           session.start（selectedModel）/ session.model_change（newModel）/
 *           session.usage_record（usage.model）/ session.shutdown；
 *           hook.* / permission.* / system.* 等为过程事件，跳过继续回看。
 */
function modelTail(s) {
  const v = String(s || '').trim();
  const i = v.lastIndexOf('/');
  const tail = (i >= 0 ? v.slice(i + 1) : v).trim();
  return tail.length >= 3 ? tail : v;
}

function probeCopilot(now) {
  const base = { id: 'copilot', name: 'GitHub Copilot', color: COLORS.copilot };
  const root = join(HOME, '.copilot', 'session-state');
  const f = newestFile(root, (n) => n === 'events.jsonl', 2, 4000);
  if (!f) return { ...base, state: '未安装', detail: '', active: false, at: 0 };
  const ago = now - f.mtimeMs;
  if (ago > RECENT_MS) return { ...base, state: '未运行', detail: '', active: false, at: f.mtimeMs };
  const recs = readRecs(f.path, 512 * 1024);
  let model = '';
  for (let i = recs.length - 1; i >= 0 && !model; i--) {
    const r = recs[i], d = (r && r.data) || {}, t = (r && r.type) || '';
    if (t === 'session.model_change' && d.newModel) model = modelTail(d.newModel);
    else if (t === 'session.usage_record' && d.usage && d.usage.model) model = modelTail(d.usage.model);
    else if ((t === 'assistant.message' || t === 'tool.execution_start') && d.model) model = modelTail(d.model);
    else if (t === 'session.start' && d.selectedModel) model = modelTail(d.selectedModel);
  }
  let state = '空闲', detail = '';
  for (let i = recs.length - 1; i >= 0; i--) {
    const r = recs[i];
    if (!r || typeof r !== 'object') continue;
    const d = r.data || {}, t = r.type || '';
    if (t === 'user.message') { state = '思考'; detail = shortText(d.content) || '等待回复'; break; }
    if (t === 'tool.execution_start') { state = '干活'; detail = shortText(d.toolName || d.toolTitle || '工具调用'); break; }
    if (t === 'tool.execution_complete') { state = '干活'; detail = '工具返回'; break; }
    if (t === 'assistant.message') { state = '输出'; detail = shortText(asText(d.content)); break; }
    if (t === 'assistant.turn_start') { state = '思考'; detail = '生成回复中'; break; }
    if (t === 'assistant.turn_end') { state = '空闲'; detail = '本轮结束'; break; }
    if (t === 'session.shutdown') { state = '空闲'; detail = '会话已结束'; break; }
  }
  const active = ago < ACTIVE_MS;
  if (!active) state = '空闲';
  let cpTurns = 0, cpSteps = 0;
  for (const r of recs) { const t = r.type;
    if (t === 'user.message') cpTurns++;
    else if (t === 'tool.execution_start') cpSteps++;
  }
  return { ...base, state: settle(state, ago), detail, active, at: f.mtimeMs, model, turn: cpTurns, steps: cpSteps };
}

/* ---------------- Grok Build（xAI 终端编程助手） ----------------
 * 会话目录：~/.grok/sessions/<项目>\<sessionId>\
 *   events.jsonl：turn_started（含 model_id）/ loop_started / phase_changed（waiting_for_model 等）
 *   chat_history.jsonl：system / user / assistant 消息（content 数组，形态类似 Claude Code）
 *   summary.json：current_model_id / last_active_at（无标题）
 * 注意：user 消息里混有 <user_info>/<system-reminder> 等注入上下文，需识别跳过。
 */
function probeGrok(now) {
  const base = { id: 'grokbuild', name: 'Grok Build', color: COLORS.grokbuild };
  const root = join(HOME, '.grok', 'sessions');
  const f = newestFile(root, (n) => n === 'events.jsonl', 3, 4000);
  if (!f) return { ...base, state: '未安装', detail: '', active: false, at: 0 };
  const dir = dirname(f.path);
  let at = f.mtimeMs;
  for (const n of ['chat_history.jsonl', 'updates.jsonl', 'summary.json']) {
    try { const m = statSync(join(dir, n)).mtimeMs; if (m > at) at = m; } catch (e) {}
  }
  const ago = now - at;
  if (ago > RECENT_MS) return { ...base, state: '未运行', detail: '', active: false, at };
  let model = '';
  try {
    const recs = readRecs(f.path, 128 * 1024);
    for (let i = recs.length - 1; i >= 0; i--) {
      const r = recs[i];
      if (r && r.type === 'turn_started' && r.model_id) { model = String(r.model_id); break; }
    }
  } catch (e) {}
  let state = '空闲', detail = '';
  try {
    const recs = readRecs(join(dir, 'chat_history.jsonl'), 512 * 1024);
    for (let i = recs.length - 1; i >= 0; i--) {
      const r = recs[i];
      if (!r || typeof r !== 'object') continue;
      if (r.type === 'system') continue;
      const content = Array.isArray(r.content) ? r.content : [];
      const txt = shortText((content.find((c) => c && c.text) || {}).text || '');
      if (r.type === 'assistant') {
        const tool = content.find((c) => c && (c.type === 'tool_use' || c.type === 'tool_call' || c.type === 'function_call'));
        if (tool) { state = '干活'; detail = shortText(tool.name || ''); }
        else { state = '输出'; detail = txt; }
        break;
      }
      if (r.type === 'user') {
        if (txt && !/^<(user_info|system-reminder|rules|current_datetime)/.test(txt)) { state = '思考'; detail = txt; }
        else { state = '思考'; detail = '等待回复'; }
        break;
      }
    }
  } catch (e) {}
  if (!detail) {
    // chat_history 无可读消息时，用 events.jsonl 的阶段事件兜底
    try {
      const recs = readRecs(f.path, 128 * 1024);
      for (let i = recs.length - 1; i >= 0; i--) {
        const r = recs[i];
        if (!r || typeof r !== 'object') continue;
        if (r.type === 'phase_changed') {
          const ph = String(r.phase || '');
          if (/wait/.test(ph)) { state = '思考'; detail = '等待模型响应'; }
          else if (/tool|running|exec/.test(ph)) { state = '干活'; detail = ph; }
          else if (/end|finish|complete/.test(ph)) { state = '空闲'; detail = '本轮结束'; }
          break;
        }
        if (r.type === 'turn_started') { state = '思考'; detail = '开始新回合'; break; }
      }
    } catch (e) {}
  }
  const active = (now - at) < ACTIVE_MS;
  if (!active) state = '空闲';
  let gTurns = 0, gSteps = 0;
  try { const evr = readRecs(f.path, 128 * 1024); for (const r of evr) if (r && r.type === 'turn_started') gTurns++; } catch (e) {}
  try { const chr = readRecs(join(dir, 'chat_history.jsonl'), 512 * 1024); for (const r of chr) { if (r && r.type === 'assistant' && Array.isArray(r.content)) for (const c of r.content) if (c && (c.type === 'tool_use' || c.type === 'tool_call' || c.type === 'function_call')) gSteps++; } } catch (e) {}
  return { ...base, state: settle(state, now - at), detail, active, at, model, turn: gTurns, steps: gSteps };
}

/* ---------------- ZCode ----------------
 * 数据在 SQLite：~/.zcode/cli/db/db.sqlite
 *   session(id, title, time_updated, time_deleted) — time_deleted 为 NULL 表示未删除
 *   message(id, session_id, data{role}, time_created) — data 为 JSON 字符串
 *   part(message_id, data{type: tool|text|reasoning|step-*}, sequence)
 *   model_usage(session_id, model_id) — 每次模型请求一行
 */
function probeZCode(now) {
  const base = { id: 'zcode', name: 'ZCode', color: COLORS.zcode };
  if (!DatabaseSync) return { ...base, state: '未安装', detail: '', active: false, at: 0 };
  try {
    const db = new DatabaseSync(join(HOME, '.zcode', 'cli', 'db', 'db.sqlite'), { readOnly: true });
    try {
      const row = db.prepare('select id, title, time_updated from session where (time_deleted is null or time_deleted = 0) order by time_updated desc limit 1').get();
      if (!row) return { ...base, state: '未运行', detail: '', active: false, at: 0 };
      const sid = row.id;
      let model = '';
      try {
        const mu = db.prepare("select model_id from model_usage where session_id = ? and model_id is not null and model_id != '' order by rowid desc limit 1").get(sid);
        if (mu && mu.model_id) model = String(mu.model_id);
      } catch (e) {}
      let state = '空闲', detail = '', at = Number(row.time_updated) || 0;
      let last = null;
      try {
        last = db.prepare('select id, data, time_created from message where session_id = ? order by time_created desc limit 1').get(sid);
        if (last) at = Math.max(at, Number(last.time_created) || 0);
      } catch (e) {}
      if (now - at > RECENT_MS) return { ...base, state: '未运行', detail: '', active: false, at };
      if (last) {
        const mj = JSON.parse(last.data || '{}');
        if (mj.role === 'user') { state = '思考'; detail = '等待回复'; }
        else if (mj.role === 'assistant') {
          state = '输出';
          try {
            const p = db.prepare('select data from part where message_id = ? order by sequence desc limit 1').get(last.id);
            if (p) {
              const pj = JSON.parse(p.data || '{}');
              const pt = String(pj.type || '');
              if (pt === 'tool') { state = '干活'; detail = shortText(pj.toolName || pj.name || '工具调用'); }
              else if (pt === 'reasoning') { state = '思考'; detail = '深度思考中'; }
              else if (pt === 'step-start') { state = '思考'; detail = '生成回复中'; }
              // text / step-finish / timeline → 保持默认“输出”
            }
          } catch (e2) {}
        }
      }
      const active = (now - at) < ACTIVE_MS;
      if (!active) state = '空闲';
      let zTurns = 0, zSteps = 0;
      try { const r1 = db.prepare('select count(*) as n from message where session_id = ? and data like ?').get(sid, '%"role":"user"%'); zTurns = (r1 && Number(r1.n)) || 0; } catch (e) {}
      try { const r2 = db.prepare('select count(*) as n from model_usage where session_id = ?').get(sid); zSteps = (r2 && Number(r2.n)) || 0; } catch (e) {}
      return { ...base, state: settle(state, now - at), detail, active, at, model, title: row.title ? shortText(row.title, 44) : '', turn: zTurns, steps: zSteps };
    } finally { try { db.close(); } catch (e) {} }
  } catch (e) {
    return { ...base, state: '未运行', detail: '', active: false, at: 0 };
  }
}

/* ---------------- Pi ----------------
 * ~/.pi/agent 目前只有模型/鉴权配置（models.json、settings.json），尚无会话日志；
 * CC Switch 侧也只登记了 pi:child-cutoff 标记。待 Pi 开始写 *.jsonl 会话文件后，
 * 本探针会按写入时间自动显示（当前显示未运行）。
 */
function probePi(now) {
  const base = { id: 'pi', name: 'Pi', color: COLORS.pi };
  const f = newestFile(join(HOME, '.pi'), (n) => n.endsWith('.jsonl'), 3, 4000);
  if (!f) return { ...base, state: '未运行', detail: '', active: false, at: 0 };
  const ago = now - f.mtimeMs;
  if (ago > RECENT_MS) return { ...base, state: '未运行', detail: '', active: false, at: f.mtimeMs };
  const active = ago < ACTIVE_MS;
  const busy = ago < BUSY_MS;
  return { ...base, state: busy ? '干活' : '空闲', detail: busy ? '会话写入中' : '', active, at: f.mtimeMs };
}

let cache = { at: 0, data: [] };

/* activity-aware polling schedule: each agent is re-probed on its own cadence.
   Busy agents refresh ~1s (near-realtime), idle ~4s, dormant ~15s — the many idle
   agents stop hammering the disk, while live ones stay responsive. */
const _pcache = new Map();
function _ttlFor(a) {
  const st = String((a && a.state) || '');
  if (/干活|思考|输出|执行|生成|运行|使用中/.test(st)) return 900;
  if (/未运行|未安装|无数据|离线/.test(st)) return 15000;
  return 4000;
}
const PROBE_SCHEDULE = [
  ['codex', probeCodex], ['workbuddy', probeWorkBuddy], ['claude', probeClaude], ['kimi', probeKimi],
  ['copilot', probeCopilot], ['grokbuild', probeGrok], ['zcode', probeZCode], ['pi', probePi]
];
export function collectAgents(force = false) {
  const now = Date.now();
  if (!force && now - cache.at < 400) return cache.data;   // coarse guard against burst calls
  const list = [];
  for (let i = 0; i < PROBE_SCHEDULE.length; i++) {
    const id = PROBE_SCHEDULE[i][0], fn = PROBE_SCHEDULE[i][1];
    const hit = _pcache.get(id);
    if (!force && hit && now < hit.nextAt) { list.push(hit.a); continue; }
    let ag = null;
    try { ag = fn(now); } catch (e) { ag = hit && hit.a; }
    if (ag) { _pcache.set(id, { a: ag, nextAt: now + _ttlFor(ag) }); list.push(ag); }
    else if (hit) { list.push(hit.a); }
  }
  /* a worker is "active" only when its shown state is a busy state and it is not
     dormant — removes the "idle but active" mismatch across the whole chain */
  for (const ag of list) {
    if (!ag) continue;
    const st = String(ag.state || '');
    ag.active = /干活|思考|输出|执行|生成|运行|使用中/.test(st) && !/未运行|未安装|无数据|离线/.test(st);
  }
  cache = { at: now, data: list };
  return list;
}

// ---------------- 用量/费用聚合（下游只读，不改任何上层配置） ----------------
// 数据源（全部本机日志/数据库，只读）：
//   claude   ~/.claude/projects 各会话 jsonl     assistant 行 message.usage（input_tokens 不含缓存）
//   codex    ~/.codex/sessions 各 rollout jsonl  token_usage_record 事件 payload.usage（每响应增量，input 含 cached 做差）
//   zcode    ~/.zcode/cli/db/db.sqlite           model_usage 表（每请求一行，started_at 毫秒时间戳）
//   copilot  ~/.copilot/session-state 各 events.jsonl  session.usage_record 事件（inputTokens 含缓存，做差）
//   kimi     ~/.kimi-code/sessions 各 wire.jsonl usage.record 事件（usageScope=turn，字段即规范结构）
// 计价：CC Switch 库 model_pricing 表（USD/百万 token，只读查表）；未收录模型按 $0 计并经 unpricedModels 上报。
// workbuddy（新格式只有 context-usage，无计费 token）/ grok / pi 日志无计费数据，未纳入。
const PRICING_CACHE = { at: 0, map: null };
function pricingMap() {
  const now = Date.now();
  if (PRICING_CACHE.map && now - PRICING_CACHE.at < 60000) return PRICING_CACHE.map;
  const map = new Map();
  if (DatabaseSync) {
    try {
      const db = new DatabaseSync(join(HOME, '.cc-switch', 'cc-switch.db'), { readOnly: true });
      try {
        const rows = db.prepare('select model_id, input_cost_per_million, output_cost_per_million, cache_read_cost_per_million, cache_creation_cost_per_million from model_pricing').all();
        for (const r of rows) {
          map.set(String(r.model_id).toLowerCase(), {
            i: Number(r.input_cost_per_million) || 0,
            o: Number(r.output_cost_per_million) || 0,
            cr: Number(r.cache_read_cost_per_million) || 0,
            cw: Number(r.cache_creation_cost_per_million) || 0,
          });
        }
      } finally { try { db.close(); } catch (e) {} }
    } catch (e) {}
  }
  PRICING_CACHE.map = map;
  PRICING_CACHE.at = now;
  return map;
}

// 模型名归一后查价：兼容 custom-local: 前缀、网关名/模型名、local/ 前缀、裸名等日志写法。
function priceFor(raw) {
  const map = pricingMap();
  if (!map.size || !raw) return null;
  const s = String(raw).trim().replace(/^custom-local:/i, '');
  const cands = [s];
  const slash = s.lastIndexOf('/');
  if (slash >= 0 && slash < s.length - 1) cands.push(s.slice(slash + 1));
  for (const c of cands) {
    const hit = map.get(c.toLowerCase());
    if (hit) return hit;
  }
  return null;
}

// 收集时间窗内修改过的匹配文件（mtime 只作粗筛，行内再按事件时间戳精筛；每源最多 maxFiles 个）。
function recentFiles(dir, match, maxDepth, sinceMs, maxFiles = 6) {
  const out = [];
  const walk = (d, depth) => {
    if (out.length >= maxFiles * 4) return;
    let entries;
    try { entries = readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const e of entries) {
      if (out.length >= maxFiles * 4) return;
      const p = join(d, e.name);
      if (e.isDirectory()) { if (depth < maxDepth) walk(p, depth + 1); continue; }
      if (!match(e.name)) continue;
      try {
        const m = statSync(p).mtimeMs;
        if (m >= sinceMs) out.push({ path: p, mtimeMs: m });
      } catch (e2) {}
    }
  };
  if (dir) walk(dir, 0);
  out.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return out.slice(0, maxFiles);
}

function eachTailLine(file, bytes, cb) {
  try {
    for (const l of parseLines(tailLines(file, bytes))) {
      if (l && typeof l === 'object') cb(l);
    }
  } catch (e) {}
}

const isoToMs = (s) => { const t = Date.parse(String(s || '')); return Number.isFinite(t) ? t : 0; };
const round4 = (x) => Math.round((Number(x) || 0) * 10000) / 10000;

const USAGE_META = {
  claude: { name: 'Claude Code', color: COLORS.claude },
  codex: { name: 'Codex', color: COLORS.codex },
  zcode: { name: 'ZCode', color: COLORS.zcode },
  copilot: { name: 'Copilot', color: COLORS.copilot },
  kimi: { name: 'Kimi Code', color: COLORS.kimi },
};

// opts.days：统计窗口（天，1=今天，最大 30）。渲染见 bridge.js paintUsage。
export function collectUsage(opts = {}) {
  const days = Math.min(30, Math.max(1, Math.floor(Number(opts.days) || 1)));
  const d0 = new Date();
  d0.setHours(0, 0, 0, 0);
  const since = d0.getTime() - (days - 1) * 86400000;
  const dateStr = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date(since));

  const agents = new Map();
  const unpriced = new Set();
  // t 为规范 token 结构：i=非缓存输入 o=输出 cr=缓存读 cw=缓存写（各源语义差异已在读取处归一）
  const add = (agentId, model, t) => {
    if (!t) return;
    const i = Number(t.i) || 0, o = Number(t.o) || 0, cr = Number(t.cr) || 0, cw = Number(t.cw) || 0;
    if (!i && !o && !cr && !cw) return;
    let a = agents.get(agentId);
    if (!a) {
      const m = USAGE_META[agentId] || { name: agentId, color: '#8d939c' };
      a = { id: agentId, name: m.name, color: m.color, i: 0, o: 0, cr: 0, cw: 0, calls: 0, costUsd: 0, models: new Map() };
      agents.set(agentId, a);
    }
    a.i += i; a.o += o; a.cr += cr; a.cw += cw; a.calls += 1;
    const key = String(model || '').trim() || '(未知模型)';
    let mm = a.models.get(key);
    if (!mm) { mm = { model: key, i: 0, o: 0, cr: 0, cw: 0, costUsd: 0 }; a.models.set(key, mm); }
    mm.i += i; mm.o += o; mm.cr += cr; mm.cw += cw;
    const price = priceFor(key);
    if (price) {
      const c = (i / 1e6) * price.i + (o / 1e6) * price.o + (cr / 1e6) * price.cr + (cw / 1e6) * price.cw;
      mm.costUsd += c;
      a.costUsd += c;
    } else {
      unpriced.add(key);
    }
  };

  // claude：assistant 行 message.usage（input_tokens 不含缓存读取）
  try {
    for (const f of recentFiles(join(HOME, '.claude', 'projects'), (n) => n.endsWith('.jsonl'), 3, since)) {
      eachTailLine(f.path, 1024 * 1024, (r) => {
        if (r.type !== 'assistant') return;
        const ts = isoToMs(r.timestamp);
        if (ts && ts < since) return;
        const u = r.message && r.message.usage;
        if (!u) return;
        add('claude', (r.message && r.message.model) || r.requestedModel || '', {
          i: u.input_tokens, o: u.output_tokens, cr: u.cache_read_input_tokens, cw: u.cache_creation_input_tokens,
        });
      });
    }
  } catch (e) {}

  // codex：token_usage_record 事件（本版本计费事件：payload.usage 为每响应增量、自带 model；
  //        input_tokens 含 cached，做差出非缓存输入；reasoning 已含于 output_tokens，不重复加）
  //        兼容旧格式 event_msg/token_count（payload.info.last_token_usage，仅当文件内无 token_usage_record 时计，避免重复）
  try {
    for (const f of recentFiles(join(HOME, '.codex', 'sessions'), (n) => n.startsWith('rollout-') && n.endsWith('.jsonl'), 5, since)) {
      let hasTur = false, headModel = null;
      const evMsg = [];
      eachTailLine(f.path, 1024 * 1024, (r) => {
        const ts = isoToMs(r.timestamp);
        if (ts && ts < since) return;
        if (r.type === 'token_usage_record') {
          hasTur = true;
          const p = r.payload || {};
          const u = p.usage;
          if (!u) return;
          const cached = Number(u.cached_input_tokens) || 0;
          const input = Number(u.input_tokens) || 0;
          add('codex', p.model || '', { i: Math.max(0, input - cached), o: u.output_tokens, cr: cached, cw: u.cache_write_input_tokens });
        } else if (r.type === 'event_msg' && r.payload && r.payload.type === 'token_count') {
          evMsg.push(r);
        }
      });
      if (!hasTur && evMsg.length) {
        try { headModel = codexMeta(f.path, Date.now()).model || ''; } catch (e3) {}
        for (const r of evMsg) {
          const u = (r.payload && r.payload.info && r.payload.info.last_token_usage) || null;
          if (!u) continue;
          const cached = Number(u.cached_input_tokens) || 0;
          const input = Number(u.input_tokens) || 0;
          add('codex', headModel, { i: Math.max(0, input - cached), o: u.output_tokens, cr: cached, cw: u.cache_write_input_tokens });
        }
      }
    }
  } catch (e) {}

  // zcode：model_usage 表（每请求一行；started_at 毫秒时间戳）
  try {
    if (DatabaseSync) {
      const db = new DatabaseSync(join(HOME, '.zcode', 'cli', 'db', 'db.sqlite'), { readOnly: true });
      try {
        const rows = db.prepare('select model_id, input_tokens, output_tokens, cache_creation_input_tokens, cache_read_input_tokens from model_usage where cast(started_at as integer) >= ?').all(since);
        for (const r of rows) {
          // 实测：input_tokens 已含 cache_read（computed_total_tokens = input+output），做差出非缓存输入
          const cr = Number(r.cache_read_input_tokens) || 0;
          add('zcode', r.model_id || '', { i: Math.max(0, (Number(r.input_tokens) || 0) - cr), o: r.output_tokens, cr, cw: r.cache_creation_input_tokens });
        }
      } finally { try { db.close(); } catch (e2) {} }
    }
  } catch (e) {}

  // copilot：session.usage_record 事件（inputTokens 含 cacheRead，做差）
  try {
    for (const f of recentFiles(join(HOME, '.copilot', 'session-state'), (n) => n === 'events.jsonl', 3, since)) {
      eachTailLine(f.path, 1024 * 1024, (r) => {
        if (r.type !== 'session.usage_record') return;
        const ts = isoToMs(r.timestamp);
        if (ts && ts < since) return;
        const u = r.data && r.data.usage;
        if (!u) return;
        const cr = Number(u.cacheReadTokens) || 0;
        add('copilot', u.model || '', {
          i: Math.max(0, (Number(u.inputTokens) || 0) - cr), o: u.outputTokens, cr, cw: u.cacheWriteTokens,
        });
      });
    }
  } catch (e) {}

  // kimi：usage.record 事件（usageScope=turn；字段即规范结构）
  try {
    for (const f of recentFiles(join(HOME, '.kimi-code', 'sessions'), (n) => n === 'wire.jsonl', 5, since)) {
      eachTailLine(f.path, 1024 * 1024, (r) => {
        if (r.type !== 'usage.record') return;
        const ts = Number(r.time) || 0;
        if (ts && ts < since) return;
        const u = r.usage;
        if (!u) return;
        add('kimi', r.model || '', { i: u.inputOther, o: u.output, cr: u.inputCacheRead, cw: u.inputCacheCreation });
      });
    }
  } catch (e) {}

  const tot = { i: 0, o: 0, cr: 0, cw: 0, calls: 0, costUsd: 0 };
  const list = [];
  for (const a of agents.values()) {
    tot.i += a.i; tot.o += a.o; tot.cr += a.cr; tot.cw += a.cw; tot.calls += a.calls; tot.costUsd += a.costUsd;
    const models = [...a.models.values()]
      .filter((m) => m.i + m.o + m.cr + m.cw > 0)
      .sort((x, y) => (y.i + y.o + y.cr + y.cw) - (x.i + x.o + x.cr + x.cw))
      .slice(0, 5)
      .map((m) => ({ model: m.model.slice(0, 44), tokens: m.i + m.o + m.cr + m.cw, costUsd: round4(m.costUsd) }));
    list.push({
      id: a.id, name: a.name, color: a.color,
      tokens: a.i + a.o + a.cr + a.cw, input: a.i, output: a.o, cacheRead: a.cr, cacheWrite: a.cw,
      calls: a.calls, hit: a.i + a.cr > 0 ? round4(a.cr / (a.i + a.cr)) : 0,
      costUsd: round4(a.costUsd), models,
    });
  }
  list.sort((x, y) => y.tokens - x.tokens);
  return {
    at: Date.now(), date: dateStr, days,
    today: {
      tokens: tot.i + tot.o + tot.cr + tot.cw,
      input: tot.i, output: tot.o, cacheRead: tot.cr, cacheWrite: tot.cw,
      calls: tot.calls,
      hit: tot.i + tot.cr > 0 ? round4(tot.cr / (tot.i + tot.cr)) : 0,
      costUsd: round4(tot.costUsd),
    },
    agents: list,
    unpricedModels: [...unpriced].slice(0, 8),
    coverage: { covered: list.map((a) => a.id), gap: ['workbuddy', 'grok', 'pi'] },
    note: '只读聚合：claude/codex/zcode/copilot/kimi 日志 × CC Switch 定价；workbuddy/grok/pi 无计费 token',
  };
}
