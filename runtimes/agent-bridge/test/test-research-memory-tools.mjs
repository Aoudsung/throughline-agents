import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { registerResearchMemoryTools } from '../src/core/research-memory-tools.mjs';
import { registerBridgeTools, WORKER_BRIDGE_TOOLS } from '../src/core/bridge-tools.mjs';
import { BridgeDatabase } from '../src/core/bridge-db.mjs';
import { validateToolArguments } from '../src/core/mcp-server.mjs';

const bundledHelper = fileURLToPath(new URL('../../../skills/codex-research-orchestrator/scripts/research_memory.py', import.meta.url));
const siblingProjectDir = fileURLToPath(new URL('../../../project', import.meta.url));
const siblingHelpers = fs.existsSync(siblingProjectDir) && fs.statSync(siblingProjectDir).isDirectory()
  ? fs.readdirSync(siblingProjectDir).map(name => path.join(siblingProjectDir, name, 'packages/codex-research-orchestrator/skills/codex-research-orchestrator/scripts/research_memory.py'))
  : [];
const helper = [bundledHelper, ...siblingHelpers].find(candidate => fs.existsSync(candidate)) || bundledHelper;
const python = process.env.RESEARCH_MEMORY_PYTHON || 'python3';

function fixture(t) {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'research-memory-tools-'));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  fs.writeFileSync(path.join(project, 'controls.md'), 'Synthetic research: no model or experiment execution.\n');
  execFileSync(python, [helper, '--project', project, 'api', 'init'], { input: JSON.stringify({ controls: ['controls.md'] }) });
  const tools = new Map();
  const server = { registerTool(definition, handler) { tools.set(definition.name, { definition, handler }); } };
  assert.equal(registerResearchMemoryTools(server, { projectRoot: project, python, caller: 'test-agent' }), true);
  return { project, tools, call: (name, args) => tools.get(`research_${name}`).handler(args) };
}

test('tools require an explicitly bound project and advertise only the five research operations', t => {
  const tools = new Map();
  assert.equal(registerResearchMemoryTools({ registerTool: x => tools.set(x.name, x) }, { projectRoot: '' }), false);
  assert.equal(tools.size, 0);
  const f = fixture(t);
  assert.deepEqual([...f.tools.keys()], ['research_record', 'research_search', 'research_read', 'research_context', 'research_export']);
  const schema = f.tools.get('research_read').definition.inputSchema;
  assert.equal(validateToolArguments('research_read', schema, { id: 1, projectRoot: '/elsewhere' }).valid, false);
  assert.throws(() => registerResearchMemoryTools({}, { projectRoot: path.join(f.project, 'missing') }), /ENOENT/);
});

test('all five handlers use real SQLite without source documents or provider execution', async t => {
  const f = fixture(t);
  const body = '偏差 Γ 条件推导 $(touch SHOULD_NOT_EXIST)\n' + '完整论证。'.repeat(1500);
  const input = { kind: 'evidence', title: '同信息偏差', summary: '严格条件下的结果', scope: 'Synthetic Gaussian example only', body,
    topic: 'question-1', round: 'round-1', external_key: 'synthetic-message:1', aliases: ['bias'] };
  const saved = await f.call('record', input);
  assert.ok(saved.id > 0);
  assert.equal((await f.call('record', input)).id, saved.id);
  const hits = await f.call('search', { query: '偏差', topic: 'question-1' });
  assert.equal(hits.results[0].id, saved.id);
  const alias = await f.call('search', { query: 'bias' });
  assert.equal(alias.results[0].id, saved.id);
  const first = await f.call('read', { id: saved.id });
  assert.equal(first.author, 'test-agent');
  assert.equal([...first.body].length, 6000);
  const next = await f.call('read', { id: saved.id, offset: first.next_offset, limit: 20000 });
  assert.equal(first.body + next.body, body);
  const context = await f.call('context', { query: '偏差', required: [saved.id], max_chars: 20000 });
  assert.ok(context.text.includes(body));
  const output = await f.call('export', { format: 'jsonl', output: 'records.jsonl' });
  assert.equal(output.path, 'records.jsonl');
  assert.ok(fs.readFileSync(path.join(f.project, output.path), 'utf8').includes('同信息偏差'));
  assert.equal(fs.existsSync(path.join(f.project, 'SHOULD_NOT_EXIST')), false);
  assert.deepEqual(fs.readdirSync(f.project).sort(), ['.research-memory', 'controls.md', 'records.jsonl']);
});

