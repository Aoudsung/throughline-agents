import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readProjectDomain} from '../src/core/project-domain.mjs';
import {prepareCollaboration,expandDynamicCollaborationTrack,reviewFinding,verifyFindingCoverage} from '../src/domain/collaboration-playbook.mjs';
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

test('research modes preserve original intent and bind only the applicable finding to current evidence',()=>{
  const source = {stepId:'proof',kind:'work',version:3,dependsOn:[],receipt:{evidenceRefs:['paper.pdf#eq-4']}};
  const unrelated = {stepId:'extra',kind:'work',version:1,dependsOn:[],receipt:{evidenceRefs:['page:layout']}};
  const review = {stepId:'review',kind:'review',version:2,dependsOn:['proof'],receipt:{evidenceRefs:['review:2']}};
  const lead = {stepId:'lead-check',dependsOn:['review']};
  const steps=[source,unrelated,review,lead];
  for (const [mode,specification,basis] of [
    ['boost',{},'derivation'],
    ['swarm',{tracks:[entry,{...entry,id:'second',deliverable:'Separate result'}]},'observation'],
    ['teamwork',{milestones:[entry]},'design'],
    ['teamwork',{route:'discovery'},'source'],
  ]) {
    const prompt='$codex_'+mode+' 阅读原始 paper.pdf 和结果页 results.html，检验这个机制。';
    const {plan,roleBriefs}=prepareCollaboration({objective:prompt,domain:'research',specification});
    const c=plan.collaboration;
    assert.equal(c.originalPrompt,prompt);
    assert.equal(c.brief.delivery,'inline-unless-requested');
    assert.equal(c.brief.requireFinding,true);
    assert.ok(roleBriefs.every(role=>role.brief.includes(prompt)&&role.brief.includes('explicit request')));
    assert.ok(plan.steps.every(step=>step.writeRoots.length===0));
    assert.throws(()=>reviewFinding(c,steps,lead,{test:'render',observed:'done'},['review:2']),/check.finding/);
    const check={test:'Compare under matched exposure',observed:'Equal rates',
      finding:{basis,implication:'A larger model alone cannot explain the difference.'}};
    assert.throws(()=>reviewFinding(c,steps,lead,check,['page:layout']),/upstream/);
    const result=reviewFinding(c,steps,lead,check,['paper.pdf#eq-4']);
    assert.deepEqual(result,{...check.finding,evidenceRef:'paper.pdf#eq-4',stepId:'proof',stepVersion:3});
    const legacy={...c,brief:{objective:prompt}};
    assert.equal(reviewFinding(legacy,steps,lead,null,[]),null);
    verifyFindingCoverage(legacy,{},[]);
    if(mode==='swarm'){
      const added=expandDynamicCollaborationTrack(c,{stepId:'new-check',description:'Audit confounds'});
      assert.ok(added.steps.every(step=>step.brief.includes('explicit request')));
    }
  }
});
