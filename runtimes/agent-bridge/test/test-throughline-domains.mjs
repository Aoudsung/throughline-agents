import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readProjectDomain} from '../src/core/project-domain.mjs';
import {prepareCollaboration} from '../src/domain/collaboration-playbook.mjs';
import {BridgeDatabase} from '../src/core/bridge-db.mjs';
import {registerBridgeTools} from '../src/core/bridge-tools.mjs';
import {McpStdioServer} from '../src/core/mcp-server.mjs';

function workspace(t) {
  const project=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'throughline ')));
  t.after(()=>fs.rmSync(project,{recursive:true,force:true}));
  return project;
}
function configure(project,domain) {
  fs.mkdirSync(path.join(project,'.throughline'),{recursive:true});
  fs.writeFileSync(path.join(project,'.throughline/domain.json'), JSON.stringify({domain}));
}
function database(t,project) {
  const db=new BridgeDatabase(path.join(project,'.agent-bridge/bridge.sqlite'),{projectRoot:project});
  t.after(()=>{ db.stopCrossProcessWatcher(); db.db.close(); });
  return db;
}
const objective='/teamwork Deliver the requested outcome';
const entry={id:'first',title:'First delivery',objective:'Compare two versions',
  deliverable:'Revised output',acceptance:'Replay the original case'};
const domains=['engineering','writing','research','general'];

test('domain defaults specialize Teamwork while explicit routes and other modes stay intact',()=>{
  for(const domain of domains){
    const draft=prepareCollaboration({objective,domain,specification:{milestones:[entry]}});
    assert.equal(draft.route,domain);
    assert.equal(draft.plan.collaboration.domain,domain);
    assert.ok(draft.plan.steps.some(s=>s.kind==='review'));
    assert.equal(prepareCollaboration({objective,domain,specification:{route:'general'}}).route,'general');
    assert.equal(prepareCollaboration({objective:'/teamwork prove the result in Lean 4',domain}).route,'lean4');
    assert.equal(prepareCollaboration({objective:'/teamwork review the paper',domain}).route,'document_review');
    assert.equal(prepareCollaboration({objective:'/teamwork a small fix',domain}).route,'light_engineering');
    assert.equal(prepareCollaboration({objective:'/boost Improve the text',domain}).route,'improvement');
    assert.equal(prepareCollaboration({objective:'/swarm Compare records',domain}).mode,'swarm');
  }
  assert.throws(()=>prepareCollaboration({objective,domain:'unrecognized'}),/domain/);
});

test('CLI previews use the selected workspace, create no DB and ignore parent defaults',t=>{
  const parent=workspace(t), project=path.join(parent,'app');
  fs.mkdirSync(project);
  configure(parent,'invalid');
  const cli=fileURLToPath(new URL('../scripts/collaboration.mjs',import.meta.url));
  function plan() {
    return JSON.parse(execFileSync(process.execPath,[cli,'--project',project,'plan','--json',JSON.stringify({objective})],
      {env:{...process.env,AGENT_BRIDGE_PROJECT:parent,CODEX_THREAD_ID:'synthetic-lead',BRIDGE_TOOL_PROFILE:'lead'}}));
  }
  assert.equal(plan().route,'research');
  assert.deepEqual(fs.readdirSync(project),[]);
  for (const domain of domains) {
    configure(project,domain);
    assert.equal(plan().route,'research');
    assert.deepEqual(fs.readdirSync(project),['.throughline']);
    assert.equal(fs.readFileSync(path.join(project,'.throughline/domain.json'),'utf8'),JSON.stringify({domain}));
  }
});

test('malformed settings and links fail closed, never read from a parent',t=>{
  const project=workspace(t), outside=workspace(t);
  configure(project,'general'); configure(outside,'research');
  const file=path.join(project,'.throughline/domain.json');
  for(const body of ['{}','null','{"domain":"other"}','{"domain":"general","extra":1}',
    '{"domain":"research","domain":"writing"}',' '.repeat(17000)]) {
    fs.writeFileSync(file,body);
    assert.throws(()=>readProjectDomain(project),/domain.json/);
  }
  fs.unlinkSync(file);
  const source=path.join(outside,'.throughline/domain.json');
  fs.symlinkSync(source,file);
  assert.throws(()=>readProjectDomain(project),/Unsafe/);
  fs.unlinkSync(file);
  fs.linkSync(source,file);
  assert.throws(()=>readProjectDomain(project),/Unsafe/);
});

test('legacy project profiles and caller metadata cannot relax research execution intake',t=>{
  const p=workspace(t),db=database(t,p);
  const create=(overrides={})=>db.createTask({fromAgent:'codex', assignedTo:'codex',cwd:p,
    title:'A scoped check',prompt:'Verify a mock checkpoint',permissions:{readRoots:['.'],writeRoots:[]},
    metadata:{taskKind:'verification',domain:'engineering'},...overrides});
  assert.throws(()=>create(),/mock checkpoint/);
  for(const domain of domains){
    configure(p,domain);
    assert.throws(()=>create(),/mock checkpoint/);
    assert.throws(()=>create({prompt:'Verify the recorded checkpoint'}),/bind explicitly to paper claim/);
    const task=create({prompt:'Verify the recorded checkpoint for C1'});
    assert.equal(task.metadata.domain,'research');
    assert.equal(fs.readFileSync(path.join(p,'.throughline/domain.json'),'utf8'),JSON.stringify({domain}));
  }
});

test('clients sharing a Bridge use research defaults and resume recorded work after a profile change',async t=>{
  const a=workspace(t),b=workspace(t),db=database(t,a);
  configure(a,'writing');configure(b,'engineering');
  function connect(project,profile) {
    const server=new McpStdioServer({name:'test'});
    registerBridgeTools(server,db,{defaultCaller:'codex',callerSessionId:'local-owner',toolProfile:profile,clientWorkspace:project});
    return (args)=>server.tools.get('bridge_collaborate').handler(args);
  }
  const first=connect(a,'compact'),second=connect(b,'lead');
  assert.equal((await first({action:'plan',objective})).route,'research');
  assert.equal((await second({action:'plan',objective})).route,'research');
  const opened=await first({action:'open',objective,cwd:a,eventId:'one'});
  assert.equal(opened.route,'research');
  configure(a,'invalid');
  assert.throws(()=>first({action:'plan',objective}),/domain.json/);
  assert.equal((await second({action:'plan',objective})).route,'research');
  const resumed=await first({action:'resume',taskId:opened.taskId});
  assert.equal(db.getTaskById(opened.taskId).metadata.domain,'research');
  assert.equal(resumed.route,'research');
});