test('handler errors preserve invalid ranges, core failures and unsafe export paths', async t => {
  const f = fixture(t);
  assert.throws(() => f.call('read', { id: 1, limit: 20001 }), /limit must/);
  assert.throws(() => f.call('read', { id: 1, offset: 0.5 }), /offset must/);
  assert.throws(() => f.call('export', { format: 'jsonl' }), /output path/);
  await assert.rejects(f.call('read', { id: 999 }), /Unknown record ID/);
  await assert.rejects(f.call('export', { format: 'jsonl', output: '../escaped.jsonl' }), /Path escapes/);
  const output = await f.call('export', { format: 'markdown', output: 'view.md' });
  assert.equal(output.path, 'view.md');
  await assert.rejects(f.call('export', { format: 'markdown', output: 'view.md' }), /exist/i);
});

test('independent context excludes prior evaluations and fails instead of truncating required material', async t => {
  const f = fixture(t);
  const evidence = await f.call('record', { kind: 'evidence', title: '原始材料', summary: '可公开事实', scope: 'Synthetic', body: 'alpha 原始证据' });
  await f.call('record', { kind: 'evaluation', title: '隐藏评价', summary: '不应传给独立审阅者', scope: 'Synthetic', body: 'SECRET_PRIOR_REVIEW alpha' });
  const proposal = await f.call('record', { kind: 'proposal', title: '待审方案', summary: '完整待审文本', scope: 'Synthetic', body: 'alpha 完整待审方案' });
  const context = await f.call('context', { profile: 'review', query: 'alpha', allow: [evidence.id, proposal.id], target: proposal.id, required: [evidence.id], max_chars: 2000 });
  assert.ok(context.text.includes('完整待审方案'));
  assert.equal(context.text.includes('SECRET_PRIOR_REVIEW'), false);
  await assert.rejects(f.call('context', { profile: 'review', allow: [evidence.id, proposal.id], target: proposal.id, required: [evidence.id], max_chars: 10 }), /exceed/);
});

test('recipient_profile supports pro_macro clutter filtering and gemini_panoramic large budgets', async t => {
  const f = fixture(t);
  const macro = await f.call('record', { kind: 'question', title: 'Core Tension', summary: 'Macro tension', scope: 'Conceptual', body: 'tension between plasticity and credit stability' });
  const code = await f.call('record', { kind: 'evidence', title: 'Impl Snippet', summary: 'Code', scope: 'Local', body: 'tension ```js\nconst x = 1;\n```' });
  const paper = await f.call('record', { kind: 'source', title: 'Primary Paper', summary: 'Full text', scope: 'Global', body: 'Complete primary control theory paper.' });

  const proCtx = await f.call('context', { query: 'tension', recipient_profile: 'pro_macro' });
  assert.equal(proCtx.manifest.max_chars, 6000);
  assert.deepEqual(proCtx.manifest.selected_ids, [macro.id]);
  assert.ok(proCtx.manifest.filtered_clutter_ids.includes(code.id));
  assert.equal(proCtx.text.includes('```js'), false);

  const gemCtx = await f.call('context', { query: 'tension', recipient_profile: 'gemini_panoramic', max_chars: 250000 });
  assert.equal(gemCtx.manifest.max_chars, 250000);
  assert.ok(gemCtx.manifest.selected_ids.includes(paper.id));

  const proposal = await f.call('record', {
    kind: 'proposal',
    title: 'Candidate Mechanism',
    summary: 'Coupled update rule',
    scope: 'Global',
    body: 'Proposed coupled operator tension solution.',
    depends_on: [paper.id],
  });
  const roleCtx = await f.call('context', {
    query: 'tension',
    profile: 'review',
    allow: [paper.id, proposal.id],
    target: proposal.id,
    required: [paper.id],
    recipient_profile: 'focused_curated',
    role: 'reviewer',
    stance: 'deductive_auditor',
  });
  assert.equal(roleCtx.manifest.role, 'reviewer');
  assert.equal(roleCtx.manifest.stance, 'deductive_auditor');
  assert.ok(roleCtx.text.includes('=== Role & Stance Contract ==='));
  assert.ok(roleCtx.text.includes('=== JIT Recency Check ==='));
  assert.ok(roleCtx.text.includes('retain the question'));
});

