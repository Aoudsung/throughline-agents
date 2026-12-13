const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const paths = {
  right:'<path d="m9 6 6 6-6 6"/>',
  settings:'<path d="M3 7h8m5 0h5M3 17h4m5 0h9"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="9.5" cy="17" r="2.5"/>',
  person:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a7 6 0 0 1 7-6h2a7 6 0 0 1 7 6v2Z"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.6 2.6 0 1 1 4.2 2.2c-1 .7-1.6 1-1.6 2.3m0 3h.01"/>',
  book:'<path d="M12 6v14c-3-2-6-2-10-1V5q5-2 10 1 5-3 10-1v14q-6-1.5-10 1Z"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v1.5"/>',
  review:'<path d="M12 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M7 7h6m-6 4h3m-3 4h2"/><circle cx="16" cy="15" r="4"/><path d="m19 18 3 3"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
  overview:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="11" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="18" width="7" height="3" rx="1"/>',
  map:'<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="m10.5 7.5-4 8m7-8 4 8M8 18h8"/>',
  tasks:'<rect x="5" y="4" width="16" height="17" rx="2"/><path d="M9 4V2m8 2V2M2 8h5m-5 5h5m-5 5h5m4-9h6m-6 5h6"/>',
  evidence:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 5 8-5m-8 5V21m-4-16 8 5"/>',
  activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  refresh:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 7a7 7 0 0 1 11.6-2L20 8M4 16l2.3 3A7 7 0 0 0 18 17"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',
  play:'<path d="m8 4 12 8-12 8V4Z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  document:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6M8 13h8m-8 4h6"/>',
  message:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-2 2V11.5A8.5 8.5 0 0 1 10.5 3h2a8.5 8.5 0 0 1 8.5 8.5Z"/><path d="M7 10h10M7 14h7"/>',
  patch:'<path d="m8 5-6 7 6 7m8-14 6 7-6 7m-3-16-2 18"/>',
  validation:'<path d="m8 12 3 3 5-6"/><path d="M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6l-9-4Z"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  warning:'<path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5m0 3v.1"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
  board:'<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="10" rx="1"/><rect x="17" y="4" width="4" height="13" rx="1"/>',
  matrix:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  lineage:'<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.5 11.2 16.5 7M7.5 12.8 16.5 17"/>',
  cards:'<rect x="3" y="4" width="8" height="7" rx="1.5"/><rect x="13" y="4" width="8" height="7" rx="1.5"/><rect x="3" y="13" width="8" height="7" rx="1.5"/><rect x="13" y="13" width="8" height="7" rx="1.5"/>',
  link:'<path d="m10 13 4-4m-6 7-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m0 12a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-1 1"/>',
  folder:'<path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
  send:'<path d="m22 2-7 20-4-9-9-4L22 2Zm0 0L11 13"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4"/>',
  moon:'<path d="M20.3 14.4A8.5 8.5 0 1 1 9.6 3.7a6.8 6.8 0 0 0 10.7 10.7Z"/>',
  swap:'<path d="m7 7-4 4 4 4m-4-4h18m-4 6 4-4-4-4"/>',
  key:'<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9m-3 3 2 2m-5-1 2 2"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.document}</svg>`;
let chinese = (() => {
  if (typeof navigator === 'undefined') return false;
  try {
    const selected = new URLSearchParams(location.search).get('lang') || localStorage.getItem('workbench-language');
    if (selected) return selected === 'zh';
  } catch { /* Browser storage is optional. */ }
  return navigator.language?.toLowerCase().startsWith('zh') ?? true;
})();
const say = (english, chineseText) => chinese ? chineseText : english;
const copy = globalThis.workbenchLanguage || {};
const ui = text => chinese && Object.hasOwn(copy.terms || {}, text) ? copy.terms[text] : text;
const researchPrompt = () => say('Describe the research question, the available data and what would count as evidence.', '写下研究问题、已有数据，以及什么证据能帮你判断。');
const reviewHint = () => say('Check the sources and review notes before accepting a finding.', '判断结论是否成立前，请先核对原始证据和复核意见。');
const discoverLabel = () => say('Explore research ideas','探索研究方向');
const makeViews = () => ({
  overview:[say('Overview','项目概览'),say('Project overview','项目概览'),''],
  tasks:[say('Tasks','任务管理'),say('Research tasks','科研任务'),say('Open a task to see who owns it, what they need and how to continue.','点开一项任务，查看由谁负责、目前做到哪一步，以及如何继续。')],
  map:[say('Team','团队协作'),say('Team activity','团队协作'),say('Select a person to see their work, or a connection to read the conversation.','点成员看分工，点连线看他们交流了什么。')],
  evidence:[say('Findings','研究发现'),say('Research findings','研究发现'),say('See what supports each finding. Open a record to check its sources and later revisions.','看看团队发现了什么。点开记录可以核对原文、依据和后续修订。')],
  activity:[say('Updates','团队动态'),say('Updates','团队动态'),say('Catch up on messages, changes and checks. Open the original for context.','按时间查看团队的消息、修改和检查结果。点击原文了解完整经过。')]
});
let views = makeViews();
function localizedResponse(path, result) {
  if (path === '/api/snapshot' && result.mode === 'demo' && result.project?.path === '/fictional/estuary-observatory') {
    result.project.question = 'Did the water change or did the sensors drift?';
    result.project.currentStatePreview = 'A gap in the readings could change the answer. Which test would separate sensor drift from missing data?';
  }
  if (!chinese || path.startsWith('/api/source')) return result;
  const demo = path === '/api/snapshot' ? result.mode === 'demo' : state.snapshot?.mode === 'demo';
  if (!demo || !copy.tasks) return result;
  if (result.project?.path === '/fictional/estuary-observatory') {
    Object.assign(result.project, { name:'河口观测站', question:'水质变了，还是传感器出了偏差？',
      currentStatePreview:'有些读数缺失了。怎样用一次简单的对照，判断误差究竟来自仪器还是缺失的数据？', questionSource:'示例项目研究说明' });
  }
  const translate = row => {
    if (!row) return;
    const task = copy.tasks[row.id], evidence = copy.evidence[row.id], event = copy.activity[row.id];
    if (Array.isArray(task)) [row.title, row.promptPreview] = task;
    if (Array.isArray(evidence) && row.kind) {
      [row.title, row.summary] = evidence;
      row.scope=copy.scopes[row.id] || row.scope;
    }
    if (typeof event === 'string') {
      if (row.subject) row.subject = event;
      row.title = event;
      if (copy.previews[row.id]) row.preview = copy.previews[row.id];
    }
    if (row.id === 'task-107' && row.humanAction?.question) row.humanAction.question = '仅使用项目说明并注明缺少校准记录，还是补充可读取的模拟资料？';
  };
  for (const key of ['recentTasks','recentActivity','recentEvidence','messages','items']) result[key]?.forEach(translate);
  translate(result.task);
  if (result.task?.id==='task-103' && result.workRun) {
    result.workRun.selectionReason='要先缩小结论的适用范围，才能请另一位成员复核。';
    for (const req of result.workRun.requirements || []) {
      if (req.requirementId==='counterexample') req.description='记录缺失数据造成误判的反例。';
      if (req.requirementId==='scope') req.description='交付并复核修订后的适用范围。';
    }
  }
  return result;
}

const state = {
  snapshot:null, capabilities:null, view:'overview', query:'', agent:'', phase:'', kind:'', recordState:'',
  taskLayout:'list', mapLayout:'graph', evidenceLayout:'cards',
  items:[], cursor:null, hasMore:false, loading:false,
  selection:null, detail:null, detailTab:'messages',
  listVersion:0, detailVersion:0, lastSuccess:null,
  source:null, sourceVersion:0, pollTimer:null,
  exchangeCache:null
};
// Preserve the current tab's credentials and theme across the rename.
const tokenKey = `research-workbench-token:${location.origin}${location.pathname}`;
const themeKey = 'research-workbench-theme';
let token = '';
try { token = sessionStorage.getItem(tokenKey) || ''; } catch { /* Storage can be disabled; the in-memory token still works. */ }
if (location.hash && !views[location.hash.slice(1)]) {
  const fragment = new URLSearchParams(location.hash.slice(1));
  const received = fragment.get('token') || fragment.get('access_token') || (!location.hash.includes('=') ? location.hash.slice(1) : '');
  if (received) { token = received; try { sessionStorage.setItem(tokenKey, token); } catch {} }
  if (typeof history !== 'undefined' && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
}
if (views[location.hash.slice(1)]) state.view = location.hash.slice(1);

async function api(path, options = {}) {
  const headers = {Accept:'application/json', Authorization:`Bearer ${token}`, ...options.headers};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  let response;
  try { response = await fetch(path, {...options, headers, ...(options.body !== undefined ? {body:JSON.stringify(options.body)} : {})}); }
  catch { const error = new Error(say("The local workbench cannot be reached. Check that its server is still running, then refresh.","连不上本地工作台。请确认服务仍在运行，再刷新页面。")); error.code = 'network'; throw error; }
  let data;
  try { data = await response.json(); } catch { throw new Error(`The server returned an unreadable response (${response.status}).`); }
  if (!response.ok) { const error = new Error(data.error?.message || `Request failed (${response.status}).`); error.status = response.status; error.code = data.error?.code; error.details = data.error?.details; throw error; }
  return localizedResponse(path, data);
}
const endpoint = (path, params = {}) => { const search = new URLSearchParams(Object.entries(params).filter(([,value]) => value !== '' && value !== undefined && value !== null)); return path + (search.size ? '?' + search : ''); };
const count = value => value === null || value === undefined ? '—' : Number(value).toLocaleString();
const label = value => ui(value ? String(value).replace(/[-_]/g,' ').replace(/^\w/,char=>char.toUpperCase()) : say("Unknown","未知"));
const absoluteDate = value => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString(say('en','zh-CN'), {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',year:'numeric'}) : say("Time not recorded","未记录时间");
function relativeDate(value) {
  if (!value || !Number.isFinite(Date.parse(value))) return ui('Not recorded');
  const difference = Date.now() - Date.parse(value);
  if (difference < -60000) return absoluteDate(value);
  const minutes = Math.max(0, Math.floor(difference / 60000));
  if (chinese && minutes < 1440) return minutes < 1 ? '刚刚' : minutes < 60 ? `${minutes} 分钟前` : `${Math.floor(minutes/60)} 小时前`;
  if (minutes < 1) return say("Just recorded","刚刚");
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return new Date(value).toLocaleDateString(say('en','zh-CN'), {month:'short',day:'numeric'});
}
const time = value => `<time datetime="${esc(value || '')}" title="${esc(absoluteDate(value))}">${esc(relativeDate(value))}</time>`;

function tone(value) {
  if (/revision|failed|error|rejected|urgent|refuted|counterexample|delivery_failed/i.test(value || '')) return 'critical';
  if (/review|pending|held|paused|queued|blocked|waiting|requested|awaiting|high|degraded|needs_review|conjecture|insufficient/i.test(value || '')) return 'warning';
  if (/active|running|progress|dispatch|ready/i.test(value || '')) return 'active';
  if (/complete|succeeded|current|passed|supported|delivered|healthy|derived/i.test(value || '')) return 'good';
  return 'neutral';
}
function toneSymbol(kind) {
  if (kind === 'good') return 'check';
  if (kind === 'critical') return 'warning';
  if (kind === 'warning') return 'clock';
  if (kind === 'active') return 'play';
  return 'info';
}
const badge = (value, text = label(value)) => {
  const kind = tone(value);
  return `<span class="status-pill ${kind}"><span class="status-glyph" aria-hidden="true">${icon(toneSymbol(kind))}</span><span>${esc(text)}</span></span>`;
};
const taskPhase = task => chinese && task.phase ? label(task.phase) : task.phaseLabel || label(task.phase || task.status);
const person = id => {
  const name = state.snapshot?.participants?.find(item => item.id === id)?.label || id;
  return ({codex:'Codex','claude-code':'Claude Code',antigravity:'Antigravity'})[name] || label(name);
};
function agentSlot(id) {
  if (id === 'codex') return 'slot-1';
  if (id === 'antigravity') return 'slot-2';
  if (id === 'claude-code') return 'slot-3';
  const key = String(id || '');
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return ['slot-4', 'slot-5', 'slot-6'][hash % 3];
}
const initials = id => (person(id).split(/[\s-]+/).map(word=>word[0]).join('').slice(0,2) || '?').toUpperCase();
const avatar = (id, large = false) => `<span class="avatar ${agentSlot(id)} ${large ? 'large' : ''}" aria-hidden="true">${esc(initials(id))}</span>`;
const taskButton = (id, text, cls = 'text-button') => `<button type="button" class="${cls}" data-action="task" data-id="${esc(id)}">${esc(text)}</button>`;
const sourceButton = (kind, id, text = say("Read original","查看原文"), title = '', field = '') => `<button type="button" class="text-button" data-action="source" data-kind="${esc(kind)}" data-id="${esc(id)}" data-title="${esc(title)}" data-field="${esc(field)}">${esc(text)}</button>`;
const wideGlyphRe = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\ufe10-\ufe6f\uff00-\uff60\uffe0-\uffe6]/;
function glyphUnits(ch) {
  if (wideGlyphRe.test(ch)) return 1.85;
  if (/[A-ZWM@#%&]/.test(ch)) return 1.15;
  if (/[ilI1.,:;'"!|\s]/.test(ch)) return 0.55;
  return 1.0;
}
function textUnits(text) {
  let units = 0;
  for (const ch of String(text || '')) units += glyphUnits(ch);
  return units;
}
function fitSvgText(text, maxUnits) {
  const value = String(text || '').trim();
  if (!value || maxUnits <= 1) return '';
  if (textUnits(value) <= maxUnits) return value;
  const budget = Math.max(1.8, maxUnits - 1.15);
  let out = '', used = 0;
  for (const ch of value) {
    const w = glyphUnits(ch);
    if (used + w > budget) break;
    out += ch;
    used += w;
  }
  return out.trimEnd() + '…';
}
function wrapSvgLines(text, maxUnits = 24, maxLines = 2) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [say("Untitled","未命名")];
  const tokens = [];
  let buf = '';
  for (const ch of clean) {
    if (ch === ' ') {
      if (buf) { tokens.push({ text: buf, join: ' ' }); buf = ''; }
    } else if (wideGlyphRe.test(ch)) {
      if (buf) { tokens.push({ text: buf, join: '' }); buf = ''; }
      tokens.push({ text: ch, join: '' });
    } else {
      buf += ch;
    }
  }
  if (buf) tokens.push({ text: buf, join: '' });

  const lines = [];
  let current = '', currentUnits = 0, truncated = false;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const sep = current && (!wideGlyphRe.test(tok.text[0]) && !wideGlyphRe.test(current.at(-1)) ? ' ' : '');
    const sepW = sep ? 0.55 : 0;
    const tokW = textUnits(tok.text);
    if (currentUnits + sepW + tokW <= maxUnits) {
      current += sep + tok.text;
      currentUnits += sepW + tokW;
      continue;
    }
    if (lines.length < maxLines - 1) {
      if (current) {
        lines.push(current);
        current = '';
        currentUnits = 0;
      }
      if (tokW <= maxUnits) {
        current = tok.text;
        currentUnits = tokW;
      } else {
        let piece = '', pUnits = 0;
        for (const ch of tok.text) {
          const w = glyphUnits(ch);
          if (pUnits + w > maxUnits) {
            if (lines.length < maxLines - 1) {
              lines.push(piece);
              piece = ch;
              pUnits = w;
            } else {
              truncated = true;
              break;
            }
          } else {
            piece += ch;
            pUnits += w;
          }
        }
        current = piece;
        currentUnits = pUnits;
        if (truncated) break;
      }
    } else {
      const budget = Math.max(1.8, maxUnits - 1.15);
      if (currentUnits + sepW < budget) {
        let rem = current + sep, remW = currentUnits + sepW;
        for (const ch of tok.text) {
          const w = glyphUnits(ch);
          if (remW + w > budget) break;
          rem += ch;
          remW += w;
        }
        current = rem.trimEnd();
      }
      truncated = true;
      break;
    }
  }
  if (current) lines.push(current);
  if (truncated && lines.length) {
    const lastIdx = Math.min(lines.length, maxLines) - 1;
    lines[lastIdx] = fitSvgText(lines[lastIdx] + 'X', maxUnits);
    if (!lines[lastIdx].endsWith('…')) lines[lastIdx] = fitSvgText(lines[lastIdx], maxUnits - 1.15) || (lines[lastIdx] + '…');
  }
  return lines.slice(0, maxLines);
}
function orthogonalRoundedPath(rawPoints, radius = 8) {
  const points = [];
  for (const pt of rawPoints) {
    const x = Math.round(pt[0]), y = Math.round(pt[1]);
    const prev = points[points.length - 1];
    if (!prev || prev[0] !== x || prev[1] !== y) points.push([x, y]);
  }
  if (points.length < 2) return '';
  if (points.length === 2) return `M${points[0][0]},${points[0][1]} L${points[1][0]},${points[1][1]}`;
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1], curr = points[i], next = points[i + 1];
    const d1 = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
    const d2 = Math.hypot(next[0] - curr[0], next[1] - curr[1]);
    if (d1 === 0 || d2 === 0) continue;
    const r = Math.min(radius, d1 / 2, d2 / 2);
    const p1x = Math.round(curr[0] - ((curr[0] - prev[0]) / d1) * r);
    const p1y = Math.round(curr[1] - ((curr[1] - prev[1]) / d1) * r);
    const p2x = Math.round(curr[0] + ((next[0] - curr[0]) / d2) * r);
    const p2y = Math.round(curr[1] + ((next[1] - curr[1]) / d2) * r);
    d += ` L${p1x},${p1y} C${curr[0]},${curr[1]} ${curr[0]},${curr[1]} ${p2x},${p2y}`;
  }
  const last = points[points.length - 1];
  d += ` L${last[0]},${last[1]}`;
  return d;
}
function errorMarkup(error, retry = 'refresh') {
  const access = error.status === 401 || error.status === 403;
  return `<div class="empty-state error-state"><span class="empty-icon">${icon(access ? 'validation' : 'warning')}</span><h2>${access ? say("Access needs your attention","需要重新连接项目") : say("Records could not be loaded","无法读取项目记录")}</h2><p>${esc(error.message)}</p><button type="button" class="button quiet" data-action="${access ? 'access' : retry}">${access ? say("Update access token","更新访问密钥") : say("Try again","重试")}</button></div>`;
}
function emptyMarkup(title, description, action, actionLabel, symbol = 'folder') {
  return `<div class="empty-state"><span class="empty-icon">${icon(symbol)}</span><h2>${esc(title)}</h2><p>${esc(description)}</p>${action ? `<button type="button" class="button quiet" data-action="${action}">${esc(actionLabel)}</button>` : ''}</div>`;
}
function notice(message, error = false) {
  const element = $('#notice');
  if (!element) return;
  element.hidden = !message;
  element.classList.toggle('error', error);
  element.innerHTML = message ? `<span>${esc(message)}</span><button type="button" class="text-button" data-action="refresh">${say("Refresh","刷新")}</button>` : '';
}
let toastTimer;
function toast(message) {
  const element = $('#toast');
  const host = document.querySelector('dialog[open]') || document.body;
  if (element && element.parentNode !== host) host.appendChild(element);
  if (!element) return;
  clearTimeout(toastTimer);
  element.textContent = message;
  element.hidden = false;
  toastTimer = setTimeout(() => { element.hidden = true; }, 5500);
}
function updateFreshness() {
  const element = $('#freshness');
  if (!element || !state.lastSuccess) return;
  const stale = Date.now() - state.lastSuccess > 90000;
  element.classList.toggle('stale', stale);
  element.textContent = chinese ? stale ? '建议刷新' : relativeDate(new Date(state.lastSuccess).toISOString()) + '更新' : stale ? say("Records may be stale","建议刷新") : `Updated ${relativeDate(new Date(state.lastSuccess).toISOString()).toLowerCase().replace('just recorded','just now')}`;
  element.title = chinese ? `上次读取时间 ${absoluteDate(new Date(state.lastSuccess).toISOString())}` : `Snapshot observed: ${absoluteDate(state.snapshot?.observedAt)}. Last successful read: ${absoluteDate(new Date(state.lastSuccess).toISOString())}.`;
}
function renderNavigation() {
  const attentionCount = state.snapshot?.attention?.length || 0;
  $('#navigation').innerHTML = Object.entries(views).map(([key,[title]])=>{
    const badgeCount = key === 'tasks' && state.snapshot ? `<span class="nav-count">${count(state.snapshot.totals?.tasks)}</span>`
      : key === 'overview' && attentionCount > 0 ? `<span class="nav-count attention">${count(attentionCount)}</span>` : '';
    return `<a href="#${key}" aria-label="${esc(title)}" title="${esc(title)}" class="nav-item ${state.view === key ? 'active' : ''}" ${state.view === key ? 'aria-current="page"' : ''}>${icon(key)}<span>${title}</span>${badgeCount}</a>`;
  }).join('');
  const [,title,description] = views[state.view];
  $('#view-title').textContent = title;
  $('.page-heading').classList.toggle('home-heading',state.view==='overview');
  $('#filter-form').hidden = state.view==='overview';
  $('#view-description').textContent = description;
  $('#phase-filter').closest('label').hidden = !['overview','tasks'].includes(state.view);
  $('#agent-filter').closest('label').hidden = state.view === 'evidence';
  $('#search').placeholder = ({
    tasks:say('Search tasks','搜索任务'), map:say('Find a participant or role','搜索成员或角色'),
    evidence:say('Search findings','搜索研究发现'),
    activity:say('Search loaded activity','搜索已加载的动态')
  })[state.view] || say('Search','搜索');
  $('#clear-filters').hidden = !(state.query || state.agent || state.phase || state.kind || state.recordState);
}
function renderRouterControl(snapshot) {
  const group = $('#router-mode-group');
  if (!group) return;
  const currentMode = snapshot.control?.routerMode || snapshot.router?.mode || 'observe';
  const available = Boolean(state.capabilities?.controlsAvailable && snapshot.control?.paused !== null && snapshot.sources?.bridge?.status === 'ready');
  group.classList.toggle('is-disabled', !available);
  for (const button of group.querySelectorAll('.router-option')) {
    const active = button.dataset.mode === currentMode;
    button.disabled = !available;
    button.classList.toggle('active', active);
    button.setAttribute('aria-checked', String(active));
    button.tabIndex = active && available ? 0 : -1;
  }
}
function renderProject() {
  const snapshot = state.snapshot;
  const name = snapshot.project?.name || say("Unnamed project","未命名项目");
  $('#project-name').textContent = name;
  $('#project-path').textContent = snapshot.project?.path || say("Project path not recorded","未记录项目路径");
  $('#project-icon').innerHTML = icon('folder');
  renderDocuments();
  document.title = `${name} · ${say('Throughline Research Workspace','主线科研工作台')}`;
  $('#demo-banner').hidden = snapshot.mode !== 'demo';
  $('#demo-banner').textContent = say('Demo project','示例项目');
  $('#demo-banner').title = say('Sample records only. Changes stay in memory.','仅含示例数据，操作不会影响真实项目。');
  const control = $('#control-button');
  control.disabled = !state.capabilities?.controlsAvailable;
  control.classList.toggle('is-paused', snapshot.control?.paused === true);
  control.innerHTML = `${icon(snapshot.control?.paused ? 'play' : 'pause')}<span>${snapshot.control?.paused === true ? say("Resume new work","恢复新工作") : snapshot.control?.paused === false ? say("Pause new work","暂停新工作") : say("Execution control","执行管理")}</span>`;
  if (chinese) $('span',control).textContent = snapshot.control?.paused ? '恢复新工作' : '暂停新工作';
  control.title = state.capabilities?.controlsAvailable ? say("Manage bridge-wide execution admission","管理所有共用这个服务的任务") : say("Execution controls are unavailable for this workspace","这个项目尚未启用执行管理");
  renderRouterControl(snapshot);
  const agentFilter = $('#agent-filter');
  agentFilter.innerHTML = `<option value="">${say('All participants','全部成员')}</option>` + (snapshot.participants || []).map(item=>`<option value="${esc(item.id)}">${esc(person(item.id))}</option>`).join('');
  agentFilter.value = state.agent;
  const phases = [...new Map((snapshot.recentTasks || []).map(task=>[task.phase || task.status || 'unknown',taskPhase(task)])).entries()];
  if (state.phase && !phases.some(([value])=>value === state.phase)) phases.push([state.phase,label(state.phase)]);
  $('#phase-filter').innerHTML = `<option value="">${say('All task phases','全部状态')}</option>` + phases.map(([value,text])=>`<option value="${esc(value)}">${esc(text)}</option>`).join('');
  $('#phase-filter').value = state.phase;
  renderNavigation();
  updateFreshness();
}
async function refresh() {
  const refreshButton = $('#refresh-button');
  if (refreshButton) refreshButton.disabled = true;
  if (state.snapshot) $('#content')?.classList.add('is-refreshing');
  try {
    const [snapshotResult, capabilityResult] = await Promise.allSettled([api('/api/snapshot'), api('/api/capabilities')]);
    if (snapshotResult.status === 'rejected') throw snapshotResult.reason;
    state.snapshot = snapshotResult.value;
    state.lastSuccess = Date.now();
    state.capabilities = capabilityResult.status === 'fulfilled' ? capabilityResult.value : null;
    renderProject();
    const warning = state.snapshot.project?.configurationWarning;
    notice(warning ? say('Your records are available. Check the old .throughline/domain.json before creating a task.', '历史记录仍可查看。请先检查旧的 .throughline/domain.json，再创建任务。') :
      capabilityResult.status === 'rejected' ? say('Records loaded. Execution settings could not be read.', '项目记录已加载，暂时无法读取执行设置。') : '', Boolean(warning));
    await loadView();
    if (state.selection?.type === 'task') await selectTask(state.selection.id, false);
    else if (state.selection?.type === 'participant') renderParticipantInspector(state.selection.id);
    else if (state.selection?.type === 'exchange') await selectExchange(state.selection.from, state.selection.to, false);
    else if (state.selection?.type === 'evidence') selectEvidence(state.selection.id, false);
    else if (!state.selection) renderDefaultInspector();
  } catch (error) {
    if (state.snapshot) notice(`${error.message} Showing the last successful snapshot.`, true);
    else { $('#content').innerHTML = errorMarkup(error); renderDefaultInspector(); }
  } finally {
    $('#content')?.classList.remove('is-refreshing');
    if (refreshButton) refreshButton.disabled = false;
  }
}
function taskMatches(task) {
  const query = state.query.toLowerCase();
  return (!query || [task.id,task.title,task.promptPreview,task.assignedTo,task.role,task.workMode].some(value=>String(value || '').toLowerCase().includes(query)))
    && (!state.agent || task.assignedTo === state.agent || task.fromAgent === state.agent)
    && (!state.phase || (task.phase || task.status || 'unknown') === state.phase);
}
function evidenceMatches(item) {
  const query = state.query.toLowerCase();
  return !query || [item.title,item.summary,item.kind,item.source,item.scope].some(value=>String(value || '').toLowerCase().includes(query));
}
function filteredActivity(items) {
  return items.filter(item=>(!state.kind || item.kind === state.kind)
    && (!state.agent || item.actor === state.agent || item.recipient === state.agent)
    && (!state.query || [item.title,item.preview,item.actor,item.recipient,item.taskId].some(value=>String(value || '').toLowerCase().includes(state.query.toLowerCase()))));
}
async function loadView(append = false) {
  renderNavigation();
  if (!state.snapshot) return;
  const version = ++state.listVersion;
  const source = state.view === 'evidence' ? 'memory' : 'bridge';
  if (!['overview','map'].includes(state.view) && state.snapshot.sources?.[source]?.status === 'missing') {
    state.items = []; state.hasMore = false; state.cursor = null; state.loading = false;
    $('#content').classList.remove('is-refreshing');
    renderView(); return;
  }
  if (['overview','map'].includes(state.view)) { state.items = []; renderView(); return; }
  state.loading = true;
  if (!append) {
    if ($('#content').children.length && !$('.initial-loading', $('#content'))) $('#content').classList.add('is-refreshing');
    else $('#content').innerHTML = `<div class="initial-loading"><span class="loading-orbit" aria-hidden="true"></span><p>${say("Reading project records…","正在读取项目记录…")}</p></div>`;
  } else {
    const button = $('[data-action="load-more"]');
    if (button) { button.disabled = true; button.textContent = say("Loading records…","正在读取…"); }
  }
  try {
    let url;
    const translated = chinese && state.snapshot.mode === 'demo';
    const pagination = {cursor:append ? state.cursor : undefined, limit:translated?100:30};
    if (state.view === 'tasks') url = endpoint('/api/tasks', {...pagination, query:translated ? undefined : state.query, agent:state.agent, phase:state.phase});
    if (state.view === 'evidence') url = endpoint('/api/evidence', {...pagination, query:translated ? undefined : state.query, kind:state.kind, state:state.recordState});
    if (state.view === 'activity') url = endpoint('/api/activity', {...pagination, kind:state.kind});
    const result = await api(url);
    if (version !== state.listVersion) return;
    if (translated && state.query && state.view !== 'activity') result.items = result.items.filter(state.view==='tasks' ? taskMatches : evidenceMatches);
    state.items = append ? [...state.items, ...result.items] : result.items;
    state.cursor = result.nextCursor;
    state.hasMore = result.hasMore;
    renderView();
  } catch (error) {
    if (version !== state.listVersion) return;
    if (append) {
      toast(error.message);
      const button = $('[data-action="load-more"]');
      if (button) { button.disabled = false; button.textContent = say("Load more records","查看更多"); }
    } else $('#content').innerHTML = errorMarkup(error, 'reload-view');
  } finally {
    if (version === state.listVersion) {
      state.loading = false;
      $('#content')?.classList.remove('is-refreshing');
    }
  }
}
function renderView() {
  if (state.view === 'overview') renderOverview();
  if (state.view === 'map') renderMap();
  if (state.view === 'tasks') renderTasks();
  if (state.view === 'evidence') renderEvidence();
  if (state.view === 'activity') renderActivity();
}

function filteredParticipants(snapshot) {
  return (snapshot.participants || []).filter(item =>
    (!state.agent || item.id === state.agent) &&
    (!state.query || [item.label, person(item.id), ...(item.roles || [])].some(value => String(value).toLowerCase().includes(state.query.toLowerCase())))
  );
}
function collaborationScope(snapshot) {
  const all = snapshot.participants || [];
  const allEdges = snapshot.exchanges || [];
  const isFiltered = Boolean(state.agent || state.query);
  const matched = filteredParticipants(snapshot);
  const matchedIds = new Set(matched.map(item => item.id));
  if (!isFiltered) {
    const allIds = new Set(all.map(item => item.id));
    return {
      isFiltered: false,
      matchedIds: allIds,
      participants: all,
      edges: allEdges.filter(edge => allIds.has(edge.from) && allIds.has(edge.to)),
    };
  }
  if (!matched.length) return { isFiltered: true, matchedIds, participants: [], edges: [] };
  const allIds = new Set(all.map(item => item.id));
  const edges = allEdges.filter(edge => allIds.has(edge.from) && allIds.has(edge.to) && (matchedIds.has(edge.from) || matchedIds.has(edge.to)));
  const visibleIds = new Set(matchedIds);
  for (const edge of edges) { visibleIds.add(edge.from); visibleIds.add(edge.to); }
  return {
    isFiltered: true,
    matchedIds,
    participants: all.filter(item => visibleIds.has(item.id)),
    edges,
  };
}
function attentionByParticipant(snapshot) {
  const counts = new Map();
  const tasksById = new Map((snapshot.recentTasks || []).map(task => [task.id, task]));
  const decisionsById = new Map((snapshot.router?.decisions || []).map(dec => [dec.id, dec]));
  for (const item of snapshot.attention || []) {
    const task = item.taskId ? tasksById.get(item.taskId) : null;
    const target = task?.assignedTo || (item.decisionId ? decisionsById.get(item.decisionId)?.targetAgent : null);
    if (target) counts.set(target, (counts.get(target) || 0) + 1);
  }
  return counts;
}
function graph(large = false, snapshotOverride = null) {
  const snapshot = snapshotOverride || state.snapshot;
  const scope = collaborationScope(snapshot);
  const participants = scope.participants;
  if (!participants.length && snapshot.sources?.bridge?.status !== 'ready') {
    return emptyMarkup(say("Collaboration records unavailable","暂时读不到协作记录"), snapshot.sources?.bridge?.detail || say("Inspect the bridge source to understand why collaboration records cannot be read.","请在项目资料里查看协作数据是否可用。"), 'project', say("Inspect project sources","查看数据来源"), 'map');
  }
  if (!participants.length) {
    return emptyMarkup(say("No recorded connections yet","还没有交流记录"), say("Connections appear when tasks and messages name their participants. Adjust the filters or create the first task.","团队开始协作后，这里会展示成员之间的联系。你也可以清空筛选或新建任务。"), 'clear', say("Clear filters","重置筛选"), 'map');
  }
  const n = participants.length;
  let width = 720;
  let height = large ? 450 : 380;
  let rx = 216, ry = large ? 130 : 112;
  if (n >= 4) {
    const minChord = 118;
    const rMin = Math.ceil(minChord / (2 * Math.sin(Math.PI / n)));
    rx = Math.max(212, Math.min(270, rMin + 24));
    ry = Math.max(large ? 132 : 112, Math.min(208, rMin));
    width = Math.max(820, rx * 2 + 416);
    height = Math.max(large ? 470 : 424, ry * 2 + 236);
  }
  const cx = Math.round(width / 2);
  const cy = n === 3 ? Math.round(height / 2) + 26 : Math.round(height / 2);
  const nodes = participants.map((participant, index) => {
    let x = cx, y = cy, labelPos = 'bottom';
    if (n === 1) {
      x = cx; y = Math.round(height / 2) - 18; labelPos = 'bottom';
    } else if (n === 2) {
      x = index === 0 ? 196 : 524;
      y = Math.round(height / 2) - 12;
      labelPos = 'bottom';
    } else if (n === 3) {
      const positions = [
        { x: 360, y: large ? 128 : 114, labelPos: 'top' },
        { x: 176, y: large ? 326 : 268, labelPos: 'bottom' },
        { x: 544, y: large ? 326 : 268, labelPos: 'bottom' },
      ];
      ({ x, y, labelPos } = positions[index]);
    } else {
      const angle = -Math.PI / 2 + index * ((2 * Math.PI) / n);
      const cosA = Math.cos(angle), sinA = Math.sin(angle);
      x = Math.round(cx + cosA * rx);
      y = Math.round(cy + sinA * ry);
      labelPos = sinA < -0.5 ? 'top' : sinA > 0.5 ? 'bottom' : cosA >= 0 ? 'right' : 'left';
    }
    return { ...participant, x, y, labelPos, slot: agentSlot(participant.id), contextOnly: scope.isFiltered && !scope.matchedIds.has(participant.id) };
  });
  const nodeMap = new Map(nodes.map(node => [node.id, node]));
  const edges = scope.edges.filter(edge => nodeMap.has(edge.from) && nodeMap.has(edge.to));
  const maxCount = Math.max(1, ...edges.map(edge => Number(edge.count) || 0));
  const attentionMap = attentionByParticipant(snapshot);
  const selectedParticipant = state.selection?.type === 'participant' ? state.selection.id : null;
  const selectedExchange = state.selection?.type === 'exchange' ? state.selection : null;
  const selectedNodePeers = new Set();
  if (selectedParticipant && nodeMap.has(selectedParticipant)) {
    selectedNodePeers.add(selectedParticipant);
    for (const edge of edges) {
      if (edge.from === selectedParticipant || edge.to === selectedParticipant) {
        selectedNodePeers.add(edge.from);
        selectedNodePeers.add(edge.to);
      }
    }
  } else if (selectedExchange && edges.some(edge => edge.from === selectedExchange.from && edge.to === selectedExchange.to)) {
    selectedNodePeers.add(selectedExchange.from);
    selectedNodePeers.add(selectedExchange.to);
  }
  const hasSelection = selectedNodePeers.size > 0;

  const markerSlots = ['slot-1','slot-2','slot-3','slot-4','slot-5','slot-6'];
  const defs = `<defs>${markerSlots.map(slot => `<marker id="arrow-${slot}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1.5 8.5 5 1 8.5Z" class="arrow-head ${slot}"/></marker>`).join('')}</defs>`;

  let fieldBackdrop;
  if (n >= 4) {
    fieldBackdrop = `<g class="field-guides" aria-hidden="true">
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" class="field-ring"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${Math.round(rx * 0.52)}" ry="${Math.round(ry * 0.52)}" class="field-ring subtle"/>
    </g>`;
  } else if (n === 3) {
    const topY = nodes[0].y, botY = nodes[1].y;
    const eRy = Math.round(((botY - topY) * 2) / 3);
    const eCy = topY + eRy;
    fieldBackdrop = `<g class="field-guides" aria-hidden="true">
      <ellipse cx="${cx}" cy="${eCy}" rx="212" ry="${eRy}" class="field-ring"/>
      <ellipse cx="${cx}" cy="${eCy}" rx="110" ry="${Math.round(eRy * 0.52)}" class="field-ring subtle"/>
    </g>`;
  } else if (n === 2) {
    fieldBackdrop = `<g class="field-guides" aria-hidden="true">
      <ellipse cx="${cx}" cy="${nodes[0].y}" rx="164" ry="${large ? 76 : 64}" class="field-ring subtle"/>
    </g>`;
  } else {
    fieldBackdrop = `<g class="field-guides" aria-hidden="true">
      <circle cx="${nodes[0].x}" cy="${nodes[0].y}" r="88" class="field-ring"/>
      <circle cx="${nodes[0].x}" cy="${nodes[0].y}" r="132" class="field-ring subtle"/>
    </g>`;
  }

  let defaultReadout = say("Select any participant or directed flow arrow to inspect recorded work and messages.","点成员查看任务，点箭头查看往来消息。");
  const edgeMarkup = edges.map(edge => {
    const from = nodeMap.get(edge.from), to = nodeMap.get(edge.to);
    const slot = from.slot;
    const isExactExchange = Boolean(selectedExchange && selectedExchange.from === edge.from && selectedExchange.to === edge.to);
    const isSelected = isExactExchange || Boolean(selectedParticipant && (edge.from === selectedParticipant || edge.to === selectedParticipant));
    const strokeW = Number((1.8 + 3.0 * Math.sqrt((Number(edge.count) || 0) / maxCount)).toFixed(1));
    const countText = count(edge.count);
    const pillW = Math.max(28, countText.length * 8 + 16);
    const readout = chinese ? `${person(edge.from)} → ${person(edge.to)}，${countText} 条消息。点击查看往来内容。` : `${person(edge.from)} → ${person(edge.to)} · ${countText} recorded ${chinese ? '条消息' : edge.count === 1 ? 'message' : 'messages'} · Last ${relativeDate(edge.lastAt).toLowerCase()} · Click to inspect exchange`;
    if (isExactExchange) defaultReadout = readout;
    if (from.id === to.id) {
      let lx, ly, d;
      if (n >= 4) {
        const radAngle = Math.atan2(from.y - cy, from.x - cx);
        const labelAngle = from.labelPos === 'top' ? -Math.PI / 2 : from.labelPos === 'bottom' ? Math.PI / 2 : from.labelPos === 'right' ? 0 : Math.PI;
        const diff = Math.atan2(Math.sin(radAngle - labelAngle), Math.cos(radAngle - labelAngle));
        const minClear = from.labelPos === 'top' || from.labelPos === 'bottom' ? 1.18 : 1.14;
        const loopAngle = Math.abs(diff) < minClear ? labelAngle + (diff >= 0 ? minClear : -minClear) : radAngle;
        const ux = Math.cos(loopAngle), uy = Math.sin(loopAngle);
        const px = -uy, py = ux;
        const sx = from.x + Math.round(Math.cos(loopAngle - 0.44) * 38);
        const sy = from.y + Math.round(Math.sin(loopAngle - 0.44) * 38);
        const ex = from.x + Math.round(Math.cos(loopAngle + 0.44) * 43);
        const ey = from.y + Math.round(Math.sin(loopAngle + 0.44) * 43);
        const c1x = from.x + Math.round(ux * 84 - px * 34);
        const c1y = from.y + Math.round(uy * 84 - py * 34);
        const c2x = from.x + Math.round(ux * 84 + px * 34);
        const c2y = from.y + Math.round(uy * 84 + py * 34);
        lx = Math.round(0.125 * sx + 0.375 * c1x + 0.375 * c2x + 0.125 * ex);
        ly = Math.round(0.125 * sy + 0.375 * c1y + 0.375 * c2y + 0.125 * ey);
        d = `M${sx},${sy} C${c1x},${c1y} ${c2x},${c2y} ${ex},${ey}`;
      } else {
        const rightSide = from.labelPos === 'top';
        lx = rightSide ? from.x + 86 : from.x;
        ly = rightSide ? from.y + 4 : Math.max(26, from.y - 90);
        d = rightSide
          ? `M${from.x + 34},${from.y - 16} C${from.x + 108},${from.y - 44} ${from.x + 108},${from.y + 52} ${from.x + 34},${from.y + 24}`
          : `M${from.x - 24},${from.y - 30} C${from.x - 86},${from.y - 114} ${from.x + 86},${from.y - 114} ${from.x + 24},${from.y - 30}`;
      }
      return `<g class="graph-edge ${slot} ${isSelected ? 'selected' : ''}" role="button" tabindex="0" data-action="exchange" data-from="${esc(edge.from)}" data-to="${esc(edge.to)}" data-readout="${esc(readout)}" aria-label="${esc(readout)}"><title>${esc(readout)}</title><path class="edge-hit" d="${d}"/><path class="map-edge ${slot}" d="${d}" stroke-width="${strokeW}" marker-end="url(#arrow-${slot})"/><g class="edge-pill ${slot}" transform="translate(${lx},${ly})"><rect x="${-Math.round(pillW/2)}" y="-12" width="${pillW}" height="24" rx="12"/><text y="4.5" text-anchor="middle">${esc(countText)}</text></g></g>`;
    }
    const dx = to.x - from.x, dy = to.y - from.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / length, uy = dy / length;
    const trimStart = Math.min(43, Math.floor(length * 0.34));
    const trimEnd = Math.min(48, Math.floor(length * 0.38));
    const startX = Math.round(from.x + ux * trimStart), startY = Math.round(from.y + uy * trimStart);
    const endX = Math.round(to.x - ux * trimEnd), endY = Math.round(to.y - uy * trimEnd);
    const bidirectional = edges.some(other => other.from === edge.to && other.to === edge.from);
    const curve = bidirectional ? Math.max(36, Math.round(pillW * 0.95)) : 14;
    const ctrlX = Math.round((startX + endX) / 2 - uy * curve);
    const ctrlY = Math.round((startY + endY) / 2 + ux * curve);
    const t = bidirectional ? 0.45 : 0.5;
    const u = 1 - t;
    const midX = Math.round(u * u * startX + 2 * u * t * ctrlX + t * t * endX);
    const midY = Math.round(u * u * startY + 2 * u * t * ctrlY + t * t * endY);
    const d = `M${startX},${startY} Q${ctrlX},${ctrlY} ${endX},${endY}`;
    return `<g class="graph-edge ${slot} ${isSelected ? 'selected' : ''}" role="button" tabindex="0" data-action="exchange" data-from="${esc(edge.from)}" data-to="${esc(edge.to)}" data-readout="${esc(readout)}" aria-label="${esc(readout)}"><title>${esc(readout)}</title><path class="edge-hit" d="${d}"/><path class="map-edge ${slot}" d="${d}" stroke-width="${strokeW}" marker-end="url(#arrow-${slot})"/><g class="edge-pill ${slot}" transform="translate(${midX},${midY})"><rect x="${-Math.round(pillW/2)}" y="-12" width="${pillW}" height="24" rx="12"/><text y="4.5" text-anchor="middle">${esc(countText)}</text></g></g>`;
  }).join('');

  const ringRadius = 38;
  const ringCircumference = Math.round(2 * Math.PI * ringRadius);
  const nodeMarkup = nodes.map(node => {
    const isSelected = selectedParticipant === node.id;
    const isSelectionPeer = !isSelected && selectedNodePeers.has(node.id);
    const hasTotal = node.taskCount !== null && node.taskCount !== undefined;
    const hasActive = node.activeTaskCount !== null && node.activeTaskCount !== undefined;
    const totalTasks = hasTotal ? Number(node.taskCount) : null;
    const activeTasks = hasActive ? Number(node.activeTaskCount) : null;
    const activeDash = totalTasks && activeTasks > 0 ? Math.max(10, Math.round((Math.min(activeTasks, totalTasks) / totalTasks) * ringCircumference)) : 0;
    const attentionCount = attentionMap.get(node.id) || 0;
    const fullRoleText = (node.roles || []).slice(0, 2).map(label).join(' / ') || say("Role not recorded","未记录角色");
    const maxNameUnits = node.labelPos === 'left' || node.labelPos === 'right' ? 15 : 24;
    const maxRoleUnits = node.labelPos === 'left' || node.labelPos === 'right' ? 16 : 26;
    const displayName = fitSvgText(person(node.id), maxNameUnits);
    const displayRole = fitSvgText(fullRoleText, maxRoleUnits);
    const attentionNote = attentionCount ? ` · ${attentionCount} ${attentionCount === 1 ? 'item needs' : 'items need'} attention` : '';
    const readout = chinese ? `${person(node.id)}，${fullRoleText}，${count(totalTasks)} 项任务，${count(activeTasks)} 项未完成` : `${person(node.id)} · ${fullRoleText} · ${count(totalTasks)} tasks (${count(activeTasks)} open)${attentionNote} · Last recorded ${relativeDate(node.lastRecordedAt).toLowerCase()}`;
    if (isSelected) defaultReadout = readout;
    const anchor = node.labelPos === 'right' ? 'start' : node.labelPos === 'left' ? 'end' : 'middle';
    const textX = node.labelPos === 'right' ? 54 : node.labelPos === 'left' ? -54 : 0;
    const labelY = node.labelPos === 'top' ? -82 : node.labelPos === 'bottom' ? 60 : -10;
    const roleY = node.labelPos === 'top' ? -65 : node.labelPos === 'bottom' ? 77 : 7;
    const metaY = node.labelPos === 'top' ? -49 : node.labelPos === 'bottom' ? 94 : 24;
    return `<g class="graph-node ${node.slot} ${isSelected ? 'selected' : ''} ${isSelectionPeer ? 'selection-peer' : ''} ${node.contextOnly ? 'context-peer' : ''}" role="button" tabindex="0" data-action="participant" data-id="${esc(node.id)}" data-readout="${esc(readout)}" aria-label="Inspect ${esc(person(node.id))}, ${esc(count(totalTasks))} recorded tasks, ${esc(count(activeTasks))} open${esc(attentionNote)}" transform="translate(${node.x},${node.y})">
      <title>${esc(readout)}</title>
      <circle class="node-halo" r="46"/>
      <circle class="node-ring-track" r="${ringRadius}"/>
      ${activeDash ? `<circle class="node-ring-active ${node.slot}" r="${ringRadius}" stroke-dasharray="${activeDash} ${ringCircumference}" transform="rotate(-90)"/>` : ''}
      <circle class="node-disc" r="32"/>
      <text class="node-glyph ${node.slot}" y="5.5">${esc(initials(node.id))}</text>
      ${attentionCount ? `<g class="node-alert" transform="translate(26,-26)" aria-hidden="true"><circle r="11"/><text y="4.5" text-anchor="middle">${esc(attentionCount)}</text></g>` : ''}
      <text class="node-label" x="${textX}" y="${labelY}" text-anchor="${anchor}">${esc(displayName)}</text>
      <text class="node-role" x="${textX}" y="${roleY}" text-anchor="${anchor}">${esc(displayRole)}</text>
      <text class="node-record" x="${textX}" y="${metaY}" text-anchor="${anchor}">${count(totalTasks)} ${say('tasks','项任务')} · ${count(activeTasks)} ${say('open','项未完成')}</text>
    </g>`;
  }).join('');

  const compact = `<div class="compact-collaboration" aria-label="${say("Recorded participants and directed messages","参与成员和消息方向")}">
    <div class="compact-participants">${participants.map(participant => {
      const attn = attentionMap.get(participant.id) || 0;
      return `<button type="button" class="compact-participant ${selectedParticipant === participant.id ? 'selected' : ''}" data-action="participant" data-id="${esc(participant.id)}" aria-label="Inspect ${esc(person(participant.id))}${attn ? `, ${attn} attention items` : ''}">${avatar(participant.id, true)}<span class="compact-participant-copy"><strong>${esc(person(participant.id))}${attn ? ` <span class="compact-alert-count">${esc(attn)}</span>` : ''}</strong><span>${esc((participant.roles || []).map(label).join(' / ') || say("Role not recorded","未记录角色"))}</span><small>${count(participant.taskCount)} ${say('recorded tasks','项任务')} · ${count(participant.activeTaskCount)} ${say('open','项未完成')}</small></span>${icon('info')}</button>`;
    }).join('')}</div>
    <section class="compact-exchanges"><h3>${say("Directed messages","消息往来")}</h3>${edges.length ? edges.map(edge => {
      const selected = Boolean(selectedExchange && selectedExchange.from === edge.from && selectedExchange.to === edge.to);
      return `<button type="button" class="compact-exchange ${selected ? 'selected' : ''}" data-action="exchange" data-from="${esc(edge.from)}" data-to="${esc(edge.to)}" aria-label="Inspect ${esc(person(edge.from))} to ${esc(person(edge.to))}: ${esc(count(edge.count))} recorded messages"><span class="compact-peer">${avatar(edge.from)}<strong>${esc(person(edge.from))}</strong></span><span class="compact-direction">${icon('arrow')}</span><span class="compact-peer">${avatar(edge.to)}<strong>${esc(person(edge.to))}</strong></span><span class="compact-exchange-count"><strong>${count(edge.count)}</strong><small>${edge.count === 1 ? 'msg' : 'msgs'}</small></span></button>`;
    }).join('') : `<p class="hint">${say("No recorded messages between the selected participants.","这些成员之间还没有消息记录。")}</p>`}</section>
  </div>`;

  return `<div class="desktop-collaboration"><svg class="collaboration-graph ${large ? 'large' : ''} ${hasSelection ? 'has-selection' : ''}" viewBox="0 0 ${width} ${height}" role="group" aria-label="${say("Recorded collaboration graph","团队协作图")}">${defs}${fieldBackdrop}${edgeMarkup}${nodeMarkup}</svg><div class="map-readout" id="map-readout" data-default-readout="${esc(defaultReadout)}" aria-live="polite">${esc(defaultReadout)}</div></div>${compact}`;
}

function exchangeMatrix(snapshotOverride = null) {
  const snapshot = snapshotOverride || state.snapshot;
  const scope = collaborationScope(snapshot);
  const participants = scope.participants;
  if (!participants.length) return graph(false, snapshot);
  const edgeMap = new Map();
  let maxCount = 0;
  for (const edge of scope.edges) {
    const key = `${edge.from}::${edge.to}`;
    const value = Number(edge.count) || 0;
    edgeMap.set(key, edge);
    if (value > maxCount) maxCount = value;
  }
  const colTotals = new Map(participants.map(p => [p.id, 0]));
  let defaultReadout = scope.isFiltered
    ? 'Showing exchanges involving matching participants; — marks pairs outside the active filter.'
    : say("Hover or select any matrix cell to inspect directed exchanges between sender and recipient.","点表格中的数字，查看对应成员的消息。");
  const rows = participants.map(sender => {
    let rowTotal = 0;
    const cells = participants.map(recipient => {
      const inScope = !scope.isFiltered || scope.matchedIds.has(sender.id) || scope.matchedIds.has(recipient.id);
      if (!inScope) {
        return `<td class="matrix-out-of-scope" data-row="${esc(sender.id)}" data-col="${esc(recipient.id)}" data-readout="${esc(`${person(sender.id)} → ${person(recipient.id)} · Outside active participant filter`)}" aria-label="${say("Outside active participant filter","未选中的成员")}" title="${say("Outside active participant filter","未选中的成员")}">—</td>`;
      }
      const edge = edgeMap.get(`${sender.id}::${recipient.id}`);
      const value = edge ? Number(edge.count) || 0 : 0;
      rowTotal += value;
      colTotals.set(recipient.id, (colTotals.get(recipient.id) || 0) + value);
      if (sender.id === recipient.id && !value) {
        return `<td class="matrix-self" data-row="${esc(sender.id)}" data-col="${esc(recipient.id)}" data-readout="${esc(`${person(sender.id)} · No self-directed messages recorded`)}" aria-label="${say("Same participant","同一成员")}">·</td>`;
      }
      if (!value) {
        return `<td class="matrix-zero" data-row="${esc(sender.id)}" data-col="${esc(recipient.id)}" data-readout="${esc(`${person(sender.id)} → ${person(recipient.id)} · 0 recorded messages`)}">0</td>`;
      }
      const heat = Math.min(4, Math.max(1, Math.ceil((value / Math.max(1, maxCount)) * 4)));
      const selected = state.selection?.type === 'exchange' && state.selection.from === sender.id && state.selection.to === recipient.id;
      const cellReadout = chinese ? `${person(sender.id)} → ${person(recipient.id)}，${count(value)} 条消息` : `${person(sender.id)} → ${person(recipient.id)} · ${count(value)} recorded ${value === 1 ? 'message' : 'messages'} · Click to inspect exchange`;
      if (selected) defaultReadout = cellReadout;
      return `<td data-row="${esc(sender.id)}" data-col="${esc(recipient.id)}"><button type="button" class="matrix-cell heat-${heat} ${agentSlot(sender.id)} ${selected ? 'selected' : ''}" data-action="exchange" data-from="${esc(sender.id)}" data-to="${esc(recipient.id)}" data-readout="${esc(cellReadout)}" title="${esc(person(sender.id))} → ${esc(person(recipient.id))}: ${esc(count(value))} recorded messages">${esc(count(value))}</button></td>`;
    }).join('');
    return `<tr data-row="${esc(sender.id)}"><th scope="row"><button type="button" class="matrix-peer ${scope.isFiltered && !scope.matchedIds.has(sender.id) ? 'context-peer' : ''}" data-action="participant" data-id="${esc(sender.id)}">${avatar(sender.id)}<span>${esc(person(sender.id))}</span></button></th>${cells}<td class="matrix-total">${esc(count(rowTotal))}</td></tr>`;
  }).join('');
  const grandTotal = [...colTotals.values()].reduce((sum, n) => sum + n, 0);
  const totalTitle = scope.isFiltered ? ' title="Totals count only pairs involving matching participants"' : '';
  return `<div class="exchange-matrix-wrap">
    <div class="matrix-scale-bar">
      <span class="matrix-scale-legend" aria-label="${say("Exchange volume scale from low to high","消息数量从少到多")}">
        <span>${say("Low","少")}</span>
        <span class="matrix-scale-steps" aria-hidden="true">
          <span class="matrix-scale-swatch heat-1"></span>
          <span class="matrix-scale-swatch heat-2"></span>
          <span class="matrix-scale-swatch heat-3"></span>
          <span class="matrix-scale-swatch heat-4"></span>
        </span>
        <span>${say("High","多")}</span>
      </span>
      <span>${scope.isFiltered ? '— marks pairs outside the active filter' : say("Hover row and column to compare pairwise flow","指向格子可查看消息数")}</span>
    </div>
    <table class="exchange-matrix"><thead><tr><th scope="col">${say("From ↓ / To →","发送方 ↓ / 接收方 →")}</th>${participants.map(p => `<th scope="col" data-col="${esc(p.id)}"><span class="matrix-col-head ${scope.isFiltered && !scope.matchedIds.has(p.id) ? 'context-peer' : ''}"><span class="legend-dot ${agentSlot(p.id)}" aria-hidden="true"></span>${esc(person(p.id))}</span></th>`).join('')}<th scope="col" class="matrix-total-head"${totalTitle}>${say("Sent","已发送")}</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><th scope="row"${totalTitle}>${say("Received","已接收")}</th>${participants.map(p => `<td class="matrix-total" data-col="${esc(p.id)}">${esc(count(colTotals.get(p.id)))}</td>`).join('')}<td class="matrix-total grand">${esc(count(grandTotal))}</td></tr></tfoot></table>
  </div><div class="map-readout" data-default-readout="${esc(defaultReadout)}" aria-live="polite">${esc(defaultReadout)}</div>`;
}

function mapPanel(large = false) {
  const snapshot = state.snapshot;
  const scope = collaborationScope(snapshot);
  const allExchanges = snapshot.exchanges || [];
  const bridgeReady = snapshot.sources?.bridge?.status === 'ready';
  const totalCount = bridgeReady ? allExchanges.reduce((sum, item) => sum + (item.count || 0), 0) : null;
  const visibleCount = bridgeReady ? scope.edges.reduce((sum, item) => sum + (item.count || 0), 0) : null;
  const participants = scope.participants;
  const attentionMap = attentionByParticipant(snapshot);
  const hasAttention = participants.some(p => (attentionMap.get(p.id) || 0) > 0);
  const legendItems = participants.slice(0, 6).map(p => `<span class="legend-entry"><span class="legend-dot ${agentSlot(p.id)}" aria-hidden="true"></span>${esc(person(p.id))}</span>`).join('');
  const isMatrix = state.mapLayout === 'matrix';
  const footerCount = chinese ? `共 ${count(visibleCount)} 条消息` : scope.isFiltered && bridgeReady
    ? `${count(visibleCount)} in view of ${count(totalCount)} recorded exchanges`
    : `${count(totalCount)} recorded exchanges`;
  return `<section class="map-panel">
    <div class="map-header">
      <div class="map-heading-copy">
        <h2>${say("Collaboration field","成员之间的交流")}</h2>
        <p>${isMatrix ? say('Read across a row to see who received each message.', '每一行代表发送人，颜色越深表示消息越多。') : say('Thicker lines show more messages. The ring shows the share of unfinished tasks.', '连线越粗，交流越多。成员周围的圆环表示未完成任务的比例。')}</p>
      </div>
      <div class="map-controls">
        <div class="segmented" role="group" aria-label="${say("Collaboration display","协作视图")}">
          <button type="button" data-action="map-layout" data-layout="graph" class="${state.mapLayout === 'graph' ? 'active' : ''}" aria-pressed="${state.mapLayout === 'graph'}">${icon('map')}<span>${say("Graph","关系图")}</span></button>
          <button type="button" data-action="map-layout" data-layout="matrix" class="${state.mapLayout === 'matrix' ? 'active' : ''}" aria-pressed="${state.mapLayout === 'matrix'}">${icon('matrix')}<span>${say("Matrix","消息表")}</span></button>
        </div>
      </div>
    </div>
    ${legendItems ? `<div class="map-legend" aria-label="${say("Participant color key","成员颜色说明")}">${legendItems}${!isMatrix ? `<span class="legend-entry muted desktop-only"><span class="legend-ring" aria-hidden="true"></span>${say("Open task arc","未完成的任务比例")}</span>` : ''}${!isMatrix && hasAttention ? `<span class="legend-entry muted"><span class="legend-alert-dot" aria-hidden="true">!</span>${say("Needs attention","需要关注")}</span>` : ''}</div>` : ''}
    ${isMatrix ? exchangeMatrix() : graph(large)}
    <div class="map-footer">
      <span>${icon('info')} ${isMatrix ? say("Cells count directed messages from row sender to column recipient.","按行看发送人，按列看接收人。") : say('Follow an arrow to see who received the messages.', '箭头指向接收人，数字是消息数量。')}</span>
      <button type="button" class="text-button inspector-default-trigger" data-action="project">${say("Project context","项目详情")}</button>
      <span class="tabular">${footerCount}</span>
    </div>
  </section>`;
}

function phaseCompositionMarkup(tasks, { filteredNote = false } = {}) {
  if (!tasks || !tasks.length) return '';
  const preferredOrder = ['completed','in_progress','awaiting_review','awaiting_revision','ready','pending_preflight'];
  const groups = new Map();
  for (const task of tasks) {
    const key = task.phase || task.status || 'unknown';
    const segTone = key === 'ready' ? 'ready' : tone(key);
    if (!groups.has(key)) groups.set(key, { key, label: taskPhase(task), count: 0, tone: segTone });
    groups.get(key).count += 1;
  }
  const entries = [...groups.values()].sort((a, b) => {
    const ia = preferredOrder.indexOf(a.key), ib = preferredOrder.indexOf(b.key);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return b.count - a.count;
  });
  const total = tasks.length;
  const barWidth = 600, gap = 3;
  const usable = Math.max(40, barWidth - gap * Math.max(0, entries.length - 1));
  let cursorX = 0;
  const hasSelection = Boolean(state.phase);
  const segments = entries.map((entry, idx) => {
    const remaining = barWidth - cursorX - gap * (entries.length - 1 - idx);
    const w = idx === entries.length - 1 ? Math.max(6, remaining) : Math.max(8, Math.min(remaining - 6 * (entries.length - 1 - idx), Math.round((entry.count / total) * usable)));
    const x = cursorX;
    cursorX += w + gap;
    const selected = state.phase === entry.key;
    return `<rect class="phase-segment ${entry.tone} ${selected ? 'is-selected' : ''}" x="${x}" y="0" width="${Math.max(4, w)}" height="12" rx="3" role="button" tabindex="0" data-action="phase-filter" data-phase="${esc(entry.key)}" aria-pressed="${selected}" aria-label="Filter by ${esc(entry.label)}: ${esc(entry.count)} of ${esc(total)} tasks"><title>${esc(entry.label)}: ${esc(entry.count)} of ${esc(total)} tasks</title></rect>`;
  }).join('');
  return `<section class="phase-strip" aria-label="${say("Task phase distribution","任务状态分布")}">
    <div class="phase-strip-head">
      <h2>${say("Task phase flow","按状态查看")}</h2>
      <span class="phase-total tabular">${count(total)} ${chinese ? '项任务' : (total === 1 ? 'task' : 'tasks') + (filteredNote ? ' loaded' : ' in view')}</span>
    </div>
    <svg class="phase-bar-svg ${hasSelection ? 'has-selection' : ''}" viewBox="0 0 ${barWidth} 12" preserveAspectRatio="none" role="group" aria-label="${say("Proportional breakdown of tasks by recorded phase","各状态的任务占比")}">${segments}</svg>
    <div class="phase-legend">${entries.map(entry => `<button type="button" class="phase-chip ${entry.tone} ${state.phase === entry.key ? 'active' : ''}" data-action="phase-filter" data-phase="${esc(entry.key)}" aria-pressed="${state.phase === entry.key}"><span class="phase-swatch ${entry.tone}" aria-hidden="true"></span><span>${esc(entry.label)}</span><strong class="tabular">${count(entry.count)}</strong></button>`).join('')}${state.phase && entries.length === 1 ? `<button type="button" class="phase-chip reset" data-action="phase-filter" data-phase="">${say("Show all phases","全部状态")}</button>` : ''}</div>
  </section>`;
}

function runtimeTelemetryMarkup(snapshot) {
  const healthOverall = snapshot.health?.overall || 'idle';
  const components = snapshot.health?.components || [];
  const slots = snapshot.slots || {};
  const hasSlotStats = slots.maxWorkers !== null && slots.maxWorkers !== undefined && slots.inFlightRoutes !== null && slots.inFlightRoutes !== undefined;
  const maxWorkers = hasSlotStats ? Math.max(1, Number(slots.maxWorkers)) : null;
  const inFlight = hasSlotStats ? Math.max(0, Number(slots.inFlightRoutes)) : null;
  const reserved = slots.humanReservedSlots != null ? Math.max(0, Number(slots.humanReservedSlots)) : 0;
  const queueDepth = snapshot.effects?.queueDepth;
  const visibleSlots = hasSlotStats ? Math.min(maxWorkers, 12) : 0;
  const slotBlocks = hasSlotStats
    ? Array.from({ length: visibleSlots }, (_, idx) => `<span class="slot-cell ${idx < inFlight ? 'busy' : 'free'}" aria-hidden="true"></span>`).join('')
      + (maxWorkers > 12 ? `<span class="slot-overflow">+${maxWorkers - 12}</span>` : '')
      + (reserved > 0 ? `<span class="slot-divider" aria-hidden="true"></span>` + Array.from({ length: Math.min(reserved, 3) }, () => `<span class="slot-cell reserved" title="${say("Reserved human-priority slot","为手动操作预留的名额")}" aria-hidden="true"></span>`).join('') : '')
    : '';
  const slotReadout = hasSlotStats ? `${count(inFlight)}/${count(maxWorkers)}${reserved ? ` +${count(reserved)} ${say("human","人工")}` : ''}` : '—';
  const componentChips = components.length
    ? components.map(comp => `<span class="component-status ${tone(comp.status)}" title="${esc(comp.detail || label(comp.status))}"><span class="component-dot" aria-hidden="true"></span>${esc(label(comp.component))}</span>`).join('')
    : `<span class="component-status ${tone(healthOverall)}"><span class="component-dot" aria-hidden="true"></span>Health: ${esc(label(healthOverall))}</span>`;
  return `<div class="telemetry-bar" aria-label="${say("Runtime health and worker slot load","服务状态与可用名额")}">
    <div class="telemetry-group"><span class="telemetry-label">${say("Runtime","运行状态")}</span><div class="component-list">${componentChips}</div></div>
    <div class="telemetry-group"><span class="telemetry-label">${say("Worker slots","执行名额")}</span><div class="slot-meter" aria-label="${hasSlotStats ? `${count(inFlight)} of ${count(maxWorkers)} active, plus ${count(reserved)} ${say("human","人工")} reserved` : say("Worker slot load unavailable","暂时读不到执行名额")}">${slotBlocks}<span class="slot-readout tabular">${slotReadout}</span></div></div>
    <div class="telemetry-group"><span class="telemetry-label">${say("Effects queue","等待处理")}</span><strong class="telemetry-value tabular">${count(queueDepth)}</strong></div>
  </div>`;
}

function miniTask(task) {
  const modeTag = task.workMode ? `<span class="meta-tag">${esc(label(task.workMode))}${say(' run','')}</span>` : '';
  return `<button type="button" class="task-mini ${state.selection?.type === 'task' && state.selection.id === task.id ? 'selected' : ''}" data-action="task" data-id="${esc(task.id)}">
    <span class="task-state-icon ${tone(task.phase || task.status)}">${icon(task.status === 'completed' ? 'check' : 'tasks')}</span>
    <div class="task-mini-content">
      <h3>${esc(task.title || say("Untitled task","未命名任务"))}</h3>
      <div class="mini-meta">${avatar(task.assignedTo)}<span>${esc(person(task.assignedTo))}</span>${badge(task.phase || task.status, taskPhase(task))}${modeTag}</div>
    </div>
  </button>`;
}
function documentName(doc) {
  const names = {
    'charter.md':say('Study outline','研究说明'),
    'controls.md':say('Scope & permissions','范围与权限'),
    'state.md':say('Progress notes','进展记录'), 'project.md':say('Project settings','项目配置')
  };
  return names[doc.path?.split('/').pop()] || doc.title || doc.path;
}

function renderDocuments() {
  const docs = (state.snapshot?.documents || []).filter(doc => doc.exists);
  $('#project-docs').innerHTML = `<h2>${say('Project files','项目资料')}</h2>
    ${docs.slice(0,4).map(doc=>`<button type="button" class="nav-item" data-action="source" data-kind="document" data-id="${esc(doc.id)}" data-title="${esc(documentName(doc))}">${icon('document')}<span>${esc(documentName(doc))}</span></button>`).join('')}
    <button type="button" class="nav-item" data-action="project">${icon('folder')}<span>${say('All project files','全部项目资料')}</span></button>`;
}

// The first lines of controls.md may contain headings, provenance and delimiters.
// Display a short excerpt and retain the original verbatim in the source viewer.
function excerpt(raw, limit = 96) {
  const lines = String(raw || '').split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const start = lines.findIndex(line=>/^#{1,6}\s*(?:Question|Project goal|Goal|研究问题|当前问题|当前进展|研究目标|项目目标|进展摘要|Current state)/i.test(line));
  const usable = lines.slice(start < 0 ? 0 : start+1)
    .filter(line=>! /^(?:#|---|\||<|\x60{3}|Source: user-provided|This snapshot was created|Read controls\.md)/i.test(line))
    .map(line=>line.replace(/^[-*+]\s+/, '').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*\x60]/g,'').trim()).filter(Boolean);
  const text = usable[0] || '';
  return Array.from(text).length > limit ? Array.from(text).slice(0,limit).join('') + '…' : text;
}

function projectStory(snapshot) {
  const question = excerpt(snapshot.project?.question, 94);
  const summary = excerpt(snapshot.project?.currentStatePreview, 134);
  const sample = isEstuaryDemo(snapshot);
  const title = question || say('Which research question is worth pursuing?', '什么问题值得投入下一轮研究？');
  const next = summary || say('Ask the team to find where current methods fall short, propose new mechanisms and design a small test to compare them.', '让团队分头寻找已有方法的改进空间，提出新的解释，再设计一个小实验来区分它们。');
  return `<section class="project-story${sample ? ' estuary' : ''}" aria-labelledby="project-goal">
    <div class="story-copy">
      <div class="story-label">${icon('compass')}${question ? say('Research question','研究问题') : say('Research discovery','科研选题')}</div>
      <h2 id="project-goal">${esc(title)}</h2>
      <p>${esc(next)}</p>
      <div class="story-actions">
        <button type="button" class="button primary" id="discover-button" data-action="discover">${icon('lineage')}${discoverLabel()}</button>
        <button type="button" class="story-action" data-action="project">${say('Project details','项目详情')}${icon('right')}</button>
      </div>
    </div>
  </section>`;
}

function isEstuaryDemo(snapshot) {
  return snapshot.mode === 'demo' && snapshot.project?.path === '/fictional/estuary-observatory';
}

function sampleProposal() {
  const sections = [
    [say('Why it matters','研究价值'),say('A false alarm could trigger a costly field visit. When should a reading prompt a second check?', '误报会增加现场采样成本。什么情况下值得派人复测？')],
    [say('Novelty to check','待核实的新意'),say('Could modeling when readings go missing improve calibration over methods that use only the recorded values?', '在只用现有读数校准的基础上，加入对缺失时机的建模，能否提高校准精度？')],
    [say('Competing explanations','竞争解释'),say('The sensor may read too high, or readings may be missing more often at low values.', '可能是仪器偏高，也可能是低读数更容易缺失，拉高了均值。')],
    [say('Cheapest test','最低成本检验'),say('Compare readings with a stable reference at the same times. Does the difference grow too?', '用相同时刻的参考仪器读数作对照。均值上升时，两台仪器的差值也变大了吗？')]
  ];
  return `<section class="desk-panel proposal-example" aria-labelledby="proposal-title">
    <header><h2 id="proposal-title">${say('Can gaps in the data mimic sensor drift?', '数据缺失也会让传感器看起来失准吗？')}</h2>
      <span>${say('Sample proposal · untested','示例提案 · 尚未验证')}</span></header>
    <dl>${sections.map(([label, text]) => `<div><dt>${label}</dt><dd>${text}</dd></div>`).join('')}</dl>
    <button type="button" class="text-button" data-action="try-probe">${say('Try the comparison with four readings','用四个读数试做对照')}${icon('right')}</button>
  </section>`;
}

// Synthetic values only. The reference and sensor observe the same instants.
// Vary the sampling pattern independently of a constant instrument offset.
function showProbe() {
  openDialog(`${dialogHeader('',say('Two ways to raise the average','均值升高，原因相同吗？'),say(
    'Four simulated readings start at 8, 8, 12 and 12. Their average is 10. Change one condition at a time.',
    '先看四个模拟读数，8、8、12、12，平均值为 10。每次改变一个条件，看看会发生什么。'))}
    <div class="dialog-body probe-lab">
      <label><input type="checkbox" id="probe-mask" checked> ${say('Omit both low readings','让两次低读数缺失')}</label>
      <label><input type="checkbox" id="probe-bias"> ${say('Raise every sensor reading by 2','让仪器的每次读数偏高 2')}</label>
      <div id="probe-result" aria-live="polite"></div>
      <p class="hint">${say('The example assumes a reliable reference. For a field study, test how few paired observations can still distinguish drift from selective gaps.', '这里假定参考仪器可靠。下一步可以研究，最少需要多少次同步测量，才能区分仪器漂移和选择性缺失？')}</p>
    </div><footer class="dialog-footer"><button class="button primary" type="button" data-action="discover" data-probe="sampling" data-focus="gap">${discoverLabel()}${icon('right')}</button></footer>`);
  const mask = $('#probe-mask'), bias = $('#probe-bias');
  function calculate() {
    const reference = [8, 8, 12, 12];
    const readings = reference.map((value, i) => mask.checked && i < 2 ? null : value + (bias.checked ? 2 : 0));
    const available = readings.filter(value => value != null);
    const average = list => list.reduce((sum, x) => sum + x, 0) / list.length;
    const paired = readings.flatMap((value, i) => value == null ? [] : [value - reference[i]]);
    const difference = average(paired);
    const row = (name, list) => `<tr><th scope="row">${name}</th>${list.map(x=>`<td>${x ?? '—'}</td>`).join('')}</tr>`;
    const conclusion = mask.checked
      ? (bias.checked ? say('Both effects raise the mean. Only the instrument offset appears in the paired differences.', '两种因素都拉高了均值。与参考仪器逐次相减后，只剩下仪器偏差。')
        : say('The average rose even though every recorded reading matches the reference. Try keeping all readings and adding the offset instead.', '均值上升了，但留下的读数与参考仪器完全一致。试试取消缺失，单独加入仪器偏差。'))
      : (bias.checked ? say('The mean is also 12 when only the instrument changes. The paired difference reveals the offset.', '仅仪器偏高时，均值也是 12。这次同步差值变成了 2，能看出仪器偏差。')
        : say('Both instruments agree. This is the starting point for the comparison.', '两台仪器的读数完全一致。这是对照的起点。'));
    $('#probe-result').innerHTML = `<table><thead><tr><th>${say('Reading','观测次序')}</th><th>1</th><th>2</th><th>3</th><th>4</th></tr></thead>
      <tbody>${row(say('Reference','参考仪器'),reference)}${row(say('Sensor','待测仪器'),readings)}</tbody></table>
      <div class="probe-values"><div>${say('Sensor mean','读数均值')}<strong id="probe-mean">${average(available)}</strong></div>
      <div>${say('Mean paired difference','同步差值的均值')}<strong id="probe-delta">${difference}</strong></div></div>
      <p>${conclusion}</p>`;
  }
  mask.addEventListener('change', calculate);
  bias.addEventListener('change', calculate);
  calculate();
}

function attentionCopy(item) {
  const demo = state.snapshot?.mode === 'demo';
  const taskName = state.snapshot?.recentTasks?.find(task=>task.id===item.taskId)?.title;
  const reasons = {
    'person/permission_delta':['lock','amber',say('Check access','确认范围'),say('Review the requested access before sharing any additional files.', '确认哪些文件可以交给团队。新增权限需要你同意。')],
    'person/review':['review','iris',say('Review a result','复核结果'),say('Read the result and tell the team what to keep or revise.', '检查这份结果，告诉团队哪些可以保留、哪些需要修改。')],
    'person/answer':['message','amber',say('Answer a question','回答问题'), say('The team needs a decision before this task can continue.', '团队需要你的意见，才能继续这项任务。')],
    'person/stall_detected':['clock','amber',say('Check progress','查看进展'),say('No recent progress was recorded. Check the last message before retrying.', '这项任务近期没有进展，请先看看最后一条消息。')],
    'person/delivery_failed':['warning','red',say('Message not delivered','消息未送达'),say('The message could not be delivered. Check the recipient before retrying.', '这条消息没有送达。请核对接收人，再决定是否重试。')],
    'observe/would_dispatch':['send','teal',say('Review a suggestion','查看建议'),say('Review the suggested recipient before authorizing the next step.', '团队建议将这项工作交给下一位成员，确认后才会安排。')]
  };
  let [symbol, color, action, reason] = reasons[item.stage] || ['info','teal',say('View details','查看详情'),item.preview || ''];
  let title = taskName || item.title || action;
  if (item.reasonCode === 'default_updated') {
    title = say('A project template changed','项目模板有更新');
    reason = say('Your documents are unchanged. See project details to compare versions.', '你的文档已保留。可以查看新版模板有哪些变化。');
    action = say('See changes','查看变化');
  } else if (demo && item.taskId === 'task-107') {
    title = say('Can the team read the calibration log?', '允许团队查看校准记录吗？');
    reason = say('The log is outside the files Codex can currently read.', '这份记录不在 Codex 目前可以读取的范围内。');
  } else if (demo && item.taskId === 'task-102') {
    title = say('Check how missing readings affect the result','缺失的读数会影响结论吗？');
    reason = say('Claude Code found a counterexample and needs a second look.', 'Claude Code 找到了一个反例，等你复核。');
  } else if (demo && item.taskId === 'task-106') {
    title = say('Should the team plan a comparison?', '下一步要做对照实验吗？');
    reason = say('Antigravity can draft a plan to compare two conditions.', '团队建议由 Antigravity 设计两组对照方案。');
  } else if (item.humanAction?.question) reason = item.humanAction.question;
  else if (item.stage==='person/answer' && item.preview) reason=item.preview;
  return { symbol, color, title, reason, action };
}
function inboxMarkup(snapshot) {
  const items = snapshot.attention || [];
  const ready = snapshot.sources?.bridge?.status === 'ready';
  const rows = items.map((item,index)=>{
    const {symbol,color,title,reason,action} = attentionCopy(item);
    return `<button type="button" class="decision-row" data-action="review-attention" data-index="${index}">
      <span class="decision-icon ${color}">${icon(symbol)}</span>
      <span class="decision-content"><strong>${esc(title)}</strong><span>${esc(reason)}</span></span>
      <span class="decision-link">${esc(action)}${icon('right')}</span></button>`;
  });
  let body = rows.slice(0,3).join('');
  if (rows.length > 3) body += `<details class="more-decisions"><summary>${say('More to review','更多待确认事项')} (${rows.length-3})</summary>${rows.slice(3).join('')}</details>`;
  if (!items.length) {
    const error = !ready && !['missing','empty'].includes(snapshot.sources?.bridge?.status);
    const title = ready ? say('You’re all caught up','目前没有需要你处理的事') : error ? say('Task records are unavailable','暂时读不到任务记录') : say('No tasks yet','还没有任务记录');
    const text = ready ? say('When someone needs your input, their question will appear here.', '如果团队需要你的意见，问题会出现在这里。') : error ? say('Check the project sources before deciding what needs attention.', '请先检查项目数据来源，再判断是否需要处理。') : say('Create a task to start keeping a record of the work.', '先创建一项任务，后续需要你决定的事情会出现在这里。');
    body = emptyMarkup(title,text,error?'project':ready?'refresh':'create',error?say('Check sources','查看来源'):ready?say('Refresh','刷新'):say('New task','新建任务'),error?'warning':ready?'check':'tasks');
  }
  return `<section class="desk-panel decisions"><header><h2>${say('Needs your input','等你确认')}${items.length ? `<span class="count-bubble">${items.length}</span>` : ''}</h2>
    <button type="button" data-action="guide" class="help-question" aria-label="${say('How to review requests','如何处理待确认事项')}">${icon('help')}</button></header>${body}</section>`;
}

function progressMarkup(snapshot) {
  const rows = snapshot.recentTasks || [];
  const partial = snapshot.truncated?.tasks > 0;
  const groups = [
    ['completed',say('Finished','已完成')],['in_progress',say('In progress','进行中')],
    ['awaiting_review',say('For review','待复核')],['awaiting_revision',say('To revise','待修改')],
    ['ready',say('Ready','可开始')],['pending_preflight',say('To check','待检查')]
  ];
  const distribution = new Map();
  for (const task of rows) {
    const key = task.phase || task.status || 'unknown';
    distribution.set(key, (distribution.get(key) || 0) + 1);
    if (!groups.some(([name])=>name===key)) groups.push([key,taskPhase(task)]);
  }
  let offset=0;
  const arcs=[],legend=[];
  groups.forEach(([phase,title],i)=>{
    const n=distribution.get(phase);
    if (!n) return;
    const percent=100*n/rows.length, gap=distribution.size>1?Math.min(.85,percent/5):0;
    arcs.push(`<circle class="ring-${i%7}" cx="62" cy="62" r="53" pathLength="100" stroke-dasharray="${percent-gap} ${100-percent+gap}" stroke-dashoffset="${-offset}"/>`);
    offset += percent;
    legend.push(`<button type="button" class="legend-row" data-action="see-phase" data-phase="${esc(phase)}"><i class="ring-${i%7}"></i><span>${esc(title)}</span><strong>${n}</strong></button>`);
  });
  return `<section class="desk-panel progress-panel"><header><h2>${partial?say('Latest tasks','近期任务进度'):say('Task progress','任务进度')}</h2><a href="#tasks">${say('All tasks','全部任务')}${icon('right')}</a></header>
    ${rows.length ? `<div class="task-distribution"><div class="progress-ring">
    <svg viewBox="0 0 124 124" aria-hidden="true">${arcs.join('')}</svg>
    <div><strong>${count(rows.length)}</strong><span>${partial?say('recent','近期任务'):say('tasks','项任务')}</span></div></div>
    <div class="progress-key">${legend.join('')}</div></div>` :
    `<div class="desk-empty">${icon('tasks')}<p>${snapshot.totals?.tasks==null ? say('No task data to display yet.','暂时没有可展示的任务数据。'):say('Your task breakdown will appear here.', '创建任务后，在这里查看各项进展。')}</p></div>`}
    ${partial ? `<p class="hint">${say('Showing only recent records from','只统计最近加载的任务，全部任务共')} ${count(snapshot.totals.tasks)}${say(' tasks.', ' 项。')}</p>` : ''}</section>`;
}

function updatesMarkup(snapshot) {
  const updates=(snapshot.recentActivity||[]).slice(0,5);
  return `<section class="desk-panel desk-updates"><header><h2>${say('Latest updates','最近动态')}</h2><a href="#activity">${say('All updates','查看全部')}${icon('right')}</a></header>
    ${updates.map(item=>`<button class="update-row" type="button" data-action="event" data-id="${esc(item.id)}" data-kind="${esc(item.kind)}" data-task="${esc(item.taskId || '')}">
      ${avatar(item.actor)}<span><strong>${esc(person(item.actor))}</strong><span class="update-verb">${esc(label(item.kind))}</span><span class="update-title">${esc(item.title || item.preview)}</span></span>${time(item.createdAt)}</button>`).join('') ||
      `<p class="desk-empty">${say('Messages, changes and reviews will appear here as the work progresses.', '有了新的消息、修改或检查结果，你会在这里看到。')}</p>`}</section>`;
}
function findingsMarkup(snapshot) {
  const recent=(snapshot.recentEvidence || []).filter(item=>!['withdrawn','superseded'].includes(item.recordState)).slice(0,3);
  return `<section class="desk-panel findings-panel"><header><h2>${say('Recent findings','最新发现')}</h2><a href="#evidence">${say('All findings','查看全部')}${icon('right')}</a></header>
    ${recent.map(item=>`<button class="finding-row" type="button" data-action="evidence" data-id="${esc(item.id)}">
      <span class="finding-icon">${icon(item.kind==='source'?'document':item.kind==='decision'?'check':'book')}</span>
      <span><strong>${esc(item.title)}</strong><small>${esc(label(item.kind))} · ${esc(label(item.claimStatus || item.recordState))}</small></span></button>`).join('') ||
      `<p class="desk-empty">${say('Research notes and their sources will appear here.', '记录研究发现后，你可以从这里查看依据和原文。')}</p>`}</section>`;
}
function discoveryChoices() {
  return [
    ['gap','book',say('Improve an existing method','改进已有方法'),say('Find a condition where even the strongest approach falls short. What change could solve that problem?', '现有最好的方法在哪些条件下仍然表现不佳？可以改进哪个环节来解决这个问题？')],
    ['anomaly','lineage',say('Explain an unexpected result','解释一个反常结果'),say('Consider two mechanisms that could explain the same observation. Find a prediction where they disagree.', '提出两种都能解释现象的机制，找出它们会给出不同预测的条件。')],
    ['challenge','review',say('Design a decisive test','设计一个关键检验'),say('Find the simplest comparison that would distinguish your idea from its strongest rival. Explain what each result would teach us.', '设计一个小规模对照，把你的想法与最有力的替代解释区分开。说明每种结果能教会我们什么。')]
  ];
}
function starterMarkup() {
  return `<section class="desk-panel starters"><header><h2>${say('Where would you like to start?', '从哪条线索开始？')}</h2></header>
    <p class="hint">${say('Choose a starting point, then add your own question. The team will be asked to weigh significance, novelty and competing explanations.', '选择切入点，再补充你的研究问题。团队会评估研究价值、核实新意，并比较不同解释。')}</p>
    ${discoveryChoices().map(([key,symbol,title,body])=>`<button class="decision-row" type="button" data-action="discover" data-focus="${key}">
      <span class="decision-icon">${icon(symbol)}</span><span class="decision-content"><strong>${title}</strong><span>${body}</span></span>
      <span class="decision-link">${say('Use this focus','选择方向')}${icon('right')}</span></button>`).join('')}
    <button class="text-button" type="button" data-action="guide">${icon('help')}${say('How tasks and reviews work','看看怎样分工与复核')}</button></section>`;
}
function renderOverview() {
  const snapshot = state.snapshot;
  const paused = snapshot.control?.paused === true;
  const firstVisit = !snapshot.attention?.length && !snapshot.recentTasks?.length &&
    !snapshot.recentActivity?.length && !snapshot.recentEvidence?.length &&
    Object.values(snapshot.sources || {}).every(source=>['ready','missing','empty'].includes(source.status));
  $('#content').innerHTML = `${paused ? `<div class="hold-note">${icon('pause')}${say('New work is paused. Existing calls can finish.','已暂停新工作，已开始的任务可继续完成。')}<button type="button" class="text-button" data-action="preferences">${say('Manage','管理')}</button></div>` : ''}
    ${projectStory(snapshot)}
    ${isEstuaryDemo(snapshot) ? sampleProposal() : ''}
    ${firstVisit ? starterMarkup() : `<div class="desk-grid">${inboxMarkup(snapshot)}${progressMarkup(snapshot)}${updatesMarkup(snapshot)}${findingsMarkup(snapshot)}</div>`}`;
}

function renderMap() {
  const scope = collaborationScope(state.snapshot);
  const participants = filteredParticipants(state.snapshot);
  const exchanges = scope.edges;
  const maxEx = Math.max(1, ...exchanges.map(e => Number(e.count) || 0));
  $('#content').innerHTML = `${mapPanel(true)}
    <div class="participant-grid">${participants.map(item => {
      const hasTotal = item.taskCount !== null && item.taskCount !== undefined;
      const hasActive = item.activeTaskCount !== null && item.activeTaskCount !== undefined;
      const total = hasTotal ? Number(item.taskCount) : null;
      const active = hasActive ? Number(item.activeTaskCount) : null;
      const pct = total && active != null ? Math.min(100, Math.round((active / total) * 100)) : 0;
      return `<button type="button" class="participant-card ${state.selection?.type === 'participant' && state.selection.id === item.id ? 'selected' : ''}" data-action="participant" data-id="${esc(item.id)}">
        <div class="participant-card-top">${avatar(item.id, true)}<div class="participant-card-head"><h3>${esc(person(item.id))}</h3><p>${esc((item.roles || []).map(label).join(' · ') || say("Role not recorded","未记录角色"))}</p></div></div>
        <div class="participant-load">
          <svg class="load-bar-svg" viewBox="0 0 200 6" preserveAspectRatio="none" aria-hidden="true"><rect class="load-track" x="0" y="0" width="200" height="6" rx="3"/><rect class="load-fill ${agentSlot(item.id)}" x="0" y="0" width="${Math.round(pct * 2)}" height="6" rx="3"/></svg>
          <div class="participant-stats"><span class="tabular">${count(total)} ${say('tasks','项任务')} · ${count(active)} ${say('open','项未完成')}</span><span>${say('Last','上次更新')} ${esc(relativeDate(item.lastRecordedAt).toLowerCase())}</span></div>
        </div>
      </button>`;
    }).join('')}</div>
    <div class="model-note">${say("Participant identity comes from project records. Requested and reported models are shown separately in task details. A recent timestamp does not establish that a session is online.","这里显示的是最近记录的工作。要核对实际使用的模型，请打开对应任务。")}</div>
    <section class="surface-section connection-list">
      <div class="section-heading"><div><h2>${say("Recorded routes of conversation","成员间的消息")}</h2><p>${say("Select any route to inspect its recorded messages","选择一组成员，查看他们的往来消息。")}</p></div></div>
      ${exchanges.length ? exchanges.map(edge => {
        const barW = Math.max(14, Math.round(((Number(edge.count) || 0) / maxEx) * 140));
        return `<button type="button" class="connection-row ${state.selection?.type === 'exchange' && state.selection.from === edge.from && state.selection.to === edge.to ? 'selected' : ''}" data-action="exchange" data-from="${esc(edge.from)}" data-to="${esc(edge.to)}">
          <span class="connection-peer">${avatar(edge.from)}<strong>${esc(person(edge.from))}</strong></span>
          <span class="connection-arrow">${icon('arrow')}</span>
          <span class="connection-peer">${avatar(edge.to)}<strong>${esc(person(edge.to))}</strong></span>
          <svg class="route-bar-svg" viewBox="0 0 140 8" aria-hidden="true"><rect class="route-bar-fill ${agentSlot(edge.from)}" x="0" y="1" width="${barW}" height="6" rx="3"/></svg>
          <span class="connection-count tabular">${count(edge.count)} ${chinese ? '条消息' : edge.count === 1 ? 'message' : 'messages'}</span>
        </button>`;
      }).join('') : `<p class="hint">${say("No recorded exchanges for this selection.","当前选择的成员还没有交流记录。")}</p>`}
    </section>`;
}

function pagination() {
  return state.hasMore ? `<div class="pagination"><button type="button" class="button quiet" data-action="load-more">${say("Load more records","查看更多")}</button><p class="hint">${say("Additional records are fetched from the selected project.","只显示当前项目的记录。")}</p></div>` : '';
}

function renderTasks() {
  const tasks = state.items;
  let body;
  if (!tasks.length) {
    body = emptyMarkup(say('No tasks to show','没有可显示的任务'), state.query || state.agent || state.phase ? say("No tasks match these filters. Clear the filters to see the workspace.","没有符合条件的任务。重置筛选可查看所有任务。") : researchPrompt(), state.query || state.agent || state.phase ? 'clear' : 'create', state.query || state.agent || state.phase ? say("Clear filters","重置筛选") : say('Create a research task','新建科研任务'), 'tasks');
  } else if (state.taskLayout === 'list') {
    body = `<div class="task-table"><table><thead><tr><th scope="col">${say("Task","任务")}</th><th scope="col">${say("Owner","负责人")}</th><th scope="col">${say("Phase","状态")}</th><th scope="col">${say("Updated","最近更新")}</th></tr></thead><tbody>${tasks.map(task => `<tr class="${state.selection?.type === 'task' && state.selection.id === task.id ? 'selected' : ''}" data-task-row="${esc(task.id)}">
      <td>
        <button type="button" class="task-title-button" data-action="task" data-id="${esc(task.id)}">${esc(task.title || say("Untitled task","未命名任务"))}</button>
        <div class="task-id">${[task.role,task.workMode,task.isolationProfile!=='shared'&&task.isolationProfile].filter(Boolean).map(value=>esc(label(value))).join(' · ')}</div>
      </td>
      <td><div class="participant-cell">${avatar(task.assignedTo)}<span>${esc(person(task.assignedTo))}</span></div></td>
      <td>${badge(task.phase || task.status, taskPhase(task))}</td>
      <td class="task-date tabular">${time(task.updatedAt)}</td>
    </tr>`).join('')}</tbody></table></div>`;
  } else {
    const phases = [...new Set(tasks.map(task => task.phase || task.status || 'unknown'))];
    body = `<div class="kanban" aria-label="${say("Task board, grouped by recorded phase","按状态分组的任务看板")}">${phases.map(phase => {
      const colTasks = tasks.filter(task => (task.phase || task.status || 'unknown') === phase);
      const colLabel = taskPhase(colTasks[0]);
      return `<section class="kanban-column ${tone(phase)}">
        <header class="kanban-col-head"><h3>${esc(colLabel)}</h3><span class="tabular">${colTasks.length}</span></header>
        <div class="kanban-cards">${colTasks.map(task => `<button type="button" class="kanban-card ${state.selection?.type === 'task' && state.selection.id === task.id ? 'selected' : ''}" data-action="task" data-id="${esc(task.id)}">
          <div class="kanban-card-top"><span class="priority-tag ${tone(task.priority)}">${esc(label(task.priority))}${say(' priority','优先级')}</span>${task.workMode ? `<span class="meta-tag">${esc(label(task.workMode))}</span>` : ''}</div>
          <h4>${esc(task.title || say("Untitled task","未命名任务"))}</h4>
          <div class="card-bottom"><span class="participant-cell">${avatar(task.assignedTo)}<span>${esc(person(task.assignedTo))}</span></span><span class="mono-id">${esc(task.id)}</span></div>
        </button>`).join('')}</div>
      </section>`;
    }).join('')}</div>`;
  }
  const canShowCompletePhases = Boolean(state.phase && state.snapshot?.truncated?.tasks === 0 && !state.hasMore);
  const phaseTasks = canShowCompletePhases
    ? (state.snapshot.recentTasks || []).filter(task => (!state.query || [task.id,task.title,task.promptPreview,task.assignedTo,task.role,task.workMode].some(v => String(v || '').toLowerCase().includes(state.query.toLowerCase()))) && (!state.agent || task.assignedTo === state.agent || task.fromAgent === state.agent))
    : tasks;
  $('#content').innerHTML = `${phaseCompositionMarkup(phaseTasks, { filteredNote: !canShowCompletePhases })}
    <div class="toolbar"><p class="tabular">${count(tasks.length)} ${say('tasks shown','项任务')}${state.hasMore ? say(' · more available','，下方可查看更多') : ''}</p><div class="segmented" role="group" aria-label="${say("Task layout","任务布局")}"><button type="button" data-action="layout" data-layout="list" class="${state.taskLayout === 'list' ? 'active' : ''}" aria-pressed="${state.taskLayout === 'list'}">${icon('list')}<span>${say("List","列表")}</span></button><button type="button" data-action="layout" data-layout="board" class="${state.taskLayout === 'board' ? 'active' : ''}" aria-pressed="${state.taskLayout === 'board'}">${icon('board')}<span>${say("Board","看板")}</span></button></div></div>
    ${body}${pagination()}
    <p class="hint">${reviewHint()}</p>`;
}

function computeLineageLayers(items) {
  const byId = new Map(items.map(item => [String(item.id), item]));
  const depth = new Map();
  const visiting = new Set();
  function resolve(id) {
    const key = String(id);
    if (depth.has(key)) return depth.get(key);
    if (visiting.has(key)) return 0;
    visiting.add(key);
    const item = byId.get(key);
    const deps = (item?.dependsOn || []).map(String).filter(dep => byId.has(dep) && dep !== key);
    const value = deps.length ? Math.max(...deps.map(resolve)) + 1 : 0;
    visiting.delete(key);
    depth.set(key, value);
    return value;
  }
  for (const item of items) resolve(item.id);
  const columns = new Map();
  for (const item of items) {
    const col = depth.get(String(item.id)) || 0;
    if (!columns.has(col)) columns.set(col, []);
    columns.get(col).push(item);
  }
  return { byId, depth, columns: [...columns.entries()].sort((a, b) => a[0] - b[0]).map(([, list]) => list) };
}
function evidenceChainSets(items, selectedId) {
  const upstream = new Set(), downstream = new Set();
  if (selectedId == null) return { upstream, downstream };
  const target = String(selectedId);
  const byId = new Map(items.map(item => [String(item.id), item]));
  const childrenOf = new Map();
  for (const item of items) {
    for (const dep of item.dependsOn || []) {
      const key = String(dep);
      if (!childrenOf.has(key)) childrenOf.set(key, []);
      childrenOf.get(key).push(String(item.id));
    }
  }
  const walkUp = id => {
    const item = byId.get(id);
    for (const dep of item?.dependsOn || []) {
      const k = String(dep);
      if (k !== target && !upstream.has(k) && byId.has(k)) { upstream.add(k); walkUp(k); }
    }
  };
  const walkDown = id => {
    for (const child of childrenOf.get(id) || []) {
      if (child !== target && !downstream.has(child)) { downstream.add(child); walkDown(child); }
    }
  };
  walkUp(target);
  walkDown(target);
  return { upstream, downstream };
}
function evidenceLineageMarkup(items) {
  if (!items.length) return '';
  const { byId, columns } = computeLineageLayers(items);
  const nodeW = 224, nodeH = 84, gapX = 56, gapY = 24, padX = 36;
  const maxRows = Math.max(1, ...columns.map(col => col.length));
  const coreH = maxRows * nodeH + Math.max(0, maxRows - 1) * gapY;

  // Pre-scan skip-column & back edges so outer bypass corridors have guaranteed clearance.
  const colIndex = new Map();
  columns.forEach((col, cIdx) => { col.forEach(item => colIndex.set(String(item.id), cIdx)); });
  let externalDeps = 0, topBypassCount = 0, bottomBypassCount = 0;
  const edgeSpecs = [];
  for (const item of items) {
    const toId = String(item.id);
    for (const dep of new Set((item.dependsOn || []).map(String))) {
      const fromId = dep;
      if (!byId.has(fromId)) { externalDeps++; continue; }
      const fromCol = colIndex.get(fromId), toCol = colIndex.get(toId);
      edgeSpecs.push({ fromId, toId, fromCol, toCol });
    }
  }
  const preliminaryTop = 28;
  const prelimPos = new Map();
  columns.forEach((col, cIdx) => {
    const colH = col.length * nodeH + Math.max(0, col.length - 1) * gapY;
    const offsetY = preliminaryTop + Math.round((coreH - colH) / 2);
    col.forEach((item, rIdx) => {
      prelimPos.set(String(item.id), { col: cIdx, row: rIdx, x: padX + cIdx * (nodeW + gapX), y: offsetY + rIdx * (nodeH + gapY), item });
    });
  });
  const prelimBlocked = spec => {
    if (spec.toCol <= spec.fromCol) return true;
    if (spec.toCol === spec.fromCol + 1) return false;
    const f = prelimPos.get(spec.fromId), t = prelimPos.get(spec.toId);
    const sx = f.x + nodeW, sy = f.y + Math.round(nodeH / 2);
    const ex = t.x - 4, ey = t.y + Math.round(nodeH / 2);
    const midX = Math.round((sx + ex) / 2);
    const samples = Math.max(24, (spec.toCol - spec.fromCol) * 16);
    for (let step = 1; step < samples; step++) {
      const p = step / samples, u = 1 - p;
      const px = u ** 3 * sx + 3 * u ** 2 * p * midX + 3 * u * p ** 2 * midX + p ** 3 * ex;
      const py = u ** 3 * sy + 3 * u ** 2 * p * sy + 3 * u * p ** 2 * ey + p ** 3 * ey;
      for (let c = spec.fromCol + 1; c < spec.toCol; c++) {
        for (const midItem of columns[c]) {
          const mp = prelimPos.get(String(midItem.id));
          if (px >= mp.x - 8 && px <= mp.x + nodeW + 8 && py >= mp.y - 8 && py <= mp.y + nodeH + 8) return true;
        }
      }
    }
    return false;
  };
  const midCoreY = preliminaryTop + Math.round(coreH / 2);
  for (const spec of edgeSpecs) {
    if (!prelimBlocked(spec)) continue;
    const f = prelimPos.get(spec.fromId), t = prelimPos.get(spec.toId);
    const avgY = (f.y + t.y + nodeH) / 2;
    if (spec.toCol > spec.fromCol && avgY < midCoreY) { spec.bypass = 'top'; spec.lane = topBypassCount++; }
    else { spec.bypass = 'bottom'; spec.lane = bottomBypassCount++; }
  }

  const padTop = 24 + (topBypassCount ? topBypassCount * 14 + 22 : 0);
  const padBottom = 24 + (bottomBypassCount ? bottomBypassCount * 14 + 22 : 0);
  const width = padX * 2 + columns.length * nodeW + Math.max(0, columns.length - 1) * gapX;
  const height = padTop + coreH + padBottom;
  const pos = new Map();
  columns.forEach((col, cIdx) => {
    const colH = col.length * nodeH + Math.max(0, col.length - 1) * gapY;
    const offsetY = padTop + Math.round((coreH - colH) / 2);
    col.forEach((item, rIdx) => {
      pos.set(String(item.id), { col: cIdx, row: rIdx, x: padX + cIdx * (nodeW + gapX), y: offsetY + rIdx * (nodeH + gapY), item });
    });
  });

  const rawSelectedId = state.selection?.type === 'evidence' ? String(state.selection.id) : null;
  const selectedId = rawSelectedId && byId.has(rawSelectedId) ? rawSelectedId : null;
  const { upstream, downstream } = evidenceChainSets(items, selectedId);
  const upSet = selectedId ? new Set([selectedId, ...upstream]) : null;
  const downSet = selectedId ? new Set([selectedId, ...downstream]) : null;
  const topMinY = padTop;
  const bottomMaxY = padTop + coreH;

  const edges = edgeSpecs.map(spec => {
    const from = pos.get(spec.fromId), to = pos.get(spec.toId);
    const isUpEdge = Boolean(upSet && upSet.has(spec.fromId) && upSet.has(spec.toId));
    const isDownEdge = Boolean(downSet && downSet.has(spec.fromId) && downSet.has(spec.toId));
    const active = isUpEdge || isDownEdge;
    const edgeRole = isDownEdge && (!isUpEdge || spec.fromId === selectedId) ? 'chain-downstream' : isUpEdge ? 'chain-upstream' : '';
    const dimmed = Boolean(selectedId && !active);
    const backEdge = spec.toCol <= spec.fromCol;
    let d;
    if (backEdge) {
      const sx = from.x + nodeW, sy = from.y + nodeH - 18;
      const ex = to.x - 4, ey = to.y + nodeH - 18;
      const outX = from.x + nodeW + 18;
      const inX = to.x - 18;
      const laneY = bottomMaxY + 18 + (spec.lane || 0) * 14;
      d = orthogonalRoundedPath([[sx, sy], [outX, sy], [outX, laneY], [inX, laneY], [inX, ey], [ex, ey]], 8);
    } else if (spec.bypass === 'top') {
      const sx = from.x + nodeW, sy = from.y + 20;
      const ex = to.x - 4, ey = to.y + 20;
      const outX = from.x + nodeW + 18, inX = to.x - 18;
      const laneY = topMinY - 16 - (spec.lane || 0) * 14;
      d = orthogonalRoundedPath([[sx, sy], [outX, sy], [outX, laneY], [inX, laneY], [inX, ey], [ex, ey]], 8);
    } else if (spec.bypass === 'bottom') {
      const sx = from.x + nodeW, sy = from.y + nodeH - 20;
      const ex = to.x - 4, ey = to.y + nodeH - 20;
      const outX = from.x + nodeW + 18, inX = to.x - 18;
      const laneY = bottomMaxY + 16 + (spec.lane || 0) * 14;
      d = orthogonalRoundedPath([[sx, sy], [outX, sy], [outX, laneY], [inX, laneY], [inX, ey], [ex, ey]], 8);
    } else {
      const sx = from.x + nodeW, sy = from.y + Math.round(nodeH / 2);
      const ex = to.x - 4, ey = to.y + Math.round(nodeH / 2);
      const midX = Math.round((sx + ex) / 2);
      d = `M${sx},${sy} C${midX},${sy} ${midX},${ey} ${ex},${ey}`;
    }
    const markerUrl = `url(#lineage-arrow${active ? '-active' : ''})`;
    return `<path class="lineage-edge ${backEdge ? 'back-edge ' : ''}${active ? 'active ' : ''}${edgeRole ? edgeRole + ' ' : ''}${dimmed ? 'dimmed' : ''}" data-from="${esc(spec.fromId)}" data-to="${esc(spec.toId)}" data-default-marker="${markerUrl}" d="${d}" marker-end="${markerUrl}"/>`;
  });

  let defaultReadout = say("Select or hover any evidence record to trace its upstream dependencies and derived claims.","选择记录，查看它的依据和后续引用。");
  const nodes = [...pos.values()].map(({ x, y, item }) => {
    const idStr = String(item.id);
    const statusRaw = label(item.claimStatus || item.recordState);
    const statusFit = fitSvgText(statusRaw, 9.5);
    const metaRaw = `${label(item.kind)} · #${item.id}`;
    const metaFit = fitSvgText(metaRaw, Math.max(7.5, 22 - textUnits(statusFit) - 1.5));
    const statusTone = tone(item.claimStatus || item.recordState);
    const superseded = item.recordState === 'superseded' || item.claimStatus === 'refuted';
    const isSelected = selectedId === idStr;
    const isUp = Boolean(selectedId && upstream.has(idStr));
    const isDown = Boolean(selectedId && downstream.has(idStr));
    const roleCls = isSelected ? 'selected is-focus' : isUp ? 'is-upstream' : isDown ? 'is-downstream' : (selectedId ? 'dimmed' : '');
    const lines = wrapSvgLines(item.title, 24, 2);
    const missingDeps = (item.dependsOn || []).filter(dep => !byId.has(String(dep))).length;
    const nodeChain = evidenceChainSets(items, idStr);
    const chainSummary = chinese ? `引用 ${nodeChain.upstream.size} 条 · 被引用 ${nodeChain.downstream.size} 次` : `${nodeChain.upstream.size} upstream · ${nodeChain.downstream.size} downstream`;
    const readout = `${label(item.kind)} #${item.id} · ${item.title} · ${statusRaw} · ${chainSummary}${missingDeps ? ` (+${missingDeps} ${say('outside view','条不在当前页面')})` : ''}`;
    if (isSelected) defaultReadout = readout;
    return `<g class="lineage-node ${statusTone} ${superseded ? 'superseded' : ''} ${roleCls}" role="button" tabindex="0" data-action="evidence" data-id="${esc(item.id)}" data-readout="${esc(readout)}" aria-label="${esc(readout)}" transform="translate(${x},${y})">
      <title>${esc(readout)}</title>
      <rect class="lineage-box" width="${nodeW}" height="${nodeH}" rx="8"/>
      <rect class="lineage-accent ${statusTone}" x="0" y="0" width="5" height="${nodeH}" rx="2"/>
      <text class="lineage-meta" x="14" y="21">${esc(metaFit)}</text>
      <text class="lineage-status ${statusTone}" x="${nodeW - 12}" y="21" text-anchor="end">${esc(statusFit)}</text>
      <text class="lineage-title" x="14" y="45">${lines.map((line, idx) => `<tspan x="14" dy="${idx === 0 ? 0 : 18}">${esc(line)}</tspan>`).join('')}</text>
    </g>`;
  }).join('');

  return `<div class="lineage-panel">
    <div class="lineage-scroll">
      <svg class="lineage-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="group" aria-label="${say("Evidence dependency lineage","证据之间的关系")}">
        <defs>
          <marker id="lineage-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1.5 8.5 5 1 8.5Z" class="lineage-arrow-head"/></marker>
          <marker id="lineage-arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1.5 8.5 5 1 8.5Z" class="lineage-arrow-head active"/></marker>
        </defs>
        ${edges.join('')}${nodes}
      </svg>
    </div>
    <div class="lineage-readout" data-default-readout="${esc(defaultReadout)}" aria-live="polite">${esc(defaultReadout)}</div>
    <div class="lineage-footer">
      <span>${icon('info')} ${say('Arrows connect explicit recorded dependencies (dependsOn) from foundational records to derived claims.', '沿箭头查看一条记录怎样支持后来的判断。')}</span>
      <span class="lineage-key"><span><span class="lineage-key-swatch upstream" aria-hidden="true"></span>${say("Upstream foundation","原始依据")}</span><span><span class="lineage-key-swatch" aria-hidden="true"></span>${say("Derived claim","推导出的观点")}</span></span>
      <span class="tabular">${count(edges.length)} ${say('recorded links across','条引用，来自')} ${count(items.length)} ${say('records','条记录')}${externalDeps ? ` · ${count(externalDeps)} ${say('outside current view','条不在当前页面')}` : ''}</span>
    </div>
  </div>`;
}

function renderEvidence() {
  const kinds = [...new Set(state.items.map(item => item.kind).filter(Boolean))];
  const items = state.items;
  const citedBy = new Map();
  for (const item of items) {
    for (const dep of item.dependsOn || []) {
      const k = String(dep);
      citedBy.set(k, (citedBy.get(k) || 0) + 1);
    }
  }
  const body = !items.length
    ? emptyMarkup(say("No records to show","暂无记录"), state.query || state.kind || state.recordState ? say("No records match these filters.","没有符合条件的记录。") : say('Open the project details to check which sources are available.', '打开项目详情，查看哪些资料可以读取。'), state.query || state.kind || state.recordState ? 'clear' : 'project', state.query || state.kind || state.recordState ? say("Clear filters","重置筛选") : say("Inspect project sources","查看数据来源"), 'evidence')
    : state.evidenceLayout === 'lineage'
      ? evidenceLineageMarkup(items)
      : `<div class="evidence-grid">${items.map(item => {
          const deps = item.dependsOn?.length || 0;
          const refs = citedBy.get(String(item.id)) || 0;
          return `<button type="button" class="evidence-card ${item.recordState === 'superseded' ? 'superseded' : ''} ${String(state.selection?.id) === String(item.id) && state.selection?.type === 'evidence' ? 'selected' : ''}" data-action="evidence" data-id="${esc(item.id)}">
            <div class="evidence-card-top"><span class="evidence-kind">${icon('evidence')}<span>${esc(label(item.kind))} · #${esc(item.id)}</span></span>${badge(item.claimStatus || item.recordState)}</div>
            <h3>${esc(item.title)}</h3>
            <p>${esc(item.summary || say("No summary recorded.","还没有摘要。"))}</p>
            <footer><span class="evidence-links tabular">${deps ? (chinese ? `引用 ${deps} 条记录` : `Depends on ${deps}`) : say("Foundational","基础记录")}${refs ? (chinese ? ` · 被引用 ${refs} 次` : ` · Cited by ${refs}`) : ''}</span>${time(item.updatedAt)}</footer>
          </button>`;
        }).join('')}</div>`;
  $('#content').innerHTML = `<div class="toolbar">
    <p class="tabular">${count(items.length)} ${say('records shown','条记录')}</p>
    <div class="toolbar-controls">
      <label class="select-field"><span class="sr-only">${say("Filter by evidence record state","按记录状态筛选")}</span><select id="evidence-state"><option value="">${say("All record states","全部状态")}</option>${[...new Set(['current','needs_review','withdrawn','superseded',...items.map(item=>item.recordState).filter(Boolean),state.recordState].filter(Boolean))].map(value=>`<option value="${esc(value)}" ${state.recordState===value?'selected':''}>${esc(label(value))}</option>`).join('')}</select></label>
      <div class="segmented" role="group" aria-label="${say("Record layout","记录布局")}"><button type="button" data-action="evidence-layout" data-layout="cards" class="${state.evidenceLayout === 'cards' ? 'active' : ''}" aria-pressed="${state.evidenceLayout === 'cards'}">${icon('cards')}<span>${say("Cards","卡片")}</span></button><button type="button" data-action="evidence-layout" data-layout="lineage" class="${state.evidenceLayout === 'lineage' ? 'active' : ''}" aria-pressed="${state.evidenceLayout === 'lineage'}">${icon('lineage')}<span>${say("Lineage","关系图")}</span></button></div>
    </div>
  </div>
  <div class="view-filters" role="group" aria-label="${say("Record type","记录类型")}">
    <button type="button" class="filter-chip ${!state.kind ? 'active' : ''}" data-action="kind" data-kind="" aria-pressed="${!state.kind}">${say("All kinds","全部")}</button>
    ${[...new Set([...kinds, state.kind].filter(Boolean))].map(kind => `<button type="button" class="filter-chip ${state.kind === kind ? 'active' : ''}" data-action="kind" data-kind="${esc(kind)}" aria-pressed="${state.kind === kind}">${esc(label(kind))}</button>`).join('')}
  </div>
  ${body}${pagination()}
  <p class="hint">${say("A current record describes its place in memory. It does not, by itself, verify the claim.","“当前版本”表示这条记录仍在使用。判断观点是否成立，还要看它引用的依据。")}</p>`;
}

function renderActivity() {
  const events = filteredActivity(state.items);
  const countsByKind = { message: 0, patch: 0, validation: 0 };
  for (const item of state.items) if (Object.hasOwn(countsByKind, item.kind)) countsByKind[item.kind] += 1;
  const allLoaded = !state.kind;
  $('#content').innerHTML = `<div class="toolbar"><p class="tabular">${say('Showing','当前显示')} ${count(events.length)} / ${count(state.items.length)} ${say('updates','条动态')}</p></div>
    <div class="view-filters" role="group" aria-label="${say("Activity kind","动态类型")}">
      ${[['',say("All activity","全部动态"),allLoaded ? state.items.length : null],['message',say("Messages","消息"),allLoaded || state.kind === 'message' ? countsByKind.message : null],['patch',say("Artifacts","修改"),allLoaded || state.kind === 'patch' ? countsByKind.patch : null],['validation',say("Validations","检查"),allLoaded || state.kind === 'validation' ? countsByKind.validation : null]].map(([kind,title,n]) => `<button type="button" class="filter-chip ${state.kind === kind ? 'active' : ''}" data-action="kind" data-kind="${kind}" aria-pressed="${state.kind === kind}"><span>${title}</span>${n !== null ? `<strong class="tabular">${count(n)}</strong>` : ''}</button>`).join('')}
    </div>
    ${events.length ? `<div class="activity-feed">${events.map(event => `<article class="feed-event kind-${esc(event.kind)}">
      <span class="activity-icon ${tone(event.status || event.kind)}">${icon(event.kind)}</span>
      <div class="feed-body">
        <div class="feed-top">
          <span class="feed-flow">${avatar(event.actor)}<strong>${esc(person(event.actor))}</strong>${event.recipient ? `<span class="feed-arrow" aria-hidden="true">${icon('arrow')}</span>${avatar(event.recipient)}<strong>${esc(person(event.recipient))}</strong>` : ''}<span class="feed-kind-label">${esc(label(event.kind))}</span>${event.status ? badge(event.status) : ''}</span>
          <span class="tabular">${time(event.createdAt)}</span>
        </div>
        <h3>${esc(event.title || label(event.kind))}</h3>
        <p>${esc(event.preview || say("No preview recorded.","暂无预览。"))}</p>
        <div class="record-actions">${event.taskId ? taskButton(event.taskId, say('View task','查看任务')) : ''}${event.kind === 'message' || event.kind === 'patch' ? sourceButton(event.kind, event.id, say("Read original","查看原文"), event.title) : ''}</div>
      </div>
    </article>`).join('')}</div>` : emptyMarkup(say("No matching observations","没有符合条件的动态"), state.items.length ? say("Search applies to loaded activity. Load more records or clear the filters.","只在已加载的动态里搜索。可以查看更多记录或重置筛选。") : say("Recorded messages, artifacts, and validations will appear here.","收到消息、修改或检查结果后，它们会出现在这里。"), 'clear', say("Clear filters","重置筛选"), 'activity')}
    ${pagination()}`;
}

const inspectorHeader = title => `<div class="inspector-top"><span class="small-label">${icon('info')}${esc(title)}</span><div class="inspector-top-actions">${state.selection ? `<button type="button" class="text-button" data-action="project">${say("Project","项目资料")}</button>` : ''}<button type="button" class="icon-button inspector-mobile-close" data-action="close-inspector" aria-label="${say("Close inspector","关闭详情")}">${icon('close')}</button></div></div>`;

function renderDefaultInspector() {
  const snapshot = state.snapshot;
  const routerHealth = snapshot && snapshot.sources?.bridge?.status === 'ready'
    ? `<section class="inspector-section"><h3>${say("Message routing &amp; Watchdog health","服务状态与消息转发")}</h3>
        <div class="component-list">${(snapshot.health?.components || []).length
          ? snapshot.health.components.map(c => `<span class="component-status ${tone(c.status)}"><span class="component-dot" aria-hidden="true"></span>${esc(label(c.component))}</span>`).join('')
          : `<span class="component-status ${tone(snapshot.health?.overall || 'idle')}"><span class="component-dot" aria-hidden="true"></span>${esc(label(snapshot.health?.overall || 'idle'))}</span>`}</div>
        <dl class="detail-meta">
          <dt>${say("Message routing","消息转发")}</dt><dd>${esc(label(snapshot.control?.routerMode || snapshot.router?.mode || 'observe'))}</dd>
          <dt>${say("Control version","配置版本")}</dt><dd class="mono-id">${esc(snapshot.control?.controlVersion || snapshot.router?.controlVersion || say("Not recorded","未记录"))}</dd>
          <dt>${say("Subscriptions","订阅数")}</dt><dd class="tabular">${count(snapshot.router?.subscriptionsCount)}</dd>
          <dt>${say("Effects queue","等待处理")}</dt><dd class="tabular">${count(snapshot.effects?.queueDepth)}</dd>
          <dt>${say("Worker slots","执行名额")}</dt><dd class="tabular">${snapshot.slots?.inFlightRoutes != null && snapshot.slots?.maxWorkers != null ? `${count(snapshot.slots.inFlightRoutes)} / ${count(snapshot.slots.maxWorkers)} (+${count(snapshot.slots.humanReservedSlots ?? 0)} human)` : '—'}</dd>
        </dl>
      </section>`
    : '';
  $('#inspector').innerHTML = inspectorHeader(say("Project context","项目详情")) + (snapshot ? `
    <div class="question-block">
      <span class="small-label">${say('Research question','研究问题')}</span>
      <h2>${esc(excerpt(snapshot.project?.question, 500) || snapshot.project?.question || say('No project brief recorded yet.','还没有记录项目说明。'))}</h2>
      <p class="question-source">${esc(snapshot.project?.questionSource || say("Source not recorded","未记录来源"))}</p>
    </div>
    ${snapshot.project?.currentStatePreview ? `<p class="description">${esc(excerpt(snapshot.project.currentStatePreview, 500) || snapshot.project.currentStatePreview)}</p>` : ''}
    <section class="inspector-section">
      <h3>${say("Record sources","数据来源")}</h3>
      ${Object.entries(snapshot.sources || {}).map(([name, source]) => `<div class="source-row"><span class="source-icon">${icon(name === 'memory' ? 'evidence' : name === 'bridge' ? 'map' : 'folder')}</span><div class="source-name"><strong>${esc(label(name))}</strong><small title="${esc(source.path || source.detail || '')}">${esc(snapshot.mode === 'demo' && chinese ? '演示数据' : source.detail || source.path || say("Path not recorded","未记录路径"))}</small></div><span class="source-status ${esc(source.status)}">${esc(label(source.status))}</span></div>`).join('')}
      <p class="hint">${say("Unavailable sources are shown as unknown counts, never as zero records.","读取不到的数据以短横线显示。")}</p>
    </section>
    ${routerHealth ? `<details class="record-disclosure"><summary>${say('Technical status','技术状态')}</summary>${routerHealth}${runtimeTelemetryMarkup(snapshot)}</details>` : ''}
    <section class="inspector-section">
      <h3>${say("Project documents","项目资料")}</h3>
      ${(snapshot.documents || []).map(doc => `<button type="button" class="document-link" data-action="source" data-kind="document" data-id="${esc(doc.id)}" data-title="${esc(documentName(doc))}" ${doc.exists === false ? 'disabled' : ''}>${icon('document')}<span><strong>${esc(documentName(doc))}</strong><small class="block-small">${esc(doc.path || '')}</small></span><small>${doc.exists === false ? say("Missing","未找到") : doc.exists === null ? say("Unknown","未知") : say("View","查看")}</small></button>`).join('') || `<p class="empty-inline">${say("No declared documents are available.","项目尚未添加可查看的资料。")}</p>`}
    </section>
    <section class="inspector-section">
      <h3>${say("Execution admission","是否允许启动新任务")}</h3>
      ${badge(snapshot.control?.paused === true ? 'paused' : snapshot.control?.paused === false ? 'healthy' : 'unknown', snapshot.control?.paused === true ? say("Paused","已暂停") : snapshot.control?.paused === false ? say("Accepting new execution","允许启动新任务") : say("Control state unknown","暂时无法读取执行状态"))}
      <p class="hint">${snapshot.control?.paused ? say("New execution and automatic continuation are held. Already admitted calls may finish.","新任务和自动跟进已暂停，已开始的工作可以继续。") : say("Dispatch remains an explicit action. Reads and task creation do not start a provider.","只有确认开始执行后才会调用模型。查看和创建任务不会启动模型。")}</p>
      ${snapshot.control?.reason ? `<p class="hint">Reason: ${esc(snapshot.control.reason)}</p>` : ''}
      <p class="hint tabular">${count(snapshot.control?.activeOperations)} ${say('operations tracked here. Other clients may have active calls.', '个操作由此工作台记录。其他客户端可能还有正在进行的任务。')}</p>
    </section>` : `<p class="description">${say("Connect to see the project goal and available sources.","连接成功后，这里会显示项目目标和可用的资料。")}</p>`);
}
function showInspector() {
  const panel = $('#inspector');
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
function closeInspector() {
  if ($('#inspector').open) $('#inspector').close();
}
function projectInspector() { state.selection = null; state.detail = null; ++state.detailVersion; clearTimeout(state.pollTimer); renderDefaultInspector(); showInspector(); if (state.snapshot) renderView(); }

function renderParticipantInspector(id) {
  const participant = state.snapshot.participants.find(item => item.id === id);
  if (!participant) return;
  const tasks = (state.snapshot.recentTasks || []).filter(task => task.assignedTo === id || task.fromAgent === id);
  const outgoing = (state.snapshot.exchanges || []).filter(edge => edge.from === id);
  const incoming = (state.snapshot.exchanges || []).filter(edge => edge.to === id);
  const directExchanges = [...new Map([...outgoing, ...incoming].map(edge => [`${edge.from}::${edge.to}`, edge])).values()];
  const sentTotal = outgoing.reduce((sum, e) => sum + (e.count || 0), 0);
  const recvTotal = incoming.reduce((sum, e) => sum + (e.count || 0), 0);
  $('#inspector').innerHTML = inspectorHeader(say("Participant record","成员详情")) + `
    <div class="inspector-identity">${avatar(id, true)}<div><h2>${esc(person(id))}</h2><p class="identity-sub">${esc((participant.roles || []).map(label).join(' · ') || say("No explicit role recorded","未指定角色"))}</p></div></div>
    <dl class="detail-meta">
      <dt>${say("Recorded tasks","参与的任务")}</dt><dd class="tabular">${count(participant.taskCount)} (${count(participant.activeTaskCount)} ${say('open','项未完成')})</dd>
      <dt>${say("Messages","消息")}</dt><dd class="tabular">${count(sentTotal)} ${say('sent','条发出')} · ${count(recvTotal)} ${say('received','条收到')}</dd>
      <dt>${say("Last recorded","上次记录")}</dt><dd>${esc(absoluteDate(participant.lastRecordedAt))}</dd>
    </dl>
    <div class="model-pair">
      <div><span>${say("Requested models","指定模型")}</span><strong>${esc((participant.requiredModels || []).join(', ') || say("Not recorded","未记录"))}</strong></div>
      <div><span>${say("Reported models","实际报告的模型")}</span><strong>${esc((participant.reportedModels || []).join(', ') || say("Not recorded","未记录"))}</strong></div>
      <p class="hint">${say("These are recorded identities, not a live model or authentication check.","这些名称来自任务记录，无法说明服务是否在线或账户是否可用。")}</p>
    </div>
    <div class="inspector-actions"><button type="button" class="button quiet small" data-action="participant-tasks" data-id="${esc(id)}">${say("View participant tasks","查看这位成员的任务")}</button></div>
    ${directExchanges.length ? `<section class="inspector-section"><h3>${say("Direct exchanges","直接交流")}</h3>${directExchanges.map(edge => `<button type="button" class="exchange-mini" data-action="exchange" data-from="${esc(edge.from)}" data-to="${esc(edge.to)}"><span>${esc(person(edge.from))} → ${esc(person(edge.to))}</span><strong class="tabular">${count(edge.count)}</strong></button>`).join('')}</section>` : ''}
    <section class="inspector-section"><h3>${say("Recent associated work","相关任务")}</h3>${tasks.slice(0, 5).map(miniTask).join('') || `<p class="empty-inline">${say("No associated tasks in the bounded snapshot.","最近的记录里没有相关任务。")}</p>`}</section>
    <p class="hint">${say("Last recorded activity is not an online heartbeat.","最近活动时间无法说明成员此刻是否在线。")}</p>`;
}

async function selectExchange(from, to, open = true, append = false) {
  const version = append ? state.detailVersion : ++state.detailVersion;
  clearTimeout(state.pollTimer);
  const existing = append && state.exchangeCache && state.exchangeCache.from === from && state.exchangeCache.to === to ? state.exchangeCache : null;
  state.selection = { type: 'exchange', from, to };
  state.detail = null;
  if (!append) {
    if (open) showInspector();
    $('#inspector').innerHTML = inspectorHeader(say("Recorded exchange","往来消息")) + `<div class="loading-inline">${say("Reading recorded messages between participants…","正在读取成员消息…")}</div>`;
    if (state.snapshot) renderView();
  } else {
    const moreBtn = $('[data-action="exchange-more"]');
    if (moreBtn) { moreBtn.disabled = true; moreBtn.textContent = say("Loading older messages…","正在读取之前的消息…"); }
  }
  try {
    const page = await api(endpoint('/api/messages', { agent: from, cursor: existing?.nextCursor, limit: 100 }));
    if (version !== state.detailVersion) return;
    const prevItems = existing?.items || [];
    const seen = new Set(prevItems.map(m => m.id));
    const allItems = [...prevItems, ...(page.items || []).filter(m => !seen.has(m.id))];
    state.exchangeCache = { from, to, items: allItems, nextCursor: page.nextCursor, hasMore: Boolean(page.hasMore) };
    const directed = allItems.filter(m => m.fromAgent === from && m.toAgent === to);
    const reverseLoaded = from === to ? [] : allItems.filter(m => m.fromAgent === to && m.toAgent === from);
    const recordedEdge = (state.snapshot?.exchanges || []).find(e => e.from === from && e.to === to);
    const reverseEdge = from === to ? null : (state.snapshot?.exchanges || []).find(e => e.from === to && e.to === from);
    const recordedTotal = recordedEdge?.count ?? null;
    const reverseCount = reverseEdge?.count ?? reverseLoaded.length;
    const partial = Boolean(page.hasMore) || (recordedTotal !== null && recordedTotal > directed.length);
    const summaryText = chinese ? `已显示 ${count(directed.length)} 条消息${partial?'，可能还有更早的记录':''}` : partial && recordedTotal !== null
      ? `Showing ${count(directed.length)} of ${count(recordedTotal)} recorded ${recordedTotal === 1 ? 'message' : 'messages'} (${count(allItems.length)} scanned)`
      : `${count(directed.length)} recorded ${directed.length === 1 ? 'message' : 'messages'} in this direction${page.hasMore ? ` (${count(allItems.length)} scanned)` : ''}`;
    $('#inspector').innerHTML = inspectorHeader(say("Recorded exchange","往来消息")) + `
      <div class="exchange-header-card">
        <div class="exchange-peers">${avatar(from)}<strong>${esc(person(from))}</strong><span class="exchange-dir-arrow" aria-hidden="true">${icon('arrow')}</span>${avatar(to)}<strong>${esc(person(to))}</strong></div>
        <p class="hint tabular">${summaryText}${reverseCount ? ` · ${count(reverseCount)} ${say('in reverse','条回复')}` : ''}</p>
        ${reverseCount ? `<div class="inspector-actions"><button type="button" class="button quiet small" data-action="exchange" data-from="${esc(to)}" data-to="${esc(from)}">${icon('swap')}${say('Inspect','查看')} ${esc(person(to))} → ${esc(person(from))}</button></div>` : ''}
      </div>
      <section class="inspector-section">
        <h3>${say("Messages","消息")}</h3>
        ${directed.length ? directed.map(record => `<article class="detail-record">
          <div class="record-head"><span class="mono-id">${esc(record.taskId || say("Unlinked","未关联"))}</span>${time(record.createdAt)}</div>
          <h4>${esc(record.subject || say("Message","消息"))}</h4>
          <p>${esc(record.preview || say("No preview recorded.","暂无预览。"))}</p>
          <div class="receipt-line">${esc(label(record.status))} · ${say('wakeup','通知')} ${esc(label(record.wakeupStatus).toLowerCase())}</div>
          <div class="record-actions">${record.taskId ? taskButton(record.taskId, say("Inspect task","查看任务")) : ''}${sourceButton('message', record.id, say("Read original","查看原文"), record.subject)}</div>
        </article>`).join('') : `<p class="empty-inline">No messages found in the ${count(allItems.length)} scanned records for ${esc(person(from))}.</p>`}
        ${page.hasMore ? `<button type="button" class="text-button" data-action="exchange-more" data-from="${esc(from)}" data-to="${esc(to)}">${say("Scan older messages","查找更早的消息")}</button>` : ''}
      </section>`;
  } catch (error) {
    if (version === state.detailVersion) {
      if (append) {
        toast(error.message);
        const moreBtn = $('[data-action="exchange-more"]');
        if (moreBtn) { moreBtn.disabled = false; moreBtn.textContent = say("Scan older messages","查找更早的消息"); }
      } else {
        $('#inspector').innerHTML = inspectorHeader(say("Recorded exchange","往来消息")) + `<div class="inline-error">${esc(error.message)}</div><button type="button" class="text-button" data-action="exchange" data-from="${esc(from)}" data-to="${esc(to)}">${say("Try again","重试")}</button>`;
      }
    }
  }
}

async function selectTask(id, open = true) {
  const version = ++state.detailVersion;
  clearTimeout(state.pollTimer);
  const same = state.selection?.type === 'task' && state.selection.id === id;
  state.selection = { type: 'task', id };
  if (!same) state.detailTab = 'messages';
  if (open) showInspector();
  $('#inspector').innerHTML = inspectorHeader(say("Task record","任务详情")) + `<div class="loading-inline">${say("Reading task, messages, and artifacts…","正在读取任务、消息和成果…")}</div>`;
  try {
    const detail = await api('/api/tasks/' + encodeURIComponent(id));
    if (version !== state.detailVersion) return;
    state.detail = detail;
    if (!same && detail.collaboration) state.detailTab = detail.workRun ? 'board' : 'scope';
    if (state.detailTab === 'board' && !detail.workRun) state.detailTab = 'scope';
    renderTaskInspector();
    if (state.detailTab === 'board') loadCollaborationBoard();
    if (detail.operation && ['pending','running'].includes(detail.operation.state)) pollOperation(detail.operation.id, id);
    if (state.snapshot) renderView();
    return detail;
  } catch (error) {
    if (version === state.detailVersion) $('#inspector').innerHTML = inspectorHeader(say("Task record","任务详情")) + `<div class="inline-error">${esc(error.message)}</div><button type="button" class="text-button" data-action="task" data-id="${esc(id)}">${say("Try again","重试")}</button>`;
  }
  if (state.snapshot) renderView();
}

function renderTaskInspector() {
  const detail = state.detail, task = detail.task;
  const collaboration = detail.collaboration;
  const collaborationRoot = collaboration?.taskId === task.id;
  const dispatchDisabled = collaborationRoot || state.snapshot?.control?.paused === true || !state.capabilities?.dispatchAvailable || !task.requiredModel || ['running','pending'].includes(detail.operation?.state);
  const groups = { messages: detail.messages || [], patches: detail.patches || [], validations: detail.validations || [] };
  const circuitOpen = Number(detail.route?.consecutiveFailures || 0) >= 3;
  const isolationBadge = task.isolationProfile && task.isolationProfile !== 'shared' ? ` ${badge('blocked', label(task.isolationProfile))}` : '';
  $('#inspector').innerHTML = inspectorHeader(say("Task record","任务详情")) + `
    <h2>${esc(task.title || say("Untitled task","未命名任务"))}</h2>
    <div class="status-row space-top-12">${badge(task.phase || task.status, taskPhase(task))}${isolationBadge}</div>
    <p class="description">${esc(task.promptPreview || say("No prompt preview recorded.","暂无任务说明。"))}</p>
    <div class="record-actions">${sourceButton('task', task.id, say("Read full task brief","查看完整要求"), task.title, 'prompt')}</div>
    <div class="inspector-actions">${collaborationRoot ? '' : `<button type="button" class="button primary small" data-action="compose-message" data-id="${esc(task.id)}">${icon('message')}${say("Send message","发消息")}</button><button type="button" class="button quiet small" data-action="dispatch" data-id="${esc(task.id)}" ${dispatchDisabled ? 'disabled' : ''} title="${state.snapshot?.control?.paused ? say("Resume new work before dispatching","请先恢复新工作") : !task.requiredModel ? say("An explicit requested model is required","需要先指定执行模型") : !state.capabilities?.dispatchAvailable ? say("Dispatch is unavailable","当前无法执行") : say("Review explicit dispatch settings","检查设置并确认开始")}">${icon('play')}${say("Dispatch","开始执行")}</button>`}${circuitOpen ? `<button type="button" class="button quiet small" data-action="retry-delivery" data-id="${esc(task.id)}">${icon('refresh')}${say("Retry delivery","重新发送")}</button>` : ''}</div>
    <p class="task-owner-line">${avatar(task.assignedTo)}${esc(person(task.assignedTo))}<span>${time(task.updatedAt)}</span></p>
    <details class="record-disclosure"><summary>${say('Task settings and model details','任务设置与模型详情')}</summary>
    <dl class="detail-meta">
      <dt>${say('Task ID','任务编号')}</dt><dd class="mono-id">${esc(task.id)}</dd>
      <dt>${say("Owner","负责人")}</dt><dd><span class="participant-cell">${avatar(task.assignedTo)}<span>${esc(person(task.assignedTo))}</span></span></dd>
      <dt>${say("From","发起人")}</dt><dd><span class="participant-cell">${avatar(task.fromAgent)}<span>${esc(person(task.fromAgent))}</span></span></dd>
      <dt>${say("Role","角色")}</dt><dd>${esc(label(task.role))}</dd>
      <dt>${say("Isolation","信息共享")}</dt><dd>${esc(label(task.isolationProfile || 'shared'))}</dd>
      <dt>${say("Task status","任务状态")}</dt><dd>${esc(label(task.status))}</dd>
      <dt>${say("Updated","最近更新")}</dt><dd>${esc(absoluteDate(task.updatedAt))}</dd>
      <dt>${say("Delivery version","交付版本")}</dt><dd class="tabular">${esc(task.deliveryVersion ?? say("Not recorded","未记录"))}</dd>
    </dl>
    <div class="model-pair">
      <div><span>${say("Requested model","指定模型")}</span><strong>${esc(task.requiredModel || say("Not recorded","未记录"))}</strong></div>
      <div><span>${say("Reported model","执行方报告的模型")}</span><strong>${esc(task.actualModel || say("Not recorded","未记录"))}</strong></div>
      ${task.selectedEffort ? `<div><span>${say("Selected effort","指定推理强度")}</span><strong>${esc(label(task.selectedEffort))}${task.effortSource ? ` · ${esc(effortLabel(task.effortSource))}` : ''}</strong></div>` : ''}
      ${task.actualEffort ? `<div><span>${say("Reported effort","报告的推理强度")}</span><strong>${esc(label(task.actualEffort))}</strong></div>` : ''}
      <div><span>${say("Model source","模型信息来源")}</span><strong>${esc(label(task.modelSource))}</strong></div>
      <p class="hint">${task.modelSource === 'simulated' ? say("Synthetic demo identity. No model was executed.","示例身份，没有启动真实模型。") : say("Reported identity is a record, not independent verification.","所显示的名称来自执行方的记录。")}</p>
    </div>
    </details>
    ${!collaborationRoot && !task.requiredModel ? `<div class="scope-note space-top-16"><p>${say("This record has no model binding. Create a separate bound task to dispatch this work.","这项任务还没有指定模型。可以沿用当前要求，选择模型后创建新任务。")}</p><button type="button" class="text-button" data-action="bind-followup">${say("Create task with a model","选择模型并新建任务")}</button></div>` : ''}
    ${proposalMarkup(detail.workRun)}
    ${collaborationMarkup(detail)}
    ${collaborationRoot ? '' : workflowMarkup(task, detail.why || [])}
    ${detail.workRun || !collaborationRoot && task.requestedWorkMode ? workRunMarkup(task, detail.workRun) : ''}
    ${detail.operation ? operationMarkup(detail.operation) : ''}
    ${task.errorPreview ? `<div class="inline-error space-top-16">${esc(task.errorPreview)}<div>${sourceButton('task', task.id, say("Read full error","查看完整错误"), task.title, 'error')}</div></div>` : ''}
    <div class="inspector-tabs" role="tablist" aria-label="${say("Task record sections","任务详情栏目")}">${[['messages',say("Messages","消息")],['patches',say("Artifacts","修改")],['validations',say("Checks","检查")],['scope',say("Scope","范围")],...(collaboration && detail.workRun ? [['board',say("Board","看板")]] : [])].map(([key,title]) => `<button type="button" role="tab" id="tab-${key}" aria-controls="task-detail-panel" aria-selected="${state.detailTab === key}" tabindex="${state.detailTab === key ? '0' : '-1'}" class="${state.detailTab === key ? 'active' : ''}" data-action="detail-tab" data-tab="${key}">${title}${groups[key] ? ` <span class="tabular">${groups[key].length}</span>` : ''}</button>`).join('')}</div>
    <div id="task-detail-panel" role="tabpanel" aria-labelledby="tab-${state.detailTab}">${taskDetailContent()}</div>
    <p class="hint">${reviewHint()}</p>`;
}

const makeCollaborationActions = () => ({
  claim_lead: say("Connect a native Lead","连接项目负责人"),
  author_plan: say("Lead prepares scope and deliverables","负责人将明确范围和交付内容"),
  author_comparison_protocol: say("Lead prepares matched comparison conditions","负责人将确定公平的对照条件"),
  approve: say("Approve the Teamwork brief","确认分阶段计划"),
  bind_and_start: say("Lead starts the approved workflow","负责人将启动已确认的计划"),
  provision_members: say("Lead binds eligible worker sessions","负责人将安排成员"),
  resume_bound_workers: say("Lead resumes the bound workers","负责人将通知原成员继续"),
  continue_workers: say("Assigned members deliver evidence","成员正在准备证据"),
  lead_check: say("Lead checks current delivery","负责人将复核交付结果"),
  wait_for_unpause: say("Wait for the bridge to resume","等待协作服务恢复"),
  wait_for_capacity: say("Waiting for host capacity","等待宿主释放执行名额"),
  accept_or_revise: say("Lead reviews evidence and accepts or revises","负责人将检查证据，决定验收或返修"),
  inspect_dependencies: say("Lead checks work dependencies","负责人将核对前置工作"),
  resolve_blocker: say("Lead resolves the reported blocker","负责人将处理遇到的阻碍"),
  report: say("Review the recorded outcome","查看已记录的结果"),
});
let collaborationActions = makeCollaborationActions();
function collaborationStageIndex(phase) {
  if (phase === 'awaiting_lead') return 0;
  if (phase === 'needs_plan') return 1;
  if (phase === 'needs_approval' || phase === 'prepared') return 2;
  if (phase === 'active' || phase === 'awaiting_acceptance') return 3;
  if (phase === 'completed' || phase === 'failed' || phase === 'cancelled') return 4;
  return 1;
}
function collaborationMarkup(detail) {
  const record = detail.collaboration;
  if (!record) return '';
  const strategy = record.strategy || {};
  const rootId = record.taskId;
  const lead = record.leadAgent ? person(record.leadAgent) : say("Lead","负责人");
  const scopes = (name, values) => values?.length ? `<dt>${name}</dt><dd>${esc(values.join(', '))}</dd>` : '';
  const instructionAvailable = record.leadBound && !['completed','cancelled','failed'].includes(record.phase) && rootId === detail.task.id;
  const stageIdx = collaborationStageIndex(record.phase);
  const stages = [say("Intake","接收"),say("Plan","计划"),say("Approve","确认"),say("Active","执行"),say("Outcome","结果")];
  const stageBar = `<ol class="collab-stepper" aria-label="${say("Collaboration workflow stage","协作进度")}">${stages.map((name, idx) => {
    const cls = idx < stageIdx ? 'done'
      : idx === stageIdx ? (
        record.phase === 'completed' ? 'done current-final'
        : record.phase === 'failed' ? 'error'
        : record.phase === 'cancelled' ? 'cancelled'
        : 'current'
      )
      : 'upcoming';
    return `<li class="collab-step ${cls}"><span class="collab-step-dot" aria-hidden="true"></span><span>${name}</span></li>`;
  }).join('')}</ol>`;
  const bindingMeter = record.memberCount ? `<div class="binding-meter" aria-label="${say("Member binding progress","成员到位情况")}"><svg class="load-bar-svg" viewBox="0 0 200 6" preserveAspectRatio="none" aria-hidden="true"><rect class="load-track" x="0" y="0" width="200" height="6" rx="3"/><rect class="load-fill slot-3" x="0" y="0" width="${Math.round((Math.min(record.boundMembers || 0, record.memberCount) / record.memberCount) * 200)}" height="6" rx="3"/></svg></div>` : '';
  return `<section class="inspector-section collab-section">
    <h3>${esc(label(record.mode))} ${say('collaboration','协作')}</h3>
    ${stageBar}
    <dl class="detail-meta">
      <dt>${say("Phase","状态")}</dt><dd>${badge(record.phase, label(record.phase))}</dd>
      <dt>${say("Next action","接下来")}</dt><dd>${esc(collaborationActions[record.next?.action] || label(record.next?.action))}${record.next?.stepIds?.length ? ` <div class="mono-id">${esc(record.next.stepIds.join(', '))}</div>` : ''}</dd>
      ${record.next?.bindStepIds?.length ? `<dt>${say("Can start in parallel","可同时开始")}</dt><dd>Bind ${esc(record.next.bindStepIds.join(', '))}</dd>` : ''}
      ${(record.next?.blockers || []).map(item => `<dt>Blocked · ${esc(item.stepId)}</dt><dd>${esc(item.summary)}</dd>`).join('')}
      <dt>${say("Lead","负责人")}</dt><dd>${esc(lead)} · ${record.leadBound ? say("Session bound","已连接会话") : say("Awaiting session","等待连接")}</dd>
      ${record.route ? `<dt>${say("Route","执行方式")}</dt><dd>${esc(label(record.route))}</dd>` : ''}
      ${record.memberCount ? `<dt>${say("Members bound","已到位成员")}</dt><dd class="tabular">${esc(record.boundMembers)} / ${esc(record.memberCount)}${bindingMeter}</dd>` : ''}
      ${record.milestoneCount ? `<dt>${say("Milestones","阶段")}</dt><dd class="tabular">${esc(record.milestoneCount)}</dd>` : ''}
      ${strategy.teamSize === 'large' ? `<dt>${say("Team size","团队规模")}</dt><dd>${say("Large team requested","大团队")}</dd>` : ''}
      ${strategy.boostScope === 'substantive_tracks' ? `<dt>${say("Nested Boost","独立复核")}</dt><dd>${say("Each substantive assignment","每项主要工作")}</dd>` : ''}
      ${record.boostPairCount ? `<dt>${say("Candidate/challenger pairs","起草与独立复核组数")}</dt><dd class="tabular">${esc(record.boostPairCount)}</dd>` : ''}
      ${strategy.maxParallel ? `<dt>${say("Parallel work","并行安排")}</dt><dd class="tabular">${strategy.maxParallel === 'auto' ? say('Adaptive','按资源调整') : say('Ceiling','上限')+' '+esc(strategy.maxParallel)} · ${esc(record.queuedCount)} ${say('queued','项排队')}</dd>` : ''}
      ${record.scheduling ? `<dt>${say("Eligible workers","可独立推进的成员")}</dt><dd class="tabular">${esc(record.scheduling.demand)} · ${say('Current capacity','当前容量')} ${esc(record.scheduling.limit)}</dd>` : ''}
      ${scopes(say("Approved read roots","已允许读取"), record.scope?.readRoots)}${scopes(say("Approved write roots","已允许修改"), record.scope?.writeRoots)}
    </dl>
    ${record.approval ? `<details class="record-disclosure"><summary>${say("Approved conditions","已确认的条件")}</summary>${record.approval.successCriteria.map(value => `<p>${esc(value)}</p>`).join('')}</details>` : ''}
    ${record.constraints?.length ? `<details class="record-disclosure"><summary>${say("User constraints","你的要求")}</summary>${record.constraints.map(value => `<p>${esc(value)}</p>`).join('')}</details>` : ''}
    ${!record.leadBound && state.snapshot?.mode==='demo' ? `<div class="scope-note">${say('Team requests stay in this demo. In a live project, your lead takes over here.', '这里是演示项目，不会联系真实成员。正式使用时，由项目负责人从这里接手。')}</div>` : !record.leadBound ? `<details class="record-disclosure"><summary>${say('Connect','连接负责人')} ${esc(lead)}</summary><p>${say("Open a Lead conversation in this project and give it this bridge request.","在当前项目的负责人会话里发送下方请求。请勿公开其中的接手密钥。")}</p><pre class="record-json">${esc(JSON.stringify({action:'claim_lead',taskId:rootId,eventId:'claim-lead',claimKey:record.claimKey},null,2))}</pre><p class="hint">${say("Call bridge_collaborate. The Lead uses this durable intake to build and advance the workflow.","负责人会通过协作工具接手任务，再制定计划并安排成员。")}</p></details>` : !detail.workRun ? `<p class="hint">${say("The bound Lead can resume this intake using the task ID. Provider execution has not started.","负责人可以根据任务编号继续安排。目前尚未启动模型。")}</p>` : ''}
    ${instructionAvailable ? `<div class="inspector-actions"><button type="button" class="button primary small" data-action="collaboration-instruction">${icon('message')}${say("Send instruction to Lead","给负责人补充说明")}</button></div>` : ''}
  </section>`;
}

function collaborationBoardMarkup(detail) {
  const board = detail.board;
  if (board?.error) return `<p class="empty-inline">${esc(board.error)}</p><button type="button" class="text-button" data-action="board-refresh">${say("Check access again","重新检查访问权限")}</button>`;
  if (!board) return `<p class="loading-inline">${say("Reading work board…","正在读取团队看板…")}</p>`;
  return `<button type="button" class="text-button" data-action="board-refresh">${say("Check for new posts","刷新看板")}</button>${board.entries.length ? board.entries.map(entry => `<article class="detail-record"><div class="record-head"><span class="tabular">#${esc(entry.seq)} · ${esc(entry.fromMemberId)}</span>${time(entry.createdAt)}</div><h4>${esc(label(entry.type))}</h4>${entry.toMemberIds?.length ? `<p>To ${esc(entry.toMemberIds.join(', '))}</p>` : ''}<p>${esc(entry.text || '')}</p></article>`).join('') : `<p class="empty-inline">${say("No posts recorded on the main board.","看板上还没有消息。")}</p>`}${board.hasMore ? `<button type="button" class="text-button" data-action="board-refresh">${say("Load more posts","查看更多消息")}</button>` : ''}`;
}

async function loadCollaborationBoard() {
  const detail = state.detail;
  if (!detail?.collaboration || !detail.workRun) return;
  try {
    const page = await api(endpoint('/api/tasks/' + encodeURIComponent(detail.collaboration.taskId) + '/board', { since: detail.board?.nextSince || 0 }));
    if (state.detail !== detail) return;
    detail.board = { ...page, entries: [...(detail.board?.entries || []), ...page.entries] };
  } catch (error) {
    if (state.detail !== detail) return;
    detail.board = { error: error.message };
  }
  if (state.detailTab === 'board') renderTaskInspector();
}

function showCollaborationInstruction() {
  const record = state.detail?.collaboration;
  if (!record?.leadBound) return;
  openDialog(`${dialogHeader(say("Instruction to Lead","给负责人补充说明"),say("Add direction to this collaboration","补充你的要求"),say("The instruction is recorded for the currently bound Lead.","这条说明会交给当前负责人。"))}<form id="collaboration-instruction-form" data-task="${esc(record.taskId)}"><div class="dialog-body"><div class="form-field"><label for="lead-instruction">${say("Instruction","补充说明")}</label><textarea id="lead-instruction" name="content" rows="5" maxlength="16000" required></textarea></div><div class="dialog-message" role="status"></div></div><footer class="dialog-footer"><button class="button quiet" type="button" data-close="action-dialog">${say("Cancel","取消")}</button><button class="button primary" type="submit">${icon('send')}${say("Record instruction","保存说明")}</button></footer></form>`);
}

function workflowMarkup(task, why = []) {
  const w = task.workflow;
  if (!w) return '';
  const describe = value => typeof value === 'string' ? value : JSON.stringify(value);
  const pending = Object.entries(w.decisions || {}).filter(([, d]) => d.status === 'open');
  return `<section class="inspector-section"><h3>${say("Current work","当前进度")}</h3><dl class="detail-meta"><dt>${say("Responsible agent","负责人")}</dt><dd>${esc(person(w.owner?.agent || task.assignedTo))}</dd><dt>${say("Work state","状态")}</dt><dd>${badge(w.status || task.phase, label(w.status || task.phase))}</dd><dt>${say("Waiting for","正在等待")}</dt><dd>${esc(w.status === 'waiting_user' ? 'A decision below' : w.continuation?.trigger || w.summary || say("No wait recorded","无等待项"))}</dd><dt>${say("Next action","接下来")}</dt><dd>${esc(describe(w.continuation?.action || say("No continuation recorded","暂无后续安排")))}</dd><dt>${say("Next check","下次检查")}</dt><dd>${esc(w.continuation?.nextCheckAt ? absoluteDate(w.continuation.nextCheckAt) : say("Event driven","收到新进展后"))}</dd></dl>${(w.artifacts || []).length ? `<h4>${say("Delivered material","已交付材料")}</h4>${w.artifacts.map(a => `<p class="description">${esc(describe(a))}</p>`).join('')}` : ''}${pending.map(([id, d]) => `<div class="scope-note"><p>${esc(d.question)}</p><button type="button" class="text-button" data-action="answer-decision" data-id="${esc(id)}">${say("Answer this decision","回答问题")}</button></div>`).join('')}${why.length ? `<details class="record-disclosure"><summary>${say("Why this state","原因")}</summary>${why.map(e => `<p>${esc(label(e.kind))} · ${esc(absoluteDate(e.at || e.createdAt))}</p>`).join('')}</details>` : ''}</section>`;
}

function dagStatusGlyph(stTone) {
  if (stTone === 'good') return '<path d="M2 6.5 4.8 9.2 10 3.2"/>';
  if (stTone === 'active') return '<path d="M3.5 2.5 9.5 6 3.5 9.5Z"/>';
  if (stTone === 'warning') return '<circle cx="6" cy="6" r="4.4"/><path d="M6 3.6V6l1.8 1.2"/>';
  if (stTone === 'critical') return '<path d="M6 2 10.6 10H1.4Z"/><path d="M6 5.1v2.2m0 1.4v.1"/>';
  return '<circle cx="6" cy="6" r="3.6"/>';
}

function workRunDagMarkup(run, members) {
  const steps = run?.steps || [];
  if (!steps.length) return '';
  const byId = new Map(steps.map(step => [step.stepId, step]));
  const depth = new Map();
  const visiting = new Set();
  function layerOf(id) {
    if (depth.has(id)) return depth.get(id);
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const step = byId.get(id);
    const deps = (step?.dependsOn || []).filter(dep => byId.has(dep) && dep !== id);
    const val = deps.length ? Math.max(...deps.map(layerOf)) + 1 : 0;
    visiting.delete(id);
    depth.set(id, val);
    return val;
  }
  for (const step of steps) layerOf(step.stepId);
  const rows = new Map();
  for (const step of steps) {
    const r = depth.get(step.stepId) || 0;
    if (!rows.has(r)) rows.set(r, []);
    rows.get(r).push(step);
  }
  const orderedRows = [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, list]) => list);
  const maxCols = Math.max(1, ...orderedRows.map(row => row.length));
  const colInfo = new Map();
  orderedRows.forEach((row, rIdx) => {
    row.forEach((step, cIdx) => {
      colInfo.set(step.stepId, { row: rIdx, col: cIdx, countInRow: row.length });
    });
  });

  const edgeSpecs = [];
  let leftChannelCount = 0, rightChannelCount = 0;
  const gapCounts = new Array(orderedRows.length + 1).fill(0);
  for (const step of steps) {
    const toInfo = colInfo.get(step.stepId);
    for (const depId of new Set(step.dependsOn || [])) {
      if (!byId.has(depId)) continue;
      const fromInfo = colInfo.get(depId);
      const blocked = (step.blockedBy || []).includes(depId);
      const needsSide = toInfo.row <= fromInfo.row || toInfo.row > fromInfo.row + 1;
      let side = null, lane = -1, directExit = true, directEntry = true, exitTrack = -1, entryTrack = -1;
      if (needsSide) {
        side = 'right';
        if (fromInfo.countInRow > 1) {
          if (fromInfo.col < fromInfo.countInRow - 1 && fromInfo.col <= (fromInfo.countInRow - 1) / 2) side = 'left';
        } else if (toInfo.countInRow > 1 && toInfo.col < toInfo.countInRow - 1 && toInfo.col <= (toInfo.countInRow - 1) / 2) {
          side = 'left';
        }
        directExit = side === 'left' ? fromInfo.col === 0 : fromInfo.col === fromInfo.countInRow - 1;
        directEntry = side === 'left' ? toInfo.col === 0 : toInfo.col === toInfo.countInRow - 1;
        if (!directExit) exitTrack = gapCounts[fromInfo.row + 1]++;
        if (!directEntry) entryTrack = gapCounts[toInfo.row]++;
        lane = side === 'left' ? leftChannelCount++ : rightChannelCount++;
      }
      edgeSpecs.push({ fromId: depId, toId: step.stepId, fromRow: fromInfo.row, toRow: toInfo.row, blocked, side, lane, directExit, directEntry, exitTrack, entryTrack });
    }
  }

  const padLeft = 14 + (leftChannelCount ? leftChannelCount * 12 + 16 : 0);
  const padRight = 14 + (rightChannelCount ? rightChannelCount * 12 + 16 : 0);
  const padTop = 14 + (gapCounts[0] ? gapCounts[0] * 10 + 12 : 0);
  const padBottom = 14 + (gapCounts[orderedRows.length] ? gapCounts[orderedRows.length] * 10 + 12 : 0);
  const maxInnerGapTracks = orderedRows.length > 1 ? Math.max(0, ...gapCounts.slice(1, orderedRows.length)) : 0;
  const rowGap = Math.max(34, maxInnerGapTracks ? 22 + maxInnerGapTracks * 9 : 34);
  const colGap = 12, nodeH = 60;
  const baseNodeW = maxCols === 1 ? 300 : Math.max(168, Math.floor((324 - 24 - colGap * (maxCols - 1)) / maxCols));
  const coreWidth = Math.max(300, maxCols * baseNodeW + Math.max(0, maxCols - 1) * colGap);
  const width = padLeft + coreWidth + padRight;
  const height = padTop + orderedRows.length * nodeH + Math.max(0, orderedRows.length - 1) * rowGap + padBottom;
  const pos = new Map();
  orderedRows.forEach((row, rIdx) => {
    const countInRow = row.length;
    const nodeW = countInRow === 1 ? Math.min(300, coreWidth) : baseNodeW;
    const rowWidth = countInRow * nodeW + Math.max(0, countInRow - 1) * colGap;
    const startX = padLeft + Math.round((coreWidth - rowWidth) / 2);
    row.forEach((step, cIdx) => {
      pos.set(step.stepId, { row: rIdx, col: cIdx, countInRow, x: startX + cIdx * (nodeW + colGap), y: padTop + rIdx * (nodeH + rowGap), w: nodeW, h: nodeH, step });
    });
  });

  const leftGutterBase = padLeft - 16;
  const rightGutterBase = padLeft + coreWidth + 16;
  let hasBlocked = false;
  const edges = edgeSpecs.map(spec => {
    const from = pos.get(spec.fromId), to = pos.get(spec.toId);
    if (!from || !to) return '';
    if (spec.blocked) hasBlocked = true;
    const cls = `dag-edge ${spec.blocked ? 'blocked' : 'satisfied'}${spec.toRow <= spec.fromRow ? ' back-edge' : ''}`;
    let d;
    if (spec.side) {
      const laneX = spec.side === 'left' ? leftGutterBase - spec.lane * 12 : rightGutterBase + spec.lane * 12;
      const waypoints = [];
      if (spec.directExit) {
        const sx = spec.side === 'left' ? from.x : from.x + from.w;
        const sy = Math.round(from.y + from.h * (spec.toRow <= spec.fromRow ? 0.68 : 0.56));
        waypoints.push([sx, sy], [laneX, sy]);
      } else {
        const sx = Math.round(from.x + from.w / 2), sy = from.y + from.h;
        const exitGapY = from.row === orderedRows.length - 1
          ? from.y + from.h + 12 + spec.exitTrack * 10
          : from.y + from.h + 12 + spec.exitTrack * 9;
        waypoints.push([sx, sy], [sx, exitGapY], [laneX, exitGapY]);
      }
      if (spec.directEntry) {
        const ex = spec.side === 'left' ? to.x - 4 : to.x + to.w + 4;
        const ey = Math.round(to.y + to.h * (spec.toRow <= spec.fromRow ? 0.32 : 0.44));
        waypoints.push([laneX, ey], [ex, ey]);
      } else {
        const ex = Math.round(to.x + to.w / 2), ey = to.y - 4;
        const entryGapY = to.row === 0
          ? to.y - 12 - spec.entryTrack * 10
          : (to.y - rowGap) + 12 + spec.entryTrack * 9;
        waypoints.push([laneX, entryGapY], [ex, entryGapY], [ex, ey]);
      }
      d = orthogonalRoundedPath(waypoints, 7);
    } else {
      const sx = Math.round(from.x + from.w / 2), sy = from.y + from.h;
      const ex = Math.round(to.x + to.w / 2), ey = to.y - 4;
      const midY = Math.round((sy + ey) / 2);
      d = `M${sx},${sy} C${sx},${midY} ${ex},${midY} ${ex},${ey}`;
    }
    return `<path class="${cls}" data-from="${esc(spec.fromId)}" data-to="${esc(spec.toId)}" d="${d}" marker-end="url(#dag-arrow-${spec.blocked ? 'blocked' : 'ok'})"/>`;
  });

  const blockedStepsCount = steps.filter(step => step.blockedBy?.length).length;
  const defaultReadout = chinese ? `共 ${count(steps.length)} 步，${count(blockedStepsCount)} 步等待前置任务。选择一步可查看负责人和结果。` : `${count(steps.length)} ${steps.length === 1 ? 'step' : 'steps'}${blockedStepsCount ? ` · ${count(blockedStepsCount)} waiting on dependencies` : ''} · Hover or focus a step to inspect owner, receipt, or blockers.`;
  const nodes = [...pos.values()].map(({ x, y, w, h, step }) => {
    const member = members.get(step.memberId);
    const agent = member?.agent || '';
    const slot = agent ? agentSlot(agent) : 'slot-1';
    const stTone = tone(step.status);
    const statusRaw = label(step.status);
    const titleUnits = Math.max(8, (w - 54) / 7.2);
    const titleText = fitSvgText(step.stepId, titleUnits);
    const ownerRaw = member?.agent ? `${step.memberId} · ${person(member.agent)}` : step.memberId || say("Unassigned","待分配");
    const row2Units = Math.max(13, (w - 26) / 6.8);
    const statusFit = fitSvgText(statusRaw, Math.min(12, Math.floor(row2Units * 0.46)));
    const ownerFit = fitSvgText(ownerRaw, Math.max(6, row2Units - textUnits(statusFit) - 1.5));
    const receiptParts = [];
    if (step.blocker?.summary) receiptParts.push(step.blocker.summary);
    if (step.receipt?.summary) receiptParts.push(step.receipt.summary);
    if (step.receipt?.check) {
      const { test, observed, alternative, finding } = step.receipt.check;
      if (finding?.implication) receiptParts.push(finding.implication);
      if (test || observed) receiptParts.push([test, observed].filter(Boolean).join(' → '));
      if (alternative) receiptParts.push(`Alternative: ${alternative}`);
    }
    if (step.receipt?.receiptId) {
      const refCount = step.receipt.evidenceRefs?.length || 0;
      receiptParts.push(`Receipt ${step.receipt.receiptId}${refCount ? ` (${refCount} ${refCount === 1 ? 'ref' : 'refs'})` : ''}`);
    }
    const receiptSummary = receiptParts.join(' · ');
    const readoutParts = [
      `${step.stepId} (${statusRaw})`,
      ownerRaw,
      step.description || '',
      receiptSummary,
      step.blockedBy?.length ? `Blocked by ${step.blockedBy.join(', ')}` : '',
    ].filter(Boolean);
    const readout = readoutParts.join(' · ');
    return `<g class="dag-node ${stTone}" role="button" tabindex="0" aria-pressed="false" data-step-id="${esc(step.stepId)}" data-readout="${esc(readout)}" aria-label="${esc(readout)}" transform="translate(${x},${y})">
      <title>${esc(readout)}</title>
      <rect class="dag-box" width="${w}" height="${h}" rx="7"/>
      <rect class="dag-stripe ${stTone}" x="0" y="0" width="4" height="${h}" rx="2"/>
      <circle class="dag-agent-dot ${slot}" cx="16" cy="21" r="4"/>
      <text class="dag-step-id" x="26" y="25">${esc(titleText)}</text>
      <g class="dag-status-icon ${stTone}" transform="translate(${w - 22},15)" aria-hidden="true">${dagStatusGlyph(stTone)}</g>
      <text class="dag-step-owner" x="14" y="46">${esc(ownerFit)}</text>
      <text class="dag-step-status ${stTone}" x="${w - 10}" y="46" text-anchor="end">${esc(statusFit)}</text>
    </g>`;
  }).join('');

  return `<div class="work-run-dag">
    <div class="dag-scroll">
      <svg class="dag-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="group" aria-label="${say("Work run step dependency diagram","步骤依赖关系")}">
        <defs>
          <marker id="dag-arrow-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1.5 8.5 5 1 8.5Z" class="dag-arrow-head ok"/></marker>
          <marker id="dag-arrow-blocked" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1.5 8.5 5 1 8.5Z" class="dag-arrow-head blocked"/></marker>
        </defs>
        ${edges.join('')}${nodes}
      </svg>
    </div>
    <div class="dag-readout" data-default-readout="${esc(defaultReadout)}" aria-live="polite">${esc(defaultReadout)}</div>
    ${edges.length ? `<div class="dag-legend" aria-hidden="true"><span class="dag-legend-item"><span class="dag-line satisfied"></span>${say("Dependency ready","前置工作已完成")}</span>${hasBlocked ? `<span class="dag-legend-item"><span class="dag-line blocked"></span>${say("Waiting / blocked","等待中或遇到阻碍")}</span>` : ''}</div>` : ''}
  </div>`;
}

function proposalReference(ref) {
  if (typeof ref !== 'string') return esc(JSON.stringify(ref));
  const record = /^(memory|message|patch|document):(.+)$/.exec(ref);
  if (record && record[1] !== 'document') return sourceButton(record[1],record[2],ref,ref);
  const path = record?.[2] || ref;
  const doc = state.snapshot?.documents?.find(item => item.exists && (item.path === path || item.id === path));
  if (doc) return sourceButton('document',doc.id,ref,ref);
  if (/^https:\/\/[^\s]+$/i.test(ref)) {
    try {
      const url = new URL(ref);
      if (!url.username && !url.password) return `<a href="${esc(url.href)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${esc(ref)}</a>`;
    } catch { /* Keep malformed references as plain text. */ }
  }
  return esc(ref);
}

function proposalMarkup(run) {
  const steps = run?.steps || [];
  const receipt = steps.find(step => step.stepId === 'recommendation')?.receipt;
  const proposal = receipt?.check?.proposal || {};
  if (!proposal.question && (!receipt?.summary || (run.collaboration?.route && run.collaboration.route !== 'discovery'))) return '';
  const decisions = {pursue:say('Pursue','重点推进'),probe:say('Run a small test','先做小规模验证'),pivot:say('Explore a new approach','尝试新思路')};
  const decision = Object.hasOwn(decisions, proposal.decision) ? decisions[proposal.decision] : '';
  const review = steps.find(step => step.stepId === 'lead-check');
  const reviewed = review?.status === 'delivered' && (review.receipt?.check?.observed || review.receipt?.summary);
  const finding = review?.receipt?.check?.finding;
  const details = [
    ['reason',say('Why this decision','建议理由')],
    ['impact',say('Research value','研究价值')],
    ['closestWork',say('Closest prior work','最接近的前人工作')],
    ['difference',say('Potential novelty','可能的新意')],
    ['mechanism',say('Proposed explanation','提出的解释')],
    ['prediction',say('Prediction','对应预测')],
    ['rival',say('Competing explanation','竞争解释')],
    ['rivalPrediction',say('Competing prediction','竞争解释的预测')],
    ['probe',say('Lowest-cost test','最低成本检验')],
    ['stopIf',say('When to change course','调整方向的条件')],
    ['negativeValue',say('What a negative result would teach us','未达预期时能学到什么')],
    ['nextStep',say('Next step','下一步')]
  ];
  const alternatives = Array.isArray(proposal.alternatives) ? proposal.alternatives.filter(item=>item?.idea) : [];
  const refs = Array.isArray(receipt.evidenceRefs) ? receipt.evidenceRefs : [];
  const reviewRefs = reviewed && Array.isArray(review.receipt.evidenceRefs) ? review.receipt.evidenceRefs : [];
  return `<section class="inspector-section research-proposal" id="research-proposal">
    <header><h3>${say('Research proposal','科研提案')}</h3><strong>${decision}</strong></header>
    <h4>${esc(proposal.question || receipt.summary)}</h4>
    ${finding?.implication ? `<p><strong>${say('What the evidence changes','证据改变了什么判断')}</strong> ${esc(finding.implication)}</p>` : ''}
    <p class="hint">${reviewed ? say('Lead review recorded. The proposal describes a hypothesis to test.', '已记录负责人复核意见。提案中的假设有待检验。') : say('Proposal submitted for review.', '已记录提案，等待复核。')}</p>
    <dl>${details.filter(([key])=>proposal[key]).map(([key,label])=>`<dt>${label}</dt><dd>${esc(proposal[key])}</dd>`).join('')}</dl>
    ${alternatives.length ? `<h4>${say('Other ideas considered','其他候选方向')}</h4><ul>${alternatives.map(item=>`<li><strong>${esc(item.idea)}</strong><p>${esc(item.reason)}</p></li>`).join('')}</ul>` : ''}
    <h4>${say('Checks and sources','核查与依据')}</h4>
    ${receipt.check?.test ? `<p>${esc(receipt.check.test)}</p>` : ''}
    ${receipt.check?.observed ? `<p>${esc(receipt.check.observed)}</p>` : ''}
    ${refs.length ? `<ul>${refs.map(ref=>`<li>${proposalReference(ref)}</li>`).join('')}</ul>` : `<p class="hint">${say('No sources recorded.','未记录依据。')}</p>`}
    ${reviewed ? `<p><strong>${say('Lead review','负责人复核')}</strong> ${esc(reviewed)}</p>` : ''}
    ${reviewRefs.length ? `<ul>${reviewRefs.map(ref=>`<li>${proposalReference(ref)}</li>`).join('')}</ul>` : ''}
  </section>`;
}

function workRunMarkup(task, run) {
  const recorded = say("Not recorded","未记录");
  if (!run) {
    return `<section class="inspector-section"><h3>${say("Work mode","工作方式")}</h3>
      <p class="empty-inline">${task.requestedWorkMode ? `Requested ${esc(label(task.requestedWorkMode))}. Work run unavailable.` : recorded}</p></section>`;
  }
  const steps = run.steps || [];
  const acceptance = run.acceptance;
  const members = new Map((run.members || []).map(member => [member.memberId, member]));
  const sources = refs => (refs || []).map(ref => typeof ref === 'string' ? ref : JSON.stringify(ref)).join(', ');
  const evidenceMarkup = entry => {
    const provenance = [
      entry.stepId,
      entry.stepVersion != null ? `${say('Version','版本')} ${entry.stepVersion}` : null,
      entry.receiptId ? `${say('Receipt','交付记录')} ${entry.receiptId}` : null,
    ].filter(Boolean).join(' · ');
    const references = sources(entry.evidenceRefs);
    return `${entry.assessment ? `<p>Assessment · ${esc(label(entry.assessment))}</p>` : ''}
      ${entry.explanation ? `<p>${esc(entry.explanation)}</p>` : ''}
      ${provenance || references ? `<p>${provenance ? esc(provenance) + '<br>' : ''}${esc(references || say("References unavailable","没有找到引用"))}</p>` : ''}`;
  };
  const actor = step => {
    const member = members.get(step.memberId);
    return member?.agent ? `${step.memberId} (${person(member.agent)})` : step.memberId || recorded;
  };
  const ready = (run.readySteps || []).map(id => {
    const step = steps.find(item => item.stepId === id);
    return step ? `${actor(step)} · ${step.stepId}` : id;
  });
  const next = run.status === 'awaiting_acceptance' && run.acceptor
    ? `${person(run.acceptor)} · Accept delivery`
    : ready.join(', ') || (Array.isArray(run.readySteps) ? say("No ready steps","暂无可开始的步骤") : recorded);
  const blocked = steps.filter(step => step.blockedBy?.length);
  const requirements = (run.requirements || []).map(requirement => {
    const accepted = (acceptance?.requirementEvidence || []).filter(entry => entry.requirementId === requirement.requirementId);
    const current = (requirement.stepIds || []).flatMap(id => {
      const step = steps.find(item => item.stepId === id);
      return step?.receipt?.receiptId
        ? [{ stepId: id, stepVersion: step.receipt.stepVersion, receiptId: step.receipt.receiptId, evidenceRefs: step.receipt.evidenceRefs }]
        : [];
    });
    const hasReferences = current.some(entry => entry.evidenceRefs?.length);
    const evidenceSummary = accepted.length
      ? accepted.some(entry => entry.assessment) ? '' : say("Accepted delivery evidence","已验收的交付依据")
      : hasReferences ? say("Delivery evidence recorded","已记录交付依据") : say("No evidence references available","暂无证据来源");
    return `<article class="detail-record">
      <h4>${esc(requirement.requirementId)} · ${esc(requirement.description || recorded)}</h4>
      ${evidenceSummary ? `<p>${evidenceSummary}</p>` : ''}
      ${(requirement.stepIds || []).length ? `<p>${say('Required steps','需要完成')} · ${esc(requirement.stepIds.join(', '))}</p>` : ''}
      ${(accepted.length ? accepted : current).map(evidenceMarkup).join('')}
    </article>`;
  }).join('');
  return `<section class="inspector-section work-run">
    <h3>${say("Work run","执行进度")}</h3>
    ${workRunDagMarkup(run, members)}
    <dl class="detail-meta">
      <dt>${say("Work mode","工作方式")}</dt><dd>${esc(run.workMode ? label(run.workMode) : recorded)}</dd>
      ${run.requestedMode && run.requestedMode !== run.workMode ? `<dt>${say("Requested mode","指定方式")}</dt><dd>${esc(label(run.requestedMode))}</dd>` : ''}
      <dt>${say("Run status","执行状态")}</dt><dd>${badge(run.status || 'unknown', run.status ? label(run.status) : recorded)}</dd>
      ${acceptance?.disposition ? `<dt>${say("Delivery acceptance","验收情况")}</dt><dd>${esc(label(acceptance.disposition))}</dd>` : ''}
      <dt>${say("Next action by","下一步负责人")}</dt><dd>${esc(next)}</dd>
      <dt>${say("Blocked steps","遇到阻碍的步骤")}</dt><dd>${blocked.length ? blocked.map(step => `<div>${esc(step.stepId)} ${say('waits for','等待')} ${esc(step.blockedBy.join(', '))}</div>`).join('') : Array.isArray(run.steps) ? say("None recorded","无") : recorded}</dd>
      ${run.workMode === 'investigate' && typeof run.evidenceUnlocked === 'boolean' ? `<dt>${say("Independent evidence","独立证据")}</dt><dd>${run.evidenceUnlocked ? say("Released","已开放") : say("Release pending","等待开放")}</dd>` : ''}
    </dl>
    ${run.selectionReason ? `<p class="hint">${esc(run.selectionReason)}</p>` : ''}
    ${run.taskId && run.taskId !== task.id ? taskButton(run.taskId, say("Open work run task","查看相关任务")) : ''}
    ${run.collaboration ? `<details class="record-disclosure"><summary>${say("Members, assignments and write scope","成员、分工与可修改的文件")}</summary>${steps.map(step => `<article class="detail-record"><h4>${esc(step.description || step.stepId)}</h4><p>${esc(actor(step))} · ${esc(label(step.status))}</p><p>${esc(step.writeRoots?.length ? step.writeRoots.join(', ') : say("Read-only scope","只读"))}</p></article>`).join('')}</details>` : ''}
    ${requirements ? `<h3 class="space-top-16">${say("Delivery requirements","交付要求")}</h3>${requirements}` : `<p class="empty-inline">${say("No delivery requirements recorded.","尚未记录交付要求。")}</p>`}
    ${acceptance?.openQuestions?.length ? `<h3 class="space-top-16">${say("Open questions","待解决的问题")}</h3>
      <ul class="description work-run-questions">${acceptance.openQuestions.map(question => `<li>${esc(question)}</li>`).join('')}</ul>` : ''}
  </section>`;
}

function effortLabel(source) {
  return ({ luna_judge: 'Luna Router', explicit_user: say("Manual selection","手动选择"), fixed_model: say("Role policy","角色设置"),
    task_cache: say("Task cache","沿用本次结果"), task_binding: say("Task setting","任务设置"), session_binding: say("Session setting","会话设置"),
    plan: say("Dispatch plan","分工计划") })[source] || label(source);
}
function operationMarkup(operation) {
  const { effortRouting, ...executionResult } = operation.result || {};
  const result = effortRouting?.effort ? executionResult : operation.result;
  const routingMarkup = effortRouting?.effort ? `<p><strong>${say("Effort","推理强度")}</strong> ${esc(label(effortRouting.effort))}${effortRouting.source ? ` · ${esc(effortLabel(effortRouting.source))}` : ''}</p>${effortRouting.reason ? `<p class="hint">${esc(effortRouting.reason)}</p>` : ''}` : '';
  return `<div class="operation"><div class="operation-head"><strong>${esc(label(operation.type))}</strong>${badge(operation.state)}</div><p>${esc(operation.summary || operation.error?.message || (typeof operation.error === 'string' ? operation.error : '') || say("Workbench operation recorded.","操作已记录。"))}</p>${routingMarkup}${result ? `<p class="mono-id">${esc(typeof result === 'string' ? result : JSON.stringify(result))}</p>` : ''}<p class="hint">Operation ${esc(operation.id)}. This state describes the request.</p></div>`;
}

function taskDetailContent() {
  const detail = state.detail, task = detail.task, tab = state.detailTab;
  if (tab === 'board') return collaborationBoardMarkup(detail);
  if (tab === 'scope') {
    return `<h3 class="scope-heading">${say("Read scope","可以读取")}</h3><div class="scope-paths">${(task.readRoots || []).map(p => `<code>${esc(p)}</code>`).join('') || `<span class="hint">${say("No read roots recorded.","没有指定可读取的文件。")}</span>`}</div>
      <h3 class="scope-heading space-top-16">${say("Write scope","可以修改")}</h3><div class="scope-paths">${(task.writeRoots || []).map(p => `<code>${esc(p)}</code>`).join('') || `<span class="hint">${say("No write roots recorded.","没有指定可修改的文件。")}</span>`}</div>
      <section class="inspector-section"><h3>${say("Session binding &amp; wakeup route","会话与自动通知")}</h3>${detail.route ? `<div class="route-panel"><strong>${esc(label(detail.route.driver))}</strong> · ${detail.route.enabled === true ? say("Route enabled","通知已开启") : detail.route.enabled === false ? say("Route disabled","通知已关闭") : say("Route state unknown","通知状态未知")}<p>Recipient: ${esc(person(detail.route.toAgent))}<br>${say("Target session:","目标会话")} <span class="mono-id">${esc(detail.route.targetSessionId || say("Not bound","未连接"))}</span><br>Last dispatch: ${esc(absoluteDate(detail.route.lastDispatchAt))}<br>Last delivery: ${esc(absoluteDate(detail.route.lastDeliveryAt))}</p>${detail.route.receipt ? `<p>Receipt: ${esc(typeof detail.route.receipt === 'string' ? detail.route.receipt : JSON.stringify(detail.route.receipt))}</p>` : ''}${detail.route.lastError ? `<p>Last error: ${esc(typeof detail.route.lastError === 'string' ? detail.route.lastError : JSON.stringify(detail.route.lastError))}</p>` : ''}</div>` : `<p class="empty-inline">${say("No automatic wakeup route recorded.","没有设置自动通知。")}</p>`}<dl class="detail-meta"><dt>${say("Required session","指定会话")}</dt><dd class="mono-id">${esc(task.requiredConversationId || say("Not specified","未指定"))}</dd><dt>${say("Bound session","当前会话")}</dt><dd class="mono-id">${esc(task.boundConversationId || say("Not recorded","未记录"))}</dd></dl></section>
      ${task.resultPreview ? `<section class="inspector-section"><h3>${say("Result preview","结果预览")}</h3><p class="description">${esc(task.resultPreview)}</p><div class="record-actions">${sourceButton('task', task.id, say("Read full result","查看完整结果"), task.title, 'result')}</div></section>` : ''}`;
  }
  const records = detail[tab] || [];
  const omitted = detail.limits?.[tab];
  const loadMore = detail._hasMore?.[tab] ?? (typeof omitted === 'number' ? omitted > 0 : !!omitted?.hasMore || !!omitted?.omitted);
  return (records.length ? records.map(record => {
    if (tab === 'messages') {
      return `<article class="detail-record"><div class="record-head"><span>${esc(person(record.fromAgent))}${record.toAgent ? ` → ${esc(person(record.toAgent))}` : ''}</span>${time(record.createdAt)}</div><h4>${esc(record.subject || say("Message","消息"))}</h4><p>${esc(record.preview || say("No preview recorded.","暂无预览。"))}</p><div class="receipt-line">${esc(label(record.status))} · ${say('wakeup','通知')} ${esc(label(record.wakeupStatus).toLowerCase())}${record.replyTo ? ` · ${say('reply to','回复')} ${esc(record.replyTo)}` : ''}</div><div class="record-actions">${sourceButton('message', record.id, say("Read original","查看原文"), record.subject)}<button type="button" class="text-button" data-action="reply" data-id="${esc(record.id)}">${say("Reply","回复")}</button></div></article>`;
    }
    if (tab === 'patches') {
      return `<article class="detail-record"><div class="record-head"><span>${esc(person(record.fromAgent))}</span>${time(record.createdAt)}</div><h4>${esc(record.summary || say("Submitted artifact","已提交的修改"))}</h4><p>${esc((record.targetFiles || []).join(', ') || say("No target files declared.","未指定目标文件。"))}</p><div class="receipt-line">${esc(label(record.kind))} · ${esc(label(record.status))}${record.supersedes ? ` · supersedes ${esc(record.supersedes)}` : ''}${record.supersededBy ? ` · superseded by ${esc(record.supersededBy)}` : ''}</div>${record.dependsOn?.length ? `<p>Depends on: ${esc(record.dependsOn.join(', '))}</p>` : ''}<div class="record-actions">${sourceButton('patch', record.id, say("Read artifact","查看修改"), record.summary)}</div></article>`;
    }
    return `<article class="detail-record"><div class="record-head"><span>${esc(person(record.actor))}</span>${time(record.createdAt)}</div><h4>${record.passed === true ? say("Passing check declared","检查记录显示通过") : record.passed === false ? say("Failing check declared","检查记录显示未通过") : say("Check result unknown","检查结果未知")}</h4><p>${esc(record.summary || say("No validation summary recorded.","暂无检查摘要。"))}</p><div class="receipt-line">Applied: ${record.applied === true ? 'yes' : record.applied === false ? 'no' : 'unknown'} · ${esc(record.id)}</div></article>`;
  }).join('') : `<p class="empty-inline">No ${tab === 'patches' ? 'artifacts' : tab === 'validations' ? 'validation records' : 'messages'} recorded for this task.</p>`) + (loadMore ? `<button type="button" class="text-button" data-action="detail-more" data-tab="${tab}">Load more ${tab === 'patches' ? 'artifacts' : tab === 'validations' ? 'checks' : 'messages'}</button>` : '');
}

async function loadDetailMore(tab) {
  const detail = state.detail, id = detail.task.id;
  const button = $('[data-action="detail-more"]');
  if (button) { button.disabled = true; button.textContent = say("Loading records…","正在读取…"); }
  try {
    const result = await api(endpoint('/api/' + tab, { taskId: id, cursor: detail._cursors?.[tab], limit: 100 }));
    if (state.selection?.type !== 'task' || state.selection.id !== id) return;
    const known = new Set(detail[tab].map(item => item.id));
    detail[tab].push(...result.items.filter(item => !known.has(item.id)));
    detail._cursors = { ...detail._cursors, [tab]: result.nextCursor };
    detail._hasMore = { ...detail._hasMore, [tab]: result.hasMore };
    renderTaskInspector();
  } catch (error) {
    toast(error.message);
    if (button) { button.disabled = false; button.textContent = say("Try loading more","查看更多"); }
  }
}

function selectEvidence(id, open = true) {
  const pool = [...state.items, ...(state.snapshot?.recentEvidence || [])];
  const uniquePool = [...new Map(pool.map(record => [String(record.id), record])).values()];
  const item = uniquePool.find(record => String(record.id) === String(id));
  if (!item) return;
  ++state.detailVersion;
  clearTimeout(state.pollTimer);
  state.selection = { type: 'evidence', id };
  state.detail = null;
  const dependents = uniquePool.filter(other => (other.dependsOn || []).map(String).includes(String(item.id)));
  $('#inspector').innerHTML = inspectorHeader(say("Record details","记录详情")) + `
    <span class="mono-id inspector-id">${esc(label(item.kind))} · #${esc(item.id)}</span>
    <h2>${esc(item.title)}</h2>
    <div class="status-row space-top-12">${badge(item.claimStatus || item.recordState)}</div>
    <p class="description">${esc(item.summary || say("No summary recorded.","还没有摘要。"))}</p>
    <div class="inspector-actions">${sourceButton('memory', item.id, say("Read original record","查看原始记录"), item.title)}</div>
    <dl class="detail-meta">
      <dt>${say("Record ID","记录编号")}</dt><dd class="mono-id">#${esc(item.id)}</dd>
      <dt>${say("Record state","版本状态")}</dt><dd>${esc(label(item.recordState))}</dd>
      <dt>${say("Claim status","观点状态")}</dt><dd>${esc(item.kind === 'claim' ? label(item.claimStatus) : say("Not applicable","不适用"))}</dd>
      <dt>${say("Scope","范围")}</dt><dd>${esc(item.scope || say("Not recorded","未记录"))}</dd>
      <dt>${say("Source","来源")}</dt><dd class="mono-id">${esc(item.source || say("Not recorded","未记录"))}</dd>
      <dt>${say("Updated","最近更新")}</dt><dd>${esc(absoluteDate(item.updatedAt))}</dd>
    </dl>
    <section class="inspector-section">
      <h3>${say("Depends on (upstream)","依据哪些记录")}</h3>
      ${item.dependsOn?.length ? item.dependsOn.map(dependency => {
        const refRecord = uniquePool.find(r => String(r.id) === String(dependency));
        return `<div class="dependency-source">${refRecord ? `<button type="button" class="text-button" data-action="evidence" data-id="${esc(refRecord.id)}">#${esc(refRecord.id)} · ${esc(refRecord.title)}</button>` : ''}${sourceButton('memory', dependency, refRecord ? say("Source","来源") : 'Read #' + dependency, 'Memory dependency: ' + dependency)}</div>`;
      }).join('') : `<p class="empty-inline">${say("No upstream dependencies recorded.","没有引用更早的记录。")}</p>`}
    </section>
    <section class="inspector-section">
      <h3>${say("Referenced by (downstream)","哪些记录引用了它")}</h3>
      ${dependents.length ? dependents.map(child => `<div class="dependency-source"><button type="button" class="text-button" data-action="evidence" data-id="${esc(child.id)}">#${esc(child.id)} · ${esc(child.title)}</button><span class="dep-kind">${esc(label(child.kind))}</span></div>`).join('') : `<p class="empty-inline">${say("No loaded records depend on this record.","已加载的记录中还没有引用它的内容。")}</p>`}
    </section>
    <div class="model-note">${say("Check the scope and sources in the original record before relying on a claim.","引用观点之前，请先查看原文，确认适用条件。")}</div>`;
  if (open) showInspector();
  renderView();
}

async function pollOperation(id, taskId) {
  clearTimeout(state.pollTimer);
  state.pollTimer = setTimeout(async () => {
    if (state.selection?.type !== 'task' || state.selection.id !== taskId) return;
    try {
      const operation = await api('/api/operations/' + encodeURIComponent(id));
      if (state.selection?.id !== taskId) return;
      state.detail.operation = operation;
      renderTaskInspector();
      if (['pending','running'].includes(operation.state)) pollOperation(id, taskId);
      else { toast(`Dispatch operation ${label(operation.state).toLowerCase()}.`); await refresh(); }
    } catch (error) { toast(`Operation status could not be refreshed: ${error.message}`); }
  }, 2000);
}
async function openSource(kind, id, title, field = '') {
  const version = ++state.sourceVersion;
  state.source = { kind, id, title, field, offset: 0, totalLength: null, hasMore: false };
  $('#source-title').textContent = title || say("Original source","原始记录");
  $('#source-text').textContent = '';
  $('#source-meta').textContent = say("Fetching a bounded section of the original record.","正在读取原始记录。");
  $('#source-status').textContent = say("Loading source…","正在读取原文…");
  $('#source-more').hidden = true;
  $('#source-copy').disabled = true;
  $('#source-download').disabled = true;
  if (!$('#source-dialog').open) $('#source-dialog').showModal();
  await loadSource(version);
}
async function loadSource(version = state.sourceVersion) {
  const source = state.source;
  if (!source) return;
  $('#source-more').disabled = true;
  $('#source-status').textContent = say("Loading source…","正在读取原文…");
  try {
    const result = await api(endpoint('/api/source', { kind: source.kind, id: source.id, field: source.field, offset: source.offset, limit: 16000 }));
    if (version !== state.sourceVersion) return;
    $('#source-text').textContent += result.text;
    source.offset = result.offset + Array.from(result.text).length;
    source.totalLength = result.totalLength;
    source.hasMore = result.hasMore;
    $('#source-meta').textContent = `${result.sourceLabel || source.id} · ${source.offset.toLocaleString()} / ${count(result.totalLength)} ${say('characters loaded','字')}`;
    $('#source-status').textContent = result.hasMore ? say("More of this source is available.","还有更多内容。") : say("End of original source.","已加载全部原文。");
    $('#source-more').hidden = !result.hasMore;
    $('#source-more').textContent = say("Load next section","加载下一段");
    $('#source-copy').disabled = source.offset === 0;
    $('#source-download').disabled = source.offset === 0;
  } catch (error) {
    if (version === state.sourceVersion) {
      $('#source-status').textContent = error.message;
      $('#source-more').hidden = false;
      $('#source-more').textContent = say("Retry section","重试");
    }
  } finally {
    if (version === state.sourceVersion) $('#source-more').disabled = false;
  }
}
async function copyLoadedSource() {
  if (!state.source || !state.source.offset) return;
  const version = state.sourceVersion;
  const text = $('#source-text').textContent;
  const button = $('#source-copy');
  button.disabled = true;
  try {
    await navigator.clipboard.writeText(text);
    if (version === state.sourceVersion) $('#source-status').textContent = say("Copied the currently loaded text. Unloaded sections are not included.","已复制当前加载的文字。");
  } catch {
    if (version === state.sourceVersion) $('#source-status').textContent = say("The browser blocked clipboard access. Download the loaded text to save a local copy.","浏览器禁止复制。你可以下载原文。");
  } finally {
    if (version === state.sourceVersion) button.disabled = false;
  }
}
function downloadLoadedSource() {
  const source = state.source;
  if (!source || !source.offset) return;
  const blob = new Blob([$('#source-text').textContent], { type: 'text/plain;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeId = String(source.id).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'source';
  link.href = objectUrl;
  link.download = `${source.kind}-${safeId}-loaded-0-${source.offset}.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  $('#source-status').textContent = say("Prepared a local text download of the currently loaded range. Unloaded sections are not included.","已准备下载当前加载的内容。");
}
const dialogHeader = (context, title, description = '') => `<header class="dialog-heading"><div><h2 id="dialog-title">${esc(title)}</h2>${description ? `<p>${esc(description)}</p>` : `<p class="dialog-subtitle">${esc(context)}</p>`}</div><button class="icon-button" type="button" data-close="action-dialog" aria-label="${say("Close dialog","关闭对话框")}">${icon('close')}</button></header>`;
function openDialog(markup) {
  $('#dialog-content').innerHTML = markup;
  const dialog = $('#action-dialog');
  if (!dialog.open) dialog.showModal();
  const focusTarget = $('form input:not([type="hidden"]), form textarea, form select', dialog) || $('.dialog-footer button', dialog) || $('button', dialog);
  focusTarget?.focus();
}
function showAccess() {
  openDialog(`${dialogHeader(say("Local access","本地连接"),say("Connect to this workspace","连接工作台"),say('Use the token from the address printed by the local server. It stays in this tab.', '粘贴本地服务启动时给出的访问密钥。密钥只保存在当前标签页。'))}<form id="access-form"><div class="dialog-body"><div class="form-field"><label for="access-token">${say("Access token","访问密钥")}</label><input type="password" id="access-token" name="token" autocomplete="off" required placeholder="${say("Paste the token printed by the server","粘贴本地服务提供的密钥")}"><small>${say("The token is sent only to this workbench’s same-origin API.","密钥只会发送给这个本地工作台。")}</small></div><div class="dialog-message" role="status"></div></div><footer class="dialog-footer"><button type="button" class="button quiet" data-close="action-dialog">${say("Cancel","取消")}</button><button class="button primary" type="submit">${say("Connect workspace","连接项目")}</button></footer></form>`);
}
const nativeCollaborationPrefix = /^\s*(?:\[\/((?:codex_|throughline-)?(?:boost|swarm|teamwork)|discover)\]\\?\(slashCommand;\1\\?\)|[/$]((?:codex_|throughline-)?(?:boost|swarm|teamwork))|\/(discover)|\$(throughline))(?=\s|$|[:：])/i;

function discoveryRequest(data) {
  const field = data.field?.trim(), bottleneck = data.bottleneck?.trim();
  if (!field && !bottleneck) throw new Error(say('Enter a research field or a problem to explore.', '请填写研究领域或尚未解决的问题。'));
  const focus = discoveryChoices().find(([key]) => key === data.focus);
  const materials = [
    [say('Field','研究领域'), field],
    [say('Open problem','尚未解决的问题'), bottleneck],
    [say('Sources to check','待核对的资料'), data.sources?.trim()],
    [say('Constraints','研究限制'), data.constraints?.trim()],
    [say('Possible disproof','可能推翻假设的结果'), data.disproof?.trim()]
  ].filter(([,value]) => value).map(([heading, value]) => heading + '\n' + value);
  const instructions = say(
    'Choose the most consequential open question. Explain the advance over the closest prior work, test the weakest inference and contrast rival predictions under matched conditions. Run a cheap read-only check where possible. Use counterexamples to improve the explanation. Return the proposal here with sources, a reproducible check and the most informative next experiment. Only create extra deliverables on explicit request.',
    '选出最值得研究的问题，说明比最接近的工作推进了什么。检验最薄弱的推导，在相同条件下区分竞争解释。先做可行的只读验证，利用反例改进机制。直接在回复中给出研究方案、证据、复现方法和最有价值的下一项实验。仅在用户明确要求时制作额外交付物。');
  const title = Array.from((bottleneck || field).replace(/\s+/g,' ')).slice(0,76).join('');
  const prompt = '/discover ' + [...materials, focus?.[3], instructions].filter(Boolean).join('\n\n');
  return {title, prompt, collaborationMode:'teamwork', readRoots:['.'], writeRoots:[]};
}

function updateDiscoveryPreview(form) {
  const preview = $('#discover-preview',form);
  try { preview.textContent = discoveryRequest(Object.fromEntries(new FormData(form))).prompt; }
  catch (error) { preview.textContent = error.message; }
}

function showDiscovery(focus, probe) {
  const demo = state.snapshot?.mode === 'demo';
  const sample = isEstuaryDemo(state.snapshot);
  const optional = say('Optional','选填');
  openDialog(`${dialogHeader('',discoverLabel(),say('A field or a question is enough. Research agents will explore improvements independently, then compare ideas and suggest a first test.', '写下研究领域或一个难题即可。多位研究助手会分头寻找改进空间，再比较思路，提出值得先试的想法。'))}
    <form id="discover-form"><div class="dialog-body">
      <div class="form-grid">
        <div class="form-field"><label for="discover-field">${say('Research field','研究领域')}</label>
          <input id="discover-field" name="field" maxlength="300" placeholder="${say('For example, water quality monitoring','例如，水质监测')}"></div>
        <div class="form-field"><label for="discover-focus">${say('Where to start','从哪里切入')}</label>
          <select id="discover-focus" name="focus"><option value="">${say('Compare possible directions','综合比较研究方向')}</option>
            ${discoveryChoices().map(([key,,title])=>`<option value="${key}" ${focus===key?'selected':''}>${title}</option>`).join('')}
          </select></div>
      </div>
      <div class="form-field"><label for="discover-bottleneck">${say('What is still unexplained?','现在卡在哪个问题上？')}</label>
        <textarea id="discover-bottleneck" name="bottleneck" rows="3" maxlength="6000" placeholder="${say('What observation is hard to explain? Where do current approaches fall short?', '什么现象难以解释？已有方法还解决不了什么问题？')}"></textarea></div>
      <div class="form-field"><label for="discover-sources">${say('Sources to check','参考资料')} <span class="optional">${optional}</span></label>
        <textarea id="discover-sources" class="short-textarea" name="sources" maxlength="12000" rows="2" placeholder="${say('Paper titles, project files or notes','论文标题、项目文件名或笔记摘录')}"></textarea></div>
      <div class="form-grid">
        <div class="form-field"><label for="discover-constraints">${say('Constraints','研究限制')} <span class="optional">${optional}</span></label>
          <input id="discover-constraints" name="constraints" maxlength="2000" placeholder="${say('Time, data or computing budget','时间、数据或算力预算')}"></div>
        <div class="form-field"><label for="discover-disproof">${say('What could disprove it?','什么结果能推翻假设？')} <span class="optional">${optional}</span></label>
          <input id="discover-disproof" name="disproof" maxlength="2000" placeholder="${say('A result that would change your mind','能改变你判断的观察结果')}"></div>
      </div>
      <div class="discovery-outcome"><strong>${say('What to expect','预期交付')}</strong>
        <p>${say('A proposal explaining the research value, a potential advance over prior work, competing explanations and the cheapest test to tell them apart.', '一份科研提案，说明研究价值、相对已有工作的新意、竞争解释，以及区分这些解释的最低成本检验。')}</p>
      </div>
      <details class="scope-settings"><summary>${say('Preview the team request','预览协作请求')}</summary><pre class="record-json" id="discover-preview"></pre></details>
      <p class="scope-summary">${icon('lock')}<span>${demo ? say('Demo only. Nothing will be sent to a model.', '仅保存在演示中，不会调用模型。') : say('Read-only access to this project. Saving records the request without starting any work.', '项目文件只读。保存只会记录请求，不会自动开始执行。')}</span></p>
      <div class="dialog-message" role="status"></div>
    </div><footer class="dialog-footer"><button type="button" class="button quiet" data-close="action-dialog">${say('Cancel','取消')}</button>
      <button id="discover-submit" type="submit" class="button primary">${say('Save team request','保存协作请求')}</button></footer></form>`);
  const form = $('#discover-form');
  if (sample) {
    form.elements.field.value = say('Estuary monitoring','河口水质监测');
    form.elements.bottleneck.value = say('How can we tell whether gaps in readings make a stable sensor look as if it is drifting?', '怎样判断读数缺失是否会让稳定的传感器看起来发生了漂移？');
    form.elements.constraints.value = say('Use simulated data only','只使用模拟数据');
    if (probe === 'sampling') {
      form.elements.bottleneck.value = say(
        'A sensor is biased for three consecutive slots in a 12-slot day. When should we take two reference readings to maximize worst-case detection if one of those three readings is missing?',
        '一天有 12 个时段，仪器连续 3 个时段出现偏差，其中一次读数缺失。如何安排两次同步复测，让最不利情况下的检出率尽可能高？');
      form.elements.constraints.value = say('Simulated data. Gaps are fixed before random sampling.', '仅用模拟数据。缺失位置在随机抽样前已确定。');
    }
  }
  form.addEventListener('input', () => updateDiscoveryPreview(form));
  updateDiscoveryPreview(form);
}

function workPlanFields() {
  if (!state.capabilities?.workRunsAvailable) {
    return `<p class="hint">${say("For work modes, open the workbench from a bound Codex coordinator session.","需要高级分工时，请从项目负责人的 Codex 会话中打开工作台。")}</p>`;
  }
  return `<div class="form-field">
    <label for="task-work-mode">${say("Work mode","工作方式")}</label>
    <select id="task-work-mode" name="workMode" aria-describedby="task-work-plan-help">
      <option value="auto">${say("Automatic","自动选择")}</option>
      <option value="single">${say("Single","单人完成")}</option>
      <option value="parallel">${say("Parallel","分头处理")}</option>
      <option value="investigate">${say("Investigate","调查原因")}</option>
      <option value="milestone">${say("Milestone","分阶段推进")}</option>
    </select>
  </div>
  <div class="form-field">
    <label for="task-work-plan">${say("Work plan (JSON)","执行计划（JSON）")}</label>
    <textarea id="task-work-plan" name="workPlan" rows="5" spellcheck="false" aria-describedby="task-work-plan-help" placeholder='{"members": [], "steps": [], "requirements": []}'></textarea>
    <small id="task-work-plan-help">${say("Required for parallel, investigate, and milestone. Declare members by memberId and agent, steps by stepId and memberId, and delivery requirements by requirementId. Use dependsOn for step dependencies and stepIds to connect a requirement to its evidence. Multi-member runs require existing conversation bindings.","仅手动安排并行、调查或分阶段工作时需要填写。使用 members、steps 和 requirements 指定成员、步骤和交付要求。可用 dependsOn 声明前置步骤。多人任务需要先连接各成员的会话。")}</small>
  </div>`;
}
function helpPanel() {
  const demo = state.snapshot?.mode === 'demo';
  const guide = [
    ['compass',discoverLabel(),say('Enter a field or an unsolved problem. The research team can compare prior work, challenge proposed explanations and suggest a test. Saving only records the request.', '输入研究领域或尚未解决的难题。团队可以分头查找相关工作、质疑不同解释，再提出可验证的方案。保存请求不会自动执行。')],
    ['plus',say('Describe what you need','写下你想解决的问题'),say('Choose New task. Add a goal, the material to use and what a good answer should include. Saving does not start a model.', '点「新建任务」，说明目标、可用资料和你期待的结果。保存只会创建记录，不会启动模型。')],
    ['map',say('Choose how to work','选择合适的工作方式'),say('Pick one person for a simple task, Boost for a second opinion, Swarm for independent checks or Teamwork for a project with several stages.', '简单任务交给一位成员。需要第二种意见选 Boost，多条线索一起查选 Swarm，分阶段完成选 Teamwork。')],
    ['tasks',say('Check the next action','知道接下来要做什么'),say('For a single task, set a model and review the details before choosing Start. A team request is handed to the project lead. Requests for your input appear on Overview.', '单人任务要先指定模型，再从任务详情确认开始。多人任务由项目负责人接手安排。需要你决定的事情会列在概览里。')],
    ['book',say('Review the result','核对交付结果'),reviewHint()]
  ];
  openDialog(`${dialogHeader('',say('Using Throughline for research','怎样使用主线科研工作台？'),demo?
    say('This is a fictional example. Changes stay in this demo until its server stops. No providers are contacted.', '这里是示例项目。你可以放心试用，操作只在演示服务运行期间保留，不会调用真实模型。'):
    say('Begin with your goal. Open the details only when you need them.', '从一个目标开始。需要时再展开高级选项。'))}
    <div class="dialog-body how-to">${guide.map(([symbol,title,text])=>`<div><span>${icon(symbol)}</span><div><h3>${title}</h3><p>${text}</p></div></div>`).join('')}</div>
    <footer class="dialog-footer"><button class="button quiet" data-close="action-dialog">${say('Close','知道了')}</button><button class="button primary" data-action="create">${icon('plus')}${say('New task','新建任务')}</button></footer>`);
}
function reviewAttention(index) {
  const item = state.snapshot?.attention?.[index];
  if (!item) return;
  const { title, reason } = attentionCopy(item);
  const actions = item.actions || [];
  const approve = actions.includes('approve_dispatch') && item.decisionId;
  const retry = actions.includes('retry_delivery') && item.taskId;
  const answer = actions.includes('answer_decision') && item.taskId && item.decisionId;
  const reply = actions.includes('answer_and_resume') && item.taskId;
  const button = (action,id,text)=>`<button type="button" class="button primary" data-action="${action}" data-id="${esc(id)}" data-task="${esc(item.taskId || '')}">${text}</button>`;
  const tip = approve ? say('Approval may start the proposed work. Review the task first.', '同意后可能启动这项工作，请先查看任务范围。') :
    retry ? say('Retry asks the team to deliver the message again.', '重试会让团队再次发送消息。') :
    reply ? say('A reply gives the team direction. It does not change file permissions.', '回复会将你的意见告诉团队，不会自动更改文件权限。') : '';
  openDialog(`${dialogHeader(say('Review request','待确认事项'),title,reason)}
    <div class="dialog-body request-review"><p>${tip}</p>
    ${state.snapshot.mode === 'demo' ? `<p class="hint">${say('Demo only. No real work will start.','当前为演示，操作不会启动真实任务。')}</p>` : ''}
    ${item.preview && item.preview !== reason ? `<details class="record-disclosure" ${item.reasonCode === 'default_updated'?'open':''}><summary>${say('Original request','查看原始说明')}</summary><p>${esc(item.preview)}</p></details>` : ''}
    <p class="dialog-message" role="status"></p></div>
    <footer class="dialog-footer">
    <button type="button" class="button quiet" data-close="action-dialog">${say('Later','稍后处理')}</button>
    ${item.taskId ? taskButton(item.taskId,say('View task','查看任务'),'button quiet') : ''}
    ${approve ? button('approve-decision',item.decisionId,say('Approve and queue','同意并安排')) : ''}
    ${retry ? button('retry-delivery',item.taskId,say('Retry delivery','重新发送')) : ''}
    ${answer ? button('answer-decision',item.decisionId,say('Answer question','回答问题')) : ''}
    ${reply ? button('answer-attention',item.taskId,say('Write reply','写下意见')) : ''}</footer>`);
}

const makeWorkflows = () => ([
  ['', 'person',say('One person','单人处理'),say('One person works on the request. Select a model below to enable Start.', '适合一件明确的事。要在这里启动任务，请在下方指定模型。')],
  ['auto','compass',say('Help me choose','帮我选择'),say('The project lead decides how to divide the work.', '由项目负责人根据目标安排合适的分工。')],
  ['boost','review','Throughline Boost',say('Get a draft, a second opinion and a revised result.', '一个人先完成，另一人独立检查，发现问题再修正。')],
  ['swarm','map','Throughline Swarm',say('Split independent questions and bring the answers together.', '把能独立回答的问题分头调查，再汇总成一个结果。')],
  ['teamwork','tasks','Throughline Teamwork',say('Work through several stages, checking the result at each stage.', '分阶段推进，每一步核对结果，再交给下一位成员。')]
]);
let workflows = makeWorkflows();
function collaborationFields() {
  return `<fieldset class="mode-chooser"><legend>${say('How should the team work?', '怎么完成这项任务？')}</legend>
    <div class="mode-options">${workflows.map(([mode,symbol,name,hint],i)=>`<label title="${hint}">
      <input type="radio" name="collaborationMode" value="${mode}" ${!i?'checked':''} aria-describedby="mode-hint">
      <span>${icon(symbol)}${name}</span></label>`).join('')}</div>
    <p id="mode-hint" aria-live="polite">${workflows[0][3]}</p>
  </fieldset>`;
}
function updateCollaborationForm(form) {
  const prefix = form.elements.prompt.value.match(nativeCollaborationPrefix);
  const command = prefix?.slice(1).find(Boolean)?.toLowerCase().replace(/^(?:codex_|throughline-)/, "");
  const mode = ['discover','throughline'].includes(command) ? 'teamwork' : command || form.elements.collaborationMode.value;
  if (prefix) form.elements.collaborationMode.value = mode;
  const manual = $('[data-manual-task-fields]', form);
  const advanced = $('[data-advanced-task-fields]', form);
  manual.hidden = advanced.hidden = Boolean(mode);
  const hint = workflows.find(([value])=>value===mode);
  $('#mode-hint',form).textContent = (prefix ? say('Selected by the command in your request. ','已按正文中的指令选择。') : '') + (hint?.[3] || '');
  const plan = $('#task-work-plan',form);
  if (plan) plan.required = !mode && ['parallel','investigate','milestone'].includes($('#task-work-mode',form).value);
  const button = $('[type="submit"]', form);
  if (!button.disabled) button.textContent = mode ? say('Save team request','保存协作请求') : say('Create task','创建任务');
}
function showCreate() {
  const demo = state.snapshot?.mode==='demo';
  openDialog(`${dialogHeader('',say('New task','新建任务'),demo?
    say('Try a sample or write your own. This demo will not run a model.', '可以试用示例，也可以自己填写。演示项目不会调用真实模型。'):
    say('Describe the result you need. You can review the task before it starts.', '写下你希望得到的结果，保存后再确认是否开始。'))}
    <form id="create-form"><div class="dialog-body">
      <div class="form-field"><div class="field-head"><label for="task-title">${say('Task title','任务名称')}</label><button type="button" class="text-button" data-action="example">${say('Fill in an example','填入示例')}</button></div>
        <input id="task-title" name="title" required maxlength="200" placeholder="${say('Check a research claim','核对一个研究结论')}"></div>
      <div class="form-field"><label for="task-prompt">${say('What should the team do?', '希望团队帮你做什么？')}</label>
        <textarea id="task-prompt" name="prompt" required rows="3" maxlength="64000" placeholder="${esc(researchPrompt())}"></textarea></div>
      ${collaborationFields()}
      <div data-manual-task-fields class="form-grid owner-fields">
        <div class="form-field"><label for="task-owner">${say('Assign to','交给谁')}</label><select id="task-owner" name="assignedTo"><option value="codex">Codex</option><option value="claude-code">Claude Code</option><option value="antigravity">Antigravity</option></select></div>
        <div class="form-field"><label for="task-model">${say('Model for execution','执行模型')}</label><input id="task-model" name="requiredModel" placeholder="${demo?say('Demo model','演示模型'):say('Optional until start','可以先留空')}"></div>
      </div>
      <details class="scope-settings"><summary>${say('File access and advanced settings','文件权限与高级设置')}</summary>
        <div class="form-grid">
          <div class="form-field"><label for="task-read">${say('Readable paths','可以读取的路径')}</label><textarea id="task-read" name="readRoots" rows="2" class="short-textarea">.</textarea><small>${say('One project path per line. A dot allows the project folder.', '每行一个项目内路径。点号表示整个项目文件夹。')}</small></div>
          <div class="form-field"><label for="task-write">${say('Writable paths','可以修改的路径')}</label><textarea id="task-write" name="writeRoots" rows="2" class="short-textarea" placeholder="${say('Leave empty for read only','留空表示只读')}"></textarea></div>
          <div class="form-field"><label for="task-priority">${say('Priority','优先级')}</label><select id="task-priority" name="priority">${['normal','high','urgent','low'].map(k=>`<option value="${k}">${label(k)}</option>`).join('')}</select></div>
        </div>
        <div data-advanced-task-fields>
          <div class="form-grid">
            <div class="form-field"><label for="task-role">${say('Role','角色')}</label><input id="task-role" name="role" placeholder="${say('Optional','选填')}"></div>
            <div class="form-field"><label for="task-isolation">${say('Context sharing','信息共享方式')}</label><select id="task-isolation" name="isolationProfile"><option value="shared">${say('Shared','共享')}</option><option value="blind_review">${say('Independent review','独立复核')}</option><option value="blind_analysis">${say('Independent analysis','独立分析')}</option></select></div>
          </div>
          <div class="form-field"><label for="task-session">${say('Existing conversation ID','指定会话 ID')}</label><input id="task-session" name="requiredConversationId" placeholder="${say('Optional','选填')}"></div>
          ${workPlanFields()}
        </div>
      </details>
      <p class="scope-summary">${icon('lock')}<span id="file-scope">${say('Read-only project access. Creating a task does not start execution.', '默认只能读取项目文件。保存任务不会启动执行。')}</span></p>
      <div class="dialog-message" role="status"></div>
    </div><footer class="dialog-footer"><button type="button" class="button quiet" data-close="action-dialog">${say('Cancel','取消')}</button><button type="submit" class="button primary">${say('Create task','创建任务')}</button></footer></form>`);
  if (demo) $('#task-model').value='Example Research';
  $('#create-form').addEventListener('invalid',event=>{
    const details=event.target.closest('details');
    if (details) details.open=true;
  },true);
}
function fillExample() {
  const form = $('#create-form');
  if (!form) return;
  const title = form.elements.title, prompt=form.elements.prompt;
  if (title.value.trim() || prompt.value.trim()) {
    $('.dialog-message',form).textContent = say('Your draft was kept. Clear both fields to use the example.', '已保留你写的内容。清空上面两栏后可以填入示例。');
    return;
  }
  title.value = say('Check a research claim','核对一个研究结论');
  prompt.value = say('Check the evidence for the main claim. Cite its sources and describe an observation that would overturn it.', '核对主要结论的证据，标出原始出处，指出什么观察结果会推翻这个结论。');
  $('.dialog-message',form).textContent = '';
  prompt.focus();
}

async function createBoundFollowup() {
  const task = state.detail?.task;
  if (!task) return;
  try {
    const original = await api(endpoint('/api/source', { kind: 'task', id: task.id, field: 'prompt', limit: 64000 }));
    if (original.hasMore) { toast(say("This brief exceeds the task form limit. Read the full source and create a scoped follow-up.","要求过长，请先查看原文，再新建范围明确的任务。")); return; }
    showCreate();
    const form = $('#create-form');
    const values = { title: task.title, prompt: original.text, assignedTo: task.assignedTo, role: task.role || '', priority: task.priority || 'normal', readRoots: (task.readRoots || ['.']).join('\n'), writeRoots: (task.writeRoots || []).join('\n') };
    for (const [name, value] of Object.entries(values)) if (form.elements.namedItem(name)) form.elements.namedItem(name).value = value;
    updateCollaborationForm(form);
    form.elements.writeRoots.dispatchEvent(new Event('input',{bubbles:true}));
    form.elements.namedItem('requiredModel')?.focus();
  } catch (error) { toast(error.message); }
}
function showDecisionAnswer(decisionId) {
  const task = state.detail?.task;
  const decision = task?.workflow?.decisions?.[decisionId];
  if (decision?.status !== 'open') {
    toast(say("This decision is no longer open.","这个问题已有决定。"));
    return;
  }
  const options = Array.isArray(decision.options) ? decision.options : [];
  openDialog(`${dialogHeader(say("Task decision","待决定的问题"), say("Answer this decision","回答问题"), task.title)}
    <form id="decision-answer-form" data-task="${esc(task.id)}" data-decision="${esc(decisionId)}" data-event="${esc(crypto.randomUUID())}">
      <div class="dialog-body">
        <div class="scope-note"><p>${esc(decision.question)}</p>${options.length ? `<ol>${options.map(option => `<li>${esc(option)}</li>`).join('')}</ol>` : ''}</div>
        <div class="form-field space-top-16"><label for="decision-answer">${say("Answer","你的意见")}</label><textarea id="decision-answer" name="content" rows="6" required></textarea></div>
        ${state.snapshot?.control?.paused ? `<p class="hint">${say("Automatic follow-up is paused.","自动跟进已暂停。")}</p>` : ''}
        <div class="dialog-message" role="status"></div>
      </div>
      <footer class="dialog-footer"><button type="button" class="button quiet" data-close="action-dialog">${say("Cancel","取消")}</button><button type="submit" class="button primary">${icon('send')}${say("Record answer","保存回答")}</button></footer>
    </form>`);
}
function showMessage(replyId, resolveHandback = false) {
  const task = state.detail?.task;
  if (!task) return;
  const reply = replyId ? (state.detail.messages || []).find(message => message.id === replyId) : null;
  const recipient = reply?.fromAgent || task.assignedTo;
  const senderDefault = reply?.toAgent || (recipient === (task.fromAgent || 'codex') ? (['codex','claude-code','antigravity'].find(a => a !== recipient) || 'codex') : (task.fromAgent || 'codex'));
  openDialog(`${dialogHeader(resolveHandback ? say('Reply and resume','回复并继续') : reply ? say("Reply to message","回复消息") : say("Task message","任务消息"), resolveHandback ? say("Provide human direction and clear the attention flag","回复团队") : reply ? say("Continue the conversation","继续交流") : say("Add context to the work","补充任务说明"), `${say('Task','任务')} · ${task.title}`)}<form id="message-form" data-task="${esc(task.id)}" data-reply="${esc(reply?.id || '')}" data-resolve-handback="${resolveHandback ? 'true' : ''}"><div class="dialog-body">${resolveHandback && (task.humanAction?.question || task.handback?.summary) ? `<div class="scope-note"><strong>${say('What the team needs','团队想确认的事')}</strong><p>${esc(task.humanAction?.question || task.handback?.summary)}</p></div>` : ''}${reply ? `<div class="scope-note"><strong>Replying to ${esc(person(reply.fromAgent))}</strong><p>${esc(reply.preview || reply.subject || 'Message ' + reply.id)}</p></div>` : ''}<div class="form-grid"><div class="form-field"><label for="message-from">${say("Send on behalf of","以谁的名义发送")}</label><select id="message-from" name="fromAgent">${['codex','claude-code','antigravity'].map(id => `<option value="${id}" ${id === senderDefault ? 'selected' : ''}>${esc(person(id))}</option>`).join('')}</select></div><div class="form-field"><label for="message-to">${say("To","接收人")}</label><select id="message-to" name="toAgent">${['codex','claude-code','antigravity'].map(id => `<option value="${id}" ${id === recipient ? 'selected' : ''}>${esc(person(id))}</option>`).join('')}</select></div></div><div class="form-field space-top-16"><label for="message-subject">${say("Subject","主题")} <span class="optional">${say("optional","选填")}</span></label><input id="message-subject" name="subject" value="${esc(resolveHandback ? `[Human Answer] ${task.title}` : reply?.subject ? `Re: ${reply.subject.replace(/^Re:\s*/i,'')}` : '')}" maxlength="500"></div><div class="form-field"><label for="message-content">${say("Message","消息")}</label><textarea id="message-content" name="content" rows="6" required placeholder="${say("Share a finding, answer the escalated question, or clarify the scope.","分享发现、回答问题，或说明允许做什么。")}"></textarea></div><div class="scope-note">${say('The message will be marked as sent by you in this workspace.','这条消息将标记为由你发起，发送后会保留在项目中。')}${state.snapshot.control?.paused ? say(' Automatic follow-up is paused.',' 已暂停自动跟进。') : ''}</div><div class="dialog-message" role="status"></div></div><footer class="dialog-footer"><button type="button" class="button quiet" data-close="action-dialog">${say("Cancel","取消")}</button><button type="submit" class="button primary">${icon('send')}${resolveHandback ? say('Reply and resume','回复并继续') : reply ? say("Send reply","发送回复") : say("Send message","发消息")}</button></footer></form>`);
}
function assignmentEffort(task) {
  if (task.selectedEffort) return {
    name: say("Use assignment settings","沿用任务设置"),
    hint: chinese ? `当前任务使用${label(task.selectedEffort)}强度。新任务会单独判断。` : `This step uses ${label(task.selectedEffort)}. Luna judges new steps separately.`,
  };
  return { name: say("Auto (Luna Router)","自动判断"), hint: say("Luna selects the reasoning effort for this assignment. A manual choice takes priority.","自动判断需要本机的 Luna Router。你手动选择的强度优先。") };
}
function showDispatch() {
  const task = state.detail?.task;
  if (!task) return;
  const provider = state.capabilities?.providers?.find(item => item.id === task.assignedTo);
  const automatic = assignmentEffort(task);
  const effortOptions = (state.capabilities?.dispatchEfforts || []).map(effort =>
    `<option value="${esc(effort)}">${esc(effort === 'xhigh' ? say("Extra high (xhigh)","很高") : label(effort))}</option>`
  ).join('');
  openDialog(`${dialogHeader(say("Explicit dispatch","确认执行"),say("Start this assignment?","开始执行这项任务吗？"),say("This admits one provider operation with the recorded task, model, scope, and session bindings.","请核对执行成员、模型和可以访问的文件。确认后将启动一次调用。"))}<form id="dispatch-form" data-task="${esc(task.id)}"><div class="dialog-body"><div class="confirmation-summary"><h3>${esc(task.title)}</h3><dl class="detail-meta"><dt>${say("Provider","执行方")}</dt><dd>${esc(person(task.assignedTo))}</dd><dt>${say("Requested model","指定模型")}</dt><dd>${esc(task.requiredModel || say("Not recorded","未记录"))}</dd><dt>${say("Session","会话")}</dt><dd class="mono-id">${esc(task.boundConversationId || task.requiredConversationId || say("New binding","新会话"))}</dd><dt>${say("Read roots","可以读取")}</dt><dd>${esc((task.readRoots || []).join(', ') || say("None recorded","无"))}</dd><dt>${say("Write roots","可以修改")}</dt><dd>${esc((task.writeRoots || []).join(', ') || say("None recorded","无"))}</dd></dl></div><p class="capability">${icon('info')}${state.snapshot.mode==='demo' ? say('Example only','仅供演示') : provider?.executableAvailable ? say('The app is installed. Account access has not been verified.', '执行工具已安装，尚未验证账户权限。') : say('The local provider app was not detected. Check its installation.', '暂时没有找到执行工具，请检查是否已安装。')}</p><div class="form-grid space-top-20"><div class="form-field"><label for="dispatch-effort">${say("Reasoning effort","推理强度")}</label><select id="dispatch-effort" name="effort" aria-describedby="dispatch-effort-hint"><option value="" selected>${esc(automatic.name)}</option>${effortOptions}</select><small id="dispatch-effort-hint">${esc(automatic.hint)}</small></div><div class="form-field"><label for="dispatch-timeout">${say("Timeout (seconds)","最长等待时间（秒）")}</label><input id="dispatch-timeout" name="timeoutSeconds" type="number" min="1" max="600" step="1" value="120" required></div></div><div class="scope-note">${state.snapshot.mode === 'demo' ? `<strong>${say("Simulated demo operation","模拟执行")}</strong><p>${say("No provider will be contacted.","演示中不会调用真实模型。")}</p>` : `<strong>${say("This can start a real provider call.","这会启动一次真实的模型调用。")}</strong><p>${say("Provider permissions and model access must be available. After the call finishes, review the result before accepting the task.","需要有权使用所选模型。调用成功后，还要核对任务结果。")}</p>`}</div><div class="dialog-message" role="status"></div></div><footer class="dialog-footer"><button type="button" class="button quiet" data-close="action-dialog">${say("Cancel","取消")}</button><button type="submit" class="button primary">${icon('play')}${state.snapshot.mode === 'demo' ? say("Simulate dispatch","模拟执行") : say("Dispatch task","确认开始")}</button></footer></form>`);
}
function showControl() {
  if (!state.snapshot) return;
  const paused = state.snapshot.control?.paused;
  openDialog(`${dialogHeader(say("Execution control","执行管理"), paused ? say("Resume new work?","恢复新工作吗？") : say("Pause new work?","暂停新工作吗？"), paused ? say("Pending work can continue under its existing routes and bindings.","待处理的工作将按原有设置继续。") : say("Hold new provider execution and automatic continuation across the bridge.","共用此服务的所有项目都将暂停新任务和自动跟进。"))}<form id="control-form" data-paused="${!paused}"><div class="dialog-body"><div class="scope-note">${paused ? `<p>${say("Resume allows pending work to continue. It preserves each route’s enabled or disabled setting and its session binding.","恢复后，等待中的工作可以继续。现有会话和通知设置将保留。")}</p>` : `<p>${say("Already admitted operations may finish. Pause does not kill processes or change task completion states.","已经开始的工作可以继续完成，原有任务状态保持不变。")}</p>`}<p>${say("Reads, task creation, messages, results, and validation remain available.","你仍能查看资料、新建任务、发消息和检查结果。")}</p>${state.snapshot.mode === 'demo' ? `<p><strong>${say("Demo:","演示项目")}</strong> this changes only this server’s fictional in-memory state.</p>` : ''}</div><div class="form-field"><label for="control-reason">${say("Reason","原因")} <span class="optional">${say("optional","选填")}</span></label><textarea name="reason" id="control-reason" rows="3" class="medium-textarea" placeholder="${say("Leave context for the next person.","写下原因，方便下一位成员接手。")}"></textarea></div><div class="dialog-message" role="status"></div></div><footer class="dialog-footer"><button class="button quiet" type="button" data-close="action-dialog">${say("Cancel","取消")}</button><button class="button ${paused ? 'primary' : 'danger'}" type="submit">${icon(paused ? 'play' : 'pause')}${paused ? say("Resume new work","恢复新工作") : say("Pause new work","暂停新工作")}</button></footer></form>`);
}
async function saveTask(body) {
  const result = await api('/api/tasks', { method: 'POST', body });
  const collaboration = result.collaboration;
  const heading = collaboration ? say("Collaboration prepared","已保存协作请求") : say("Task created","任务已创建");
  const next = state.snapshot.mode === 'demo' ? say('You can inspect this sample task without starting a real model.', '这是一次模拟操作，可以查看任务详情，不会调用真实模型。') : collaboration ? collaborationActions[collaboration.next?.action] : !result.task.requiredModel ? say('A model is required before starting. You can still review and share this task.', '此任务还没有指定模型。你可以先查看任务或补充说明。') : say("Review preflight before starting execution.","请先查看任务详情，确认范围后再开始。");
  openDialog(`${dialogHeader(heading, collaboration ? say("The intake is recorded","协作请求已保存") : say("The assignment is recorded","任务已保存"), next)}<div class="dialog-body"><div class="confirmation-summary"><h3>${esc(result.task.title)}</h3><p class="hint">${esc(result.task.id)} · ${esc(person(result.task.assignedTo))}</p></div><div class="${result.preflight?.ok ? 'inline-success' : 'scope-note'} space-top-20">${result.simulated ? say('Saved to the demo. No files were accessed.', '已保存到示例项目，未访问真实项目文件。') : result.preflight?.ok ? say("Preflight checks passed for the recorded scope.","当前任务范围已通过启动前检查。") : say("Preflight does not report ready. Inspect its findings before dispatch.","启动前检查未通过，请先查看详情。")}</div><details class="record-disclosure"><summary>${say("View preflight record","查看启动前检查详情")}</summary><pre class="preflight-list record-json">${esc(JSON.stringify(result.preflight, null, 2))}</pre></details><p class="hint">${say("Task creation has not started a provider.","只保存了任务，尚未调用模型。")}</p></div><footer class="dialog-footer"><button type="button" class="button quiet" data-close="action-dialog">${say("Close","关闭")}</button><button type="button" class="button primary" data-action="inspect-created" data-id="${esc(result.task.id)}">${say("Inspect task","查看任务")}</button></footer>`);
  await refresh();
  if (state.selection?.id === result.task.id) await selectTask(result.task.id, false);
}
async function submitForm(form) {
  const data = Object.fromEntries(new FormData(form));
  const message = $('.dialog-message', form);
  const submit = $('[type="submit"]', form);
  const original = submit.innerHTML;
  message.innerHTML = '';
  submit.disabled = true;
  submit.textContent = say("Saving…","正在保存…");
  try {
    if (form.id === 'access-form') {
      token = data.token.trim();
      try { sessionStorage.setItem(tokenKey, token); } catch {}
      await api('/api/snapshot');
      $('#action-dialog').close();
      await refresh();
      return;
    }
    if (form.id === 'discover-form') {
      await saveTask(discoveryRequest(data));
      return;
    }
    if (form.id === 'create-form') {
      if (!data.title.trim() || !data.prompt.trim()) throw new Error(say('Add both a title and a short request.','请填写任务名称和具体要求。'));
      const native = Boolean(data.collaborationMode || nativeCollaborationPrefix.test(data.prompt));
      const roots = value => value.split('\n').map(p => p.trim()).filter(Boolean);
      const body = { title: data.title.trim(), prompt: native ? data.prompt : data.prompt.trim(), priority: data.priority, readRoots: roots(data.readRoots), writeRoots: roots(data.writeRoots) };
      if (native) {
        if (data.collaborationMode) body.collaborationMode = data.collaborationMode;
      } else {
        body.assignedTo = data.assignedTo;
        body.isolationProfile = data.isolationProfile || 'shared';
        for (const key of ['role','requiredModel','requiredConversationId']) if (data[key].trim()) body[key] = data[key].trim();
        if (data.workMode) body.workMode = data.workMode;
        if (data.workPlan?.trim()) {
          try { body.workPlan = JSON.parse(data.workPlan); }
          catch { throw new Error(say("Enter a valid JSON work plan.","请输入正确的 JSON 执行计划。")); }
        }
      }
      await saveTask(body);
      return;
    }
    if (form.id === 'collaboration-instruction-form') {
      const taskId = form.dataset.task;
      await api('/api/tasks/' + encodeURIComponent(taskId) + '/collaboration-instructions', { method: 'POST', body: { content: data.content, eventId: crypto.randomUUID() } });
      $('#action-dialog').close();
      toast(say("Instruction recorded for the bound Lead.","已把补充说明交给负责人。"));
      await selectTask(taskId);
      return;
    }
    if (form.id === 'decision-answer-form') {
      const { task, decision, event } = form.dataset;
      await api('/api/messages', { method: 'POST', body: { taskId: task, decisionId: decision, eventId: event, content: data.content.trim() } });
      $('#action-dialog').close();
      toast(say("Decision answer recorded.","已保存你的回答。"));
      await refresh();
      return;
    }
    if (form.id === 'message-form') {
      const body = { taskId: form.dataset.task, fromAgent: data.fromAgent, toAgent: data.toAgent, content: data.content.trim(), ...(form.dataset.resolveHandback === 'true' ? { resolveHandback: true } : {}) };
      if (data.subject.trim()) body.subject = data.subject.trim();
      if (form.dataset.reply) body.replyTo = form.dataset.reply;
      const receipt = await api('/api/messages', { method: 'POST', body });
      openDialog(`${dialogHeader(say("Message recorded","消息已保存"),say("Your context is saved","补充内容已保存"),say("Delivery and processing depend on the recorded receipt and route.","可通过消息记录查看后续处理情况。"))}<div class="dialog-body"><div class="inline-success">${form.dataset.resolveHandback === 'true' ? say('Reply saved. Resuming work with ', '已记录意见，并通知 ') : form.dataset.reply ? say('Reply saved to ', '已回复 ') : say('Message saved to ', '已发送给 ')}${esc(form.dataset.task)}.</div><p class="hint">${esc(person(body.fromAgent))} → ${esc(person(body.toAgent))}</p><details class="record-disclosure"><summary>${say("View message receipt","查看发送记录")}</summary><pre class="preflight-list record-json">${esc(JSON.stringify(receipt, null, 2))}</pre></details></div><footer class="dialog-footer"><button type="button" class="button primary" data-close="action-dialog">${say("Done","完成")}</button></footer>`);
      await refresh();
      return;
    }
    if (form.id === 'dispatch-form') {
      const body = { timeoutSeconds: Number(data.timeoutSeconds), ...(data.effort && { effort: data.effort }) };
      const operation = await api('/api/tasks/' + encodeURIComponent(form.dataset.task) + '/dispatch', { method: 'POST', body });
      $('#action-dialog').close();
      if (state.detail?.task.id === form.dataset.task) { state.detail.operation = operation; renderTaskInspector(); }
      else await selectTask(form.dataset.task);
      toast(say("Dispatch operation accepted. Follow its recorded status in the inspector.","已提交执行请求。你可以在任务详情查看进展。"));
      pollOperation(operation.id, form.dataset.task);
      await refresh();
      return;
    }
    if (form.id === 'control-form') {
      const control = await api('/api/control', { method: 'POST', body: { paused: form.dataset.paused === 'true', ...(data.reason.trim() ? { reason: data.reason.trim() } : {}) } });
      $('#action-dialog').close();
      toast(control.paused ? say("New execution is paused. Already admitted operations may finish.","新工作已暂停，已开始的任务可继续完成。") : say("Execution resumed with existing route settings.","已恢复工作，继续使用原来的设置。"));
      await refresh();
    }
  } catch (error) {
    message.innerHTML = `<div class="inline-error">${esc(error.message)}${error.status === 403 ? ' Check the token, local origin, and project permissions.' : ''}${error.details ? `<br>${esc(typeof error.details === 'string' ? error.details : JSON.stringify(error.details))}` : ''}</div>`;
  } finally {
    if (submit.isConnected) { submit.disabled = false; submit.innerHTML = original; }
  }
}
function clearFilters() {
  state.query = ''; state.agent = ''; state.phase = ''; state.kind = ''; state.recordState = '';
  $('#search').value = ''; $('#agent-filter').value = ''; $('#phase-filter').value = '';
  loadView();
}
function applyTheme(mode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'dark' || mode === 'light') root.dataset.theme = mode;
  else delete root.dataset.theme;
  const isDark = root.dataset.theme === 'dark' || (!root.dataset.theme && typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches);
  const button = $('#theme-toggle');
  if (button) {
    const labelText = isDark ? say("Switch to light mode","切换浅色模式") : say("Switch to dark mode","切换深色模式");
    button.innerHTML = `${icon(isDark ? 'sun' : 'moon')}<span>${isDark ? say('Light mode','浅色模式') : say('Dark mode','深色模式')}</span>`;
    button.setAttribute('aria-label', labelText);
    button.setAttribute('title', labelText);
    button.setAttribute('aria-pressed', String(isDark));
  }
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#0F151F' : '#F3F6FA');
}
function highlightGraphFocus(element) {
  const svg = element?.closest?.('.collaboration-graph');
  const readout = svg?.parentElement?.querySelector('.map-readout') || $('#map-readout');
  if (!svg) return;
  const node = element.closest?.('.graph-node');
  const edge = element.closest?.('.graph-edge');
  const focusKey = node ? `n:${node.dataset.id}` : edge ? `e:${edge.dataset.from}:${edge.dataset.to}` : '';
  if (svg.dataset.focusKey === focusKey) return;
  svg.dataset.focusKey = focusKey;
  for (const el of svg.querySelectorAll('.is-highlighted')) el.classList.remove('is-highlighted');
  if (!node && !edge) {
    svg.classList.remove('has-focus');
    if (readout) readout.textContent = readout.dataset.defaultReadout || say("Select any participant or directed flow arrow to inspect recorded work and messages.","点成员查看任务，点箭头查看往来消息。");
    return;
  }
  svg.classList.add('has-focus');
  if (node) {
    const id = node.dataset.id;
    node.classList.add('is-highlighted');
    for (const e of svg.querySelectorAll('.graph-edge')) {
      if (e.dataset.from === id || e.dataset.to === id) {
        e.classList.add('is-highlighted');
        const peer = e.dataset.from === id ? e.dataset.to : e.dataset.from;
        for (const n of svg.querySelectorAll('.graph-node')) if (n.dataset.id === peer) n.classList.add('is-highlighted');
      }
    }
    if (readout) readout.textContent = node.dataset.readout || '';
  } else if (edge) {
    edge.classList.add('is-highlighted');
    for (const n of svg.querySelectorAll('.graph-node')) {
      if (n.dataset.id === edge.dataset.from || n.dataset.id === edge.dataset.to) n.classList.add('is-highlighted');
    }
    if (readout) readout.textContent = edge.dataset.readout || '';
  }
}
function highlightLineageFocus(element) {
  const svg = element?.closest?.('.lineage-svg');
  const panel = svg?.closest?.('.lineage-panel');
  const readout = panel?.querySelector('.lineage-readout');
  if (!svg) return;
  const node = element.closest?.('.lineage-node');
  const focusId = node ? String(node.dataset.id) : '';
  if (svg.dataset.focusId === focusId) return;
  svg.dataset.focusId = focusId;
  const hoverClasses = ['is-hover-chain', 'is-hover-focus', 'is-hover-upstream', 'is-hover-downstream'];
  for (const el of svg.querySelectorAll('.is-hover-chain, .is-hover-focus, .is-hover-upstream, .is-hover-downstream')) {
    for (const cls of hoverClasses) el.classList.remove(cls);
  }
  if (!node) {
    svg.classList.remove('has-hover');
    for (const e of svg.querySelectorAll('.lineage-edge')) {
      const defMarker = e.dataset.defaultMarker || (e.classList.contains('active') ? 'url(#lineage-arrow-active)' : 'url(#lineage-arrow)');
      e.setAttribute('marker-end', defMarker);
    }
    if (readout) readout.textContent = readout.dataset.defaultReadout || say("Select or hover any evidence record to trace its upstream dependencies and derived claims.","选择记录，查看它的依据和后续引用。");
    return;
  }
  const { upstream, downstream } = evidenceChainSets(state.items, focusId);
  const upSet = new Set([focusId, ...upstream]);
  const downSet = new Set([focusId, ...downstream]);
  svg.classList.add('has-hover');
  for (const n of svg.querySelectorAll('.lineage-node')) {
    const nid = String(n.dataset.id);
    if (nid === focusId) {
      n.classList.add('is-hover-chain', 'is-hover-focus');
    } else if (upstream.has(nid)) {
      n.classList.add('is-hover-chain', 'is-hover-upstream');
    } else if (downstream.has(nid)) {
      n.classList.add('is-hover-chain', 'is-hover-downstream');
    }
  }
  for (const e of svg.querySelectorAll('.lineage-edge')) {
    const fromId = String(e.dataset.from), toId = String(e.dataset.to);
    const isUp = upSet.has(fromId) && upSet.has(toId);
    const isDown = downSet.has(fromId) && downSet.has(toId);
    if (isUp || isDown) {
      e.classList.add('is-hover-chain');
      e.classList.add(isDown && (!isUp || fromId === focusId) ? 'is-hover-downstream' : 'is-hover-upstream');
      e.setAttribute('marker-end', 'url(#lineage-arrow-active)');
    } else {
      e.setAttribute('marker-end', 'url(#lineage-arrow)');
    }
  }
  if (readout) readout.textContent = node.dataset.readout || '';
}
function highlightDagFocus(element) {
  const svg = element?.closest?.('.dag-svg');
  const panel = svg?.closest?.('.work-run-dag');
  const readout = panel?.querySelector('.dag-readout');
  if (!svg) return;
  let node = element.closest?.('.dag-node');
  if (!node && svg.dataset.pinnedId) {
    for (const candidate of svg.querySelectorAll('.dag-node')) {
      if (String(candidate.dataset.stepId || '') === svg.dataset.pinnedId) { node = candidate; break; }
    }
  }
  const focusId = node ? String(node.dataset.stepId || '') : '';
  if (svg.dataset.focusId === focusId) return;
  svg.dataset.focusId = focusId;
  for (const el of svg.querySelectorAll('.is-highlighted, .is-focused')) el.classList.remove('is-highlighted', 'is-focused');
  if (!node) {
    svg.classList.remove('has-focus');
    if (readout) readout.textContent = readout.dataset.defaultReadout || '';
    return;
  }
  svg.classList.add('has-focus');
  node.classList.add('is-highlighted', 'is-focused');
  for (const e of svg.querySelectorAll('.dag-edge')) {
    if (e.dataset.from === focusId || e.dataset.to === focusId) {
      e.classList.add('is-highlighted');
      const peerId = e.dataset.from === focusId ? e.dataset.to : e.dataset.from;
      for (const n of svg.querySelectorAll('.dag-node')) {
        if (n.dataset.stepId === peerId) n.classList.add('is-highlighted');
      }
    }
  }
  if (readout) readout.textContent = node.dataset.readout || '';
}
function toggleDagPin(node) {
  const svg = node?.closest?.('.dag-svg');
  if (!svg || !node) return;
  const stepId = String(node.dataset.stepId || '');
  const nextPin = svg.dataset.pinnedId === stepId ? '' : stepId;
  svg.dataset.pinnedId = nextPin;
  for (const n of svg.querySelectorAll('.dag-node')) {
    const pinned = Boolean(nextPin) && String(n.dataset.stepId || '') === nextPin;
    n.classList.toggle?.('is-pinned', pinned);
    if (!n.classList.toggle) { if (pinned) n.classList.add('is-pinned'); else n.classList.remove('is-pinned'); }
    n.setAttribute?.('aria-pressed', String(pinned));
  }
  delete svg.dataset.focusId;
  highlightDagFocus(nextPin ? node : svg);
}
function highlightMatrixFocus(element) {
  const table = element?.closest?.('.exchange-matrix');
  const panel = table?.closest?.('.map-panel');
  const readout = panel?.querySelector('.map-readout');
  if (!table) return;
  const cell = element.closest?.('td[data-row][data-col]');
  const focusKey = cell ? `${cell.dataset.row}::${cell.dataset.col}` : '';
  if (table.dataset.focusKey === focusKey) return;
  table.dataset.focusKey = focusKey;
  for (const el of table.querySelectorAll('.is-matrix-row')) el.classList.remove('is-matrix-row');
  for (const el of table.querySelectorAll('.is-matrix-col')) el.classList.remove('is-matrix-col');
  if (!cell) {
    if (readout) readout.textContent = readout.dataset.defaultReadout || '';
    return;
  }
  const rowId = cell.dataset.row, colId = cell.dataset.col;
  for (const tr of table.querySelectorAll('tbody tr[data-row]')) {
    if (tr.dataset.row === rowId) tr.classList.add('is-matrix-row');
  }
  for (const el of table.querySelectorAll('[data-col]')) {
    if (el.dataset.col === colId) el.classList.add('is-matrix-col');
  }
  const btn = cell.querySelector?.('.matrix-cell');
  if (readout) readout.textContent = btn?.dataset?.readout || cell.dataset.readout || readout.dataset.defaultReadout || '';
}
document.addEventListener('click',async event=>{
  const close = event.target.closest('[data-close]');
  if (close) { $('#' + close.dataset.close).close(); return; }
  const target = event.target.closest('[data-action]');
  if (!target) {
    const dagNode = event.target.closest('.dag-node');
    if (dagNode) { toggleDagPin(dagNode); return; }
    const row = event.target.closest('[data-task-row]');
    if (row) selectTask(row.dataset.taskRow);
    return;
  }
  const action = target.dataset.action, id = target.dataset.id;
  if (action === 'preferences') { $('#preferences').showModal(); return; }
  if (action === 'try-probe') { showProbe(); return; }
  if (action === 'discover') { showDiscovery(target.dataset.focus, target.dataset.probe); return; }
  if (action === 'guide') { if ($('#preferences').open) $('#preferences').close(); helpPanel(); return; }
  if (action === 'review-attention') { reviewAttention(Number(target.dataset.index)); return; }
  if (action === 'example') { fillExample(); return; }
  if (action === 'see-phase') {
    state.query = ''; state.agent = ''; state.phase=target.dataset.phase;
    $('#phase-filter').value = state.phase; $('#search').value=''; $('#agent-filter').value='';
    location.hash = 'tasks'; return;
  }
  if (action === 'task' && $('#action-dialog').open) $('#action-dialog').close();
  if (action === 'participant-tasks') closeInspector();
  if (action === 'refresh') refresh();
  if (action === 'reload-view') loadView();
  if (action === 'access') showAccess();
  if (action === 'create') showCreate();
  if (action === 'clear') clearFilters();
  if (action === 'project') projectInspector();
  if (action === 'task') selectTask(id);
  if (action === 'evidence') selectEvidence(id);
  if (action === 'participant') {
    ++state.detailVersion; clearTimeout(state.pollTimer);
    state.selection = { type: 'participant', id }; state.detail = null;
    renderParticipantInspector(id); showInspector(); renderView();
  }
  if (action === 'exchange') selectExchange(target.dataset.from, target.dataset.to);
  if (action === 'exchange-more') selectExchange(target.dataset.from, target.dataset.to, false, true);
  if (action === 'participant-tasks') {
    state.agent = id; $('#agent-filter').value = id; location.hash = 'tasks';
    if (state.view === 'tasks') loadView();
  }
  if (action === 'phase-filter') {
    const nextPhase = target.dataset.phase || '';
    state.phase = state.phase === nextPhase ? '' : nextPhase;
    $('#phase-filter').value = state.phase;
    loadView();
  }
  if (action === 'source') openSource(target.dataset.kind, id, target.dataset.title, target.dataset.field);
  if (action === 'event') {
    if (target.dataset.kind === 'validation' && target.dataset.task) {
      await selectTask(target.dataset.task);
      state.detailTab = 'validations';
      if (state.detail) renderTaskInspector();
    } else openSource(target.dataset.kind, id, 'Original ' + target.dataset.kind);
  }
  if (action === 'layout') { state.taskLayout = target.dataset.layout; renderTasks(); }
  if (action === 'map-layout') { state.mapLayout = target.dataset.layout; renderView(); }
  if (action === 'evidence-layout') { state.evidenceLayout = target.dataset.layout; renderEvidence(); }
  if (action === 'kind') { state.kind = target.dataset.kind; loadView(); }
  if (action === 'load-more') loadView(true);
  if (action === 'detail-tab') {
    state.detailTab = target.dataset.tab;
    renderTaskInspector();
    $('#tab-' + state.detailTab)?.focus();
    if (state.detailTab === 'board' && !state.detail.board) loadCollaborationBoard();
  }
  if (action === 'board-refresh') loadCollaborationBoard();
  if (action === 'collaboration-instruction') showCollaborationInstruction();
  if (action === 'detail-more') loadDetailMore(target.dataset.tab);
  if (action === 'bind-followup') createBoundFollowup();
  if (action === 'compose-message') showMessage();
  if (action === 'reply') showMessage(id);
  if (action === 'dispatch') showDispatch();
  if (action === 'answer-decision') {
    const detail = target.dataset.task ? await selectTask(target.dataset.task, false) : state.detail;
    if (detail && detail === state.detail) showDecisionAnswer(id);
  }
  if (action === 'answer-attention') {
    const detail = await selectTask(id, false);
    if (detail && detail === state.detail) showMessage(null, true);
  }
  if (action === 'router-mode') {
    const mode = target.dataset.mode;
    if (!mode || target.disabled) return;
    const buttons = [...document.querySelectorAll('.router-option')];
    buttons.forEach(b => { b.disabled = true; });
    try {
      await api('/api/router-mode', { method: 'POST', body: { mode } });
      toast(chinese ? `消息转发已设为${label(mode)}` : `Message routing set to ${label(mode).toLowerCase()}.`);
      await refresh();
    } catch (error) {
      toast(error.message);
      if (state.snapshot) renderProject();
    }
  }
  if (action === 'retry-delivery') {
    target.disabled = true;
    try {
      await api('/api/tasks/' + encodeURIComponent(id) + '/retry-delivery', { method: 'POST', body: {} });
      $('#action-dialog').close();
      toast(say('Retry queued.','已安排重新发送。'));
      await refresh();
    } catch (error) { toast(error.message); target.disabled = false; }
  }
  if (action === 'approve-decision') {
    target.disabled = true;
    try {
      await api('/api/decisions/' + encodeURIComponent(id) + '/approve', { method: 'POST', body: {} });
      $('#action-dialog').close();
      toast(say("Shadow dispatch proposal approved with human priority.","已同意建议，任务已优先安排。"));
      await refresh();
    } catch (error) { toast(error.message); target.disabled = false; }
  }
  if (action === 'inspect-created') { $('#action-dialog').close(); selectTask(id); }
  if (action === 'close-inspector') { closeInspector(); }
});
document.addEventListener('pointerover', event => {
  const interactive = event.target?.closest?.('.graph-node, .graph-edge');
  if (interactive) highlightGraphFocus(interactive);
  const lineageNode = event.target?.closest?.('.lineage-node');
  if (lineageNode) highlightLineageFocus(lineageNode);
  const dagNode = event.target?.closest?.('.dag-node');
  if (dagNode) highlightDagFocus(dagNode);
  const matrixCell = event.target?.closest?.('.exchange-matrix td[data-row][data-col]');
  if (matrixCell) highlightMatrixFocus(matrixCell);
});
document.addEventListener('pointerout', event => {
  const svg = event.target?.closest?.('.collaboration-graph');
  if (svg && (!event.relatedTarget || !event.relatedTarget.closest?.('.graph-node, .graph-edge'))) {
    highlightGraphFocus(svg);
  }
  const lineageSvg = event.target?.closest?.('.lineage-svg');
  if (lineageSvg && (!event.relatedTarget || !event.relatedTarget.closest?.('.lineage-node'))) {
    highlightLineageFocus(lineageSvg);
  }
  const dagSvg = event.target?.closest?.('.dag-svg');
  if (dagSvg && (!event.relatedTarget || !event.relatedTarget.closest?.('.dag-node'))) {
    highlightDagFocus(dagSvg);
  }
  const matrixTable = event.target?.closest?.('.exchange-matrix');
  if (matrixTable && (!event.relatedTarget || !event.relatedTarget.closest?.('.exchange-matrix td[data-row][data-col]'))) {
    highlightMatrixFocus(matrixTable);
  }
});
document.addEventListener('focusin', event => {
  const interactive = event.target.closest?.('.graph-node, .graph-edge');
  if (interactive) highlightGraphFocus(interactive);
  const lineageNode = event.target.closest?.('.lineage-node');
  if (lineageNode) highlightLineageFocus(lineageNode);
  const dagNode = event.target.closest?.('.dag-node');
  if (dagNode) highlightDagFocus(dagNode);
  const matrixCell = event.target.closest?.('.exchange-matrix td[data-row][data-col]');
  if (matrixCell) highlightMatrixFocus(matrixCell);
});
document.addEventListener('focusout', event => {
  const svg = event.target.closest?.('.collaboration-graph');
  if (svg && (!event.relatedTarget || !svg.contains(event.relatedTarget))) highlightGraphFocus(svg);
  const lineageSvg = event.target.closest?.('.lineage-svg');
  if (lineageSvg && (!event.relatedTarget || !lineageSvg.contains(event.relatedTarget))) highlightLineageFocus(lineageSvg);
  const dagSvg = event.target.closest?.('.dag-svg');
  if (dagSvg && (!event.relatedTarget || !dagSvg.contains(event.relatedTarget))) highlightDagFocus(dagSvg);
  const matrixTable = event.target.closest?.('.exchange-matrix');
  if (matrixTable && (!event.relatedTarget || !event.relatedTarget.closest?.('.exchange-matrix td[data-row][data-col]'))) highlightMatrixFocus(matrixTable);
});
document.addEventListener('submit', event => {
  if (event.target.id === 'filter-form') { event.preventDefault(); loadView(); }
  else if (['access-form','create-form','discover-form','message-form','dispatch-form','control-form','collaboration-instruction-form','decision-answer-form'].includes(event.target.id)) {
    event.preventDefault(); submitForm(event.target);
  }
});
document.addEventListener('input', event => {
  const form = event.target.form;
  if (form?.id === 'create-form' && ['readRoots','writeRoots'].includes(event.target.name)) {
    $('#file-scope').textContent = form.elements.writeRoots.value.trim()
      ? say('This task requests write access. Check the paths before saving.', '这项任务申请修改文件，请检查上面的路径。')
      : say('Read only. Review the selected paths before saving.', '只读。请确认允许读取的文件范围。');
  }
  if (form?.id === 'create-form' && ['prompt','collaborationMode'].includes(event.target.name)) updateCollaborationForm(form);
});
let searchTimer;
$('#search').addEventListener('input', event => { state.query = event.target.value; clearTimeout(searchTimer); searchTimer = setTimeout(() => loadView(), 220); });
$('#agent-filter').addEventListener('change', event => { state.agent = event.target.value; loadView(); });
$('#phase-filter').addEventListener('change', event => { state.phase = event.target.value; loadView(); });
document.addEventListener('change', event => {
  if (event.target.id === 'evidence-state') { state.recordState = event.target.value; loadView(); }
  if (event.target.id === 'task-work-mode') {
    $('#task-work-plan').required = ['parallel','investigate','milestone'].includes(event.target.value);
  }
});
$('#clear-filters').addEventListener('click', clearFilters);
$('#refresh-button').addEventListener('click', refresh);
$('#create-button').addEventListener('click', showCreate);
$('#control-button').addEventListener('click', showControl);
$('#access-button').addEventListener('click', showAccess);
$('#theme-toggle').addEventListener('click', () => {
  const isDark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  const next = isDark ? 'light' : 'dark';
  try { localStorage.setItem(themeKey, next); } catch {}
  applyTheme(next);
});
$('#source-more').addEventListener('click', () => loadSource());
$('#source-copy').addEventListener('click', copyLoadedSource);
$('#source-download').addEventListener('click', downloadLoadedSource);
document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName) && !$('dialog[open]')) {
    event.preventDefault();
    if (state.view==='overview') {
      location.hash='tasks';
      window.addEventListener('hashchange',()=>$('#search').focus(),{once:true});
    } else $('#search').focus();
  }
  const svgBtn = event.target.closest?.('.graph-node, .graph-edge, .lineage-node, .phase-segment');
  if (svgBtn && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    svgBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }
  const dagNode = event.target.closest?.('.dag-node');
  if (dagNode && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    toggleDagPin(dagNode);
  }
  if (event.target.getAttribute?.('role') === 'tab' && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
    event.preventDefault();
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    let index = tabs.indexOf(event.target);
    index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[index].click();
  }
  if (event.target.getAttribute?.('role') === 'radio' && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
    const group = event.target.closest?.('[role="radiogroup"]');
    if (group) {
      const radios = [...group.querySelectorAll('[role="radio"]:not(:disabled)')];
      if (radios.length > 1) {
        event.preventDefault();
        const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
        const next = radios[(radios.indexOf(event.target) + delta + radios.length) % radios.length];
        next.focus();
        next.click();
      }
    }
  }
});
window.addEventListener('hashchange', () => {
  const view = location.hash.slice(1);
  if (views[view] && view !== state.view) {
    clearTimeout(searchTimer);
    closeInspector();
    if (view !== 'tasks' || state.view!=='overview' && state.view!=='map') {
      state.agent=''; state.phase='';
    }
    state.query=''; $('#search').value=''; $('#agent-filter').value=state.agent; $('#phase-filter').value=state.phase;
    state.view = view; state.kind = ''; state.recordState = ''; loadView();
    window.scrollTo(0,0);
  }
});
$('#source-dialog').addEventListener('close', () => { ++state.sourceVersion; state.source = null; $('#source-text').textContent = ''; });
$('#inspector').addEventListener('click',event=>{
  if(event.target === event.currentTarget && event.clientX < event.currentTarget.getBoundingClientRect().left) closeInspector();
});
function renderChrome() {
  document.documentElement.lang = say('en','zh-CN');
  for (const el of document.querySelectorAll('[data-zh]')) {
    el.dataset.en ??= el.textContent;
    el.textContent = say(el.dataset.en, el.dataset.zh);
  }
  for (const el of document.querySelectorAll('[data-label-zh]')) {
    el.dataset.labelEn ??= el.getAttribute('aria-label');
    el.setAttribute('aria-label',say(el.dataset.labelEn,el.dataset.labelZh));
    el.title = el.getAttribute('aria-label');
  }
  $('#settings-language').textContent = say('简体中文','English');
  const toggle = $('#language-toggle');
  toggle.title = say('切换至简体中文','Switch to English');
  toggle.setAttribute('aria-label', toggle.title);
  toggle.querySelector('[lang="zh-CN"]').classList.toggle('chosen', chinese);
  toggle.querySelector('[lang="en"]').classList.toggle('chosen', !chinese);
  $('#settings-link').innerHTML = icon('settings') + `<span>${say('Settings','工作台设置')}</span>`;
  $('#help-link').innerHTML = icon('help') + `<span>${say('Getting started','使用指南')}</span>`;
  $('#page-help').innerHTML = icon('help') + say('How it works','怎么使用');
  $('#quick-help').innerHTML = icon('help');
  $('#quick-settings').innerHTML = icon('settings');
  $('[data-close="preferences"]').innerHTML=icon('close');
  $('#refresh-button').innerHTML = icon('refresh');
  $('#search-icon').innerHTML = icon('search');
  $('[data-close="source-dialog"]').innerHTML = icon('close');
  $('#create-button').innerHTML = icon('plus') + `<span>${say('New task','新建任务')}</span>`;
  $('#access-button').innerHTML = icon('key') + `<span>${say('Access settings','连接设置')}</span>`;
}

async function switchLanguage() {
  chinese = !chinese;
  try { localStorage.setItem('workbench-language',say('en','zh')); } catch {}
  const url = new URL(location.href);
  url.searchParams.set('lang',say('en','zh'));
  history.replaceState(null, '', url.pathname + url.search + url.hash);
  views = makeViews();
  workflows = makeWorkflows();
  collaborationActions = makeCollaborationActions();
  renderChrome();
  applyTheme(document.documentElement.dataset.theme);
  renderNavigation();
  await refresh();
}
$('#language-toggle').addEventListener('click',switchLanguage);
$('#settings-language').addEventListener('click',switchLanguage);
renderChrome();
let savedTheme = '';
try { savedTheme = localStorage.getItem(themeKey) || ''; } catch {}
applyTheme(savedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
renderNavigation();
renderDefaultInspector();
refresh();
setInterval(updateFreshness, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) updateFreshness(); });