test('BRIDGE_TOOL_PROFILE prunes worker and exec_only schemas while keeping compressed lead schema compact', t => {
  const f = fixture(t);
  const bridgeDbPath = path.join(f.project, 'bridge.sqlite');
  const bdb = new BridgeDatabase(bridgeDbPath);
  const prevProj = process.env.RESEARCH_MEMORY_PROJECT;
  process.env.RESEARCH_MEMORY_PROJECT = f.project;
  t.after(() => {
    bdb.db.close();
    if (prevProj === undefined) delete process.env.RESEARCH_MEMORY_PROJECT;
    else process.env.RESEARCH_MEMORY_PROJECT = prevProj;
  });

  const collect = (profile) => {
    const defs = [];
    const server = {
      registerTool(def) { defs.push({ name: def.name, description: def.description, inputSchema: def.inputSchema }); },
      registerResource() {},
    };
    const meta = registerBridgeTools(server, bdb, { toolProfile: profile });
    return { defs, meta, schemaChars: JSON.stringify(defs).length };
  };

  const lead = collect('lead');
  assert.equal(lead.defs.length, 38);
  assert.ok(lead.schemaChars <= 26500, `Expected compressed lead schema <= 26500 chars, got ${lead.schemaChars}`);

  const worker = collect('worker');
  assert.equal(worker.defs.length, 13);
  assert.ok(worker.schemaChars <= 11000, `Expected worker schema <= 11000 chars, got ${worker.schemaChars}`);
  assert.deepEqual(
    worker.defs.map(d => d.name).sort(),
    ['research_search', 'research_read', ...WORKER_BRIDGE_TOOLS].sort()
  );

  const execOnly = collect('exec_only');
  assert.equal(execOnly.defs.length, 0);
  assert.equal(execOnly.meta.researchMemoryMode, 'none');
});

test('compact MCP projects a scientific decision, keeps analysis neutral and flags the dependent task only', async t => {
  const f = fixture(t);
  const old = process.env.RESEARCH_MEMORY_PROJECT;
  process.env.RESEARCH_MEMORY_PROJECT=f.project;
  const db=new BridgeDatabase(path.join(f.project,'.agent-bridge/bridge.sqlite'));
  t.after(()=>{
    db.stopCrossProcessWatcher();
    db.db.close();
    if (old===undefined) delete process.env.RESEARCH_MEMORY_PROJECT;
    else process.env.RESEARCH_MEMORY_PROJECT=old;
  });
  const tools=new Map();
  registerBridgeTools({registerTool(def,handler){tools.set(def.name,{def,handler});}},db,
    {explicitCaller:'codex',callerSessionId:'lead',toolProfile:'compact',clientWorkspace:f.project});
  const call=async(name,args)=>{
    const {def,handler}=tools.get(name);
    const check=validateToolArguments(name,def.inputSchema,args);
    assert.equal(check.valid,true,JSON.stringify(check.errors));
    return handler(args);
  };
  const mem=args=>call('research_memory',args);
  const base={action:'record',title:'Check token budget',summary:'Decide on pilot',scope:'f3',body:'Recount training tokens for each seed.'};
  const q=await mem({...base,kind:'question',external_key:'ask',probe:{
    a:{prediction:'Unequal tokens',action:'Rematch',stop:['pilot']},
    b:{prediction:'Same tokens',action:'Assess paired differences'},blocks:['pilot'],
  }});
  assert.equal(q.focus.current.state,'test');
  const fact={...base,kind:'evidence',title:'Token counts',origin:'results.csv#v1',body:'Model consumed twice the baseline tokens.'};
  const e=await mem(fact);
  const review=await mem({action:'context',profile:'analysis',allow:[e.id],required:[e.id]});
  assert.ok(!review.text.includes('Decide on pilot'));
  const d=await mem({...base,kind:'decision',probe:{question:q.id,evidence:[e.id],outcome:'a'}});
  assert.deepEqual(d.focus.stop[0].steps,['pilot']);
  assert.equal((await mem({action:'focus'})).decided[0].next,'Rematch');
  const task=async id=>(await call('bridge_dispatch',{target:'codex',action:'create_task',prompt:'Read the authorized inputs.',
    cwd:f.project,sourceRecordIds:[id],autoWakeup:false,deliveryMode:'read_only'})).task;
  const dependent=await task(d.id);
  const independent=await task(q.id);
  await mem({...fact,origin:'corrected.csv',supersedes:e.id,reason:'Corrected counts'});
  const focus=await mem({action:'focus',id:q.id});
  assert.equal(focus.current.state,'recheck');
  assert.deepEqual(focus.hold[0].steps,['pilot']);
  const swept=db.runWatchdogSweep({projectRoot:f.project});
  const alerts=swept.l2Alerts.filter(x=>x.kind==='stale_upstream_evidence');
  assert.deepEqual(alerts.map(x=>x.taskId),[dependent.id]);
  assert.deepEqual(alerts[0].staleRecordIds,[String(d.id)]);
  assert.ok(!db.getTaskById(independent.id).metadata.stallAlert);
});
