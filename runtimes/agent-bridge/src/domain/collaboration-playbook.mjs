import { normalizeComparisonProtocol } from "./comparison-evidence.mjs";
import { WORKLOAD_TYPES } from "./workloads.mjs";
import { waveCapacity } from "./worker-capacity.mjs";

const modes = new Set(["auto", "boost", "swarm", "teamwork"]);
const boostRoutes = new Set(["coding", "investigation", "improvement"]);

function boostRoute(objective) {
  // Intent chooses the deliverable. Permissions still come exclusively from the caller.
  if (/\b(?:read[ -]only|do not (?:change|edit|modify|implement)|without (?:changes|editing|modifying))\b|只读|只(?:做)?分析|不(?:要|用|得)?(?:修改|改动|改代码|实现)/iu.test(objective)) return "investigation";
  if (/\b(?:implement|patch|refactor|code|fix|repair)\b|实现|改代码|重构|修复|修好/iu.test(objective)) return "coding";
  if (/\b(?:improve|refine|rewrite|strengthen|polish|redesign)\b|改进|优化|完善|改写|打磨|提升|润色/iu.test(objective)) return "improvement";
  return "investigation";
}
const teamworkRoutes = new Set(["discovery", "general", "research", "engineering", "writing", "light_engineering", "document_review", "informal_math", "team_math", "lean4"]);
// Defaults only apply after Teamwork is chosen and the objective has no specialist route.
const domainRoutes = new Map([
  ["general", "general"], ["engineering", "engineering"],
  ["writing", "writing"], ["research", "research"],
]);
const namePattern = /^[a-z][a-z0-9-]{0,47}$/;
const namedMode = /^\s*(?:please\s+)?(?:use|start|run|launch|采用|启用|使用|启动)\s*[/$]?(?:codex_|throughline-)?(boost|swarm|teamwork)(?=\s|$|[,，、:：;；。.!])/i;
const commandPrefix = /^\s*(?:\[\/((?:codex_|throughline-)?(?:boost|swarm|teamwork))\]\\?\(slashCommand;\1\\?\)|[/$]((?:codex_|throughline-)?(?:boost|swarm|teamwork)))(?=\s|$|[:：])\s*[:：]?\s*/i;
const discoveryPrefix = /^\s*(?:\/discover|\$throughline|\[\/discover\]\\?\(slashCommand;discover\\?\))(?=\s|$|[:：])\s*[:：]?\s*/i;


const strategyClauseBoundary = /[。！？!?；;\n]|\.(?=\s|$)/u;
const englishBoundary = String.raw`(?:^|[,，]\s*|\b(?:and|then|but)\s+)`;
const englishRequest = String.raw`(?:(?:please|(?:i|we)\s+(?:want|need)\s+(?:you\s+)?to)\s+)?`;
const englishNegative = String.raw`(?<negative>(?:(?:do|must|should)\s+not|don['’]t|never|no\s+need\s+to)\s+)?`;
const teamScale = String.raw`(?:(?:a\s+)?(?:(?:very|particularly|extra)\s+)?(?:large(?:-scale)?|massive|huge)\s+(?:multi-agent\s+)?team\b|(?:many|lots\s+of)\s+(?:agents?|workers?)\b)`;
const boostName = String.raw`["'“”‘’\x60]?(?:[/$])?boost\b["'“”‘’\x60]?`;
const assignment = String.raw`(?:(?:substantive|individual|delegated|independent)\s+)*(?:sub[ -]?agents?|agents?|workers?|tracks?|workstreams?|assignments?|contributions?|milestones?)\b`;
const everyAssignment = String.raw`(?:(?:for|on|across|to(?:\s+(?:drive|guide|check|improve))?)\s+)?(?:(?:each|every|all)\s+(?:(?:of\s+)?(?:the\s+))?${assignment}|per\s+${assignment})`;
const zhNegative = "(?<negative>不需要|不打算|不想|不要|不必|禁止|不得|不能|不应|不允许|无需|别|避免|不)?";
const zhTeam = "(?:(?:超大(?:型|规模)?|巨大规模|大规模|大型|很大的?|很庞大的?)(?:的)?(?:多)?(?:团队|队伍|代理|智能体)|(?:很多|大量)(?:的)?(?:子代理|代理|智能体|工人))";
const zhEachAssignment = "(?:各个|每(?:个|条|位|项)|所有|全部)[^，,]{0,12}?(?:sub[ -]?agents?|agents?|workers?|轨道|子任务|任务|智能体|工人|成员|工作流|工作项|委派)";

const teamDirectives = [
  new RegExp(String.raw`^(?:请)?${zhNegative}(?:以|要求|开启|启用|进行|开展|调度|动用)?\s*${zhTeam}`, "giu"),
  new RegExp(String.raw`^${englishRequest}${englishNegative}${teamScale}(?=$|[,.:]|\s+(?:of agents|to|for))`, "giu"),
  new RegExp(String.raw`${englishBoundary}${englishRequest}${englishNegative}(?:(?:use|start|run|assemble|deploy|bring\s+in|create|form|want|need)\s+|(?:(?:use|run|start)\s+teamwork\s+)?with\s+)${teamScale}`, "giu"),
  new RegExp(String.raw`${englishBoundary}(?:(?:use|run|start)\s+teamwork\s+)?(?<negative>without\s+(?:using\s+)?|no\s+|avoid\s+(?:using\s+)?)${teamScale}`, "giu"),
  new RegExp(String.raw`${englishBoundary}${englishRequest}(?<small>(?:use|assemble|form|keep)\s+(?:a\s+)?(?:small|compact|lean)\s+team\b|keep\s+(?:the|your)\s+team\s+(?:small|compact|lean)\b)`, "giu"),
  new RegExp(String.raw`${zhNegative}(?:(?:请|要|得|应|必须)\s*)?(?:使用|采用|组织|组建|启动|调动|投入|安排|召集|需要|想要|启用|动用|要求|用)\s*(?:一个|一支)?\s*${zhTeam}`, "giu"),
  new RegExp(String.raw`(?<negative>无需|不要|不必|别|避免)\s*(?:一个|一支)?\s*${zhTeam}|(?:团队|队伍)(?:规模)?\s*(?<small>不要|不必|不宜|别)(?:过|太)?大|(?<compact>只(?:使用|用)|保持)\s*(?:一个|一支)?\s*(?:小型?|精简)(?:的)?(?:团队|队伍)`, "giu"),
];

const boostDirectives = [
  new RegExp(String.raw`${englishBoundary}${englishRequest}${englishNegative}(?:(?:use|apply|run|enable|put)\s+|(?:(?:use|run|start)\s+teamwork\s+)?with\s+)?${boostName}\s+${everyAssignment}`, "giu"),
  new RegExp(String.raw`${englishBoundary}(?<negative>without\s+(?:using\s+)?|no\s+|avoid\s+(?:using\s+)?)${boostName}\s+${everyAssignment}`, "giu"),
  new RegExp(String.raw`${englishBoundary}(?:(?:for|on)\s+)?${everyAssignment}\s*[,，]?\s+(?:must\s+|should\s+)?${englishNegative}(?:use|apply|run|enable)\s+${boostName}`, "giu"),
  new RegExp(String.raw`${zhNegative}(?:(?:请|要|得|应|必须)\s*)?(?:(?:使用|采用|启用|运行|通过|用|让)\s*)${boostName}\s*(?:(?:来|去)?(?:驱动|辅助|驱使|审核|把关|验证|覆盖|用于|检查)|给|为|面向|到|在)?\s*${zhEachAssignment}`, "giu"),
  new RegExp(String.raw`${zhNegative}(?:(?:给|让|对|为)\s*)?${zhEachAssignment}\s*(?:都|均|一律|必须)?\s*(?<disallowed>不要|不必|禁止|不得|不允许|无需|别|避免|不用)?\s*(?:使用|采用|启用|运行|用|跑)?\s*${boostName}`, "giu"),
];

function requestedDirective(clauses, patterns) {
  let requested = false;
  for (const clause of clauses) {
    for (const pattern of patterns) {
      for (const { groups: { negative, small, compact, disallowed } } of clause.matchAll(pattern)) {
        if (negative || small || compact || disallowed) return "excluded";
        requested = true;
      }
    }
  }
  return requested ? "requested" : null;
}

function collaborationStrategy(objective) {
  const clauses = objective.replace(/\b(?:codex_|throughline-)(boost|teamwork|swarm)\b/giu, "$1").replace(/\[\/boost\]\\?\(slashCommand;boost\\?\)/giu, "/boost")
    .split(strategyClauseBoundary).map(clause => clause.trim()).filter(Boolean);
  const team = requestedDirective(clauses, teamDirectives);
  const boost = requestedDirective(clauses, boostDirectives);
  return {
    requestedStrategy: {
      teamSize: team === "requested" ? "large" : "default",
      boostScope: boost === "requested" ? "substantive_tracks" : "none",
    },
    excludedStrategy: { largeTeam: team === "excluded", perAssignmentBoost: boost === "excluded" },
  };
}

function requireText(value, field) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${field} must be nonempty text`);
  return value.trim();
}

function object(value, field) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${field} must be an object`);
  return value;
}

function list(value, field) {
  if (!Array.isArray(value)) throw new Error(`${field} must be an array`);
  return value;
}

function texts(value, field) {
  return [...new Set(list(value ?? [], field).map(item => requireText(item, field)))];
}

function id(value, field) {
  if (!namePattern.test(value ?? "")) throw new Error(`${field} must be a lowercase name of up to 48 characters`);
  return value;
}

function chooseExplicit(prompt) {
  const discovery = discoveryPrefix.exec(prompt);
  if (discovery) return { mode: "teamwork", route: "discovery", prefix: discovery[0] };
  const match = commandPrefix.exec(prompt);
  const mode = (match?.[1] ?? match?.[2])?.toLowerCase().replace(/^(?:codex_|throughline-)/, "");
  return modes.has(mode) && mode !== "auto" ? { mode, prefix: match[0] } : null;
}

export function collaborationSessionAttested(engine, child, root) {
  const eventId = JSON.stringify(["collaboration", child.id, "collaboration_session", root.id]);
  const binding = engine.repos.getTaskEvent(eventId)?.result;
  const conversationId = child.bound_conversation_id || child.metadata?.workflow?.owner?.conversationId || child.session_id;
  return Boolean(conversationId && binding?.actorAgent === child.assigned_to && binding.actorSessionId === conversationId);
}

export function isDiscoveryRequest(prompt) {
  return typeof prompt === "string" && discoveryPrefix.test(prompt);
}

export function isCollaborationCommand(prompt) {
  return typeof prompt === "string" && Boolean(chooseExplicit(prompt) || namedMode.test(prompt));
}

export function parseCollaborationIntent(originalPrompt, mode = "auto") {
  requireText(originalPrompt, "objective");
  if (!modes.has(mode)) throw new Error(`Unknown collaboration mode: ${mode}`);
  const command = chooseExplicit(originalPrompt);
  if (command && mode !== "auto" && mode !== command.mode) {
    throw new Error(`Explicit mode ${mode} conflicts with /${command.mode}`);
  }
  const naturalMode = !command ? namedMode.exec(originalPrompt)?.[1]?.toLowerCase() : null;
  if (naturalMode && mode !== "auto" && mode !== naturalMode) throw new Error(`Explicit mode ${mode} conflicts with the requested ${naturalMode} workflow`);
  const objective = requireText(command ? originalPrompt.slice(command.prefix.length) : originalPrompt, "collaboration objective");
  const { requestedStrategy, excludedStrategy } = collaborationStrategy(objective);
  const clauses = objective.split(/(?<=[。！？!?])|(?<=\.)\s+|\n/u).map(part => part.trim()).filter(Boolean);
  const comparisonConstraints = clauses.filter(part => /\b(?:fair|unfair|apples.to.apples)\b|非公平|公平实验|公平对比/iu.test(part) &&
    /(?:comparison|experiment|baseline|对比|实验|基线)/iu.test(part));
  const constraints = [...new Set([...comparisonConstraints, ...clauses.filter(part =>
    /(?:\b(?:must not|do not|never|only use|within the approved|without changing)\b|不允许|禁止|不得|仅限|不得改变|必须保留|不要)/iu.test(part))])];
  return { originalPrompt, objective, mode: command?.mode ?? naturalMode ?? mode, requestedStrategy, excludedStrategy,
    constraints, comparisonConstraints, ...(command?.route && { route: command.route }) };
}

// Keep the decision and the output scope visible even when the receiving
// session only sees its own brief, or when an extra track is added later.
const researchPriority = "Prioritize the most consequential question, the advance over prior work, the weakest inference and the experiment that separates rivals. Pursue the gap that could change the answer.";
const deliveryDefault = "Give reproducible findings inline. Create extra outputs (PDF, HTML, slides, visuals) only on the user's explicit request for this task. Treat earlier formats and input files as context only. Keep necessary code, data and records.";
const researchModes = {
  boost: "Challenge the most consequential claim. Use the strongest rival or boundary case to improve the mechanism, then retest the revision on that case.",
  swarm: "Split by competing predictions or independent sources. Resolve the most important disagreement on the same example and report how it changes the conclusion.",
  teamwork: "Have each milestone resolve an uncertainty that changes downstream work. Use a failed prediction to refine the mechanism and keep useful work moving.",
};
const finalReview = "Independently check the decisive inference against a current upstream source. Cite that source first in your evidence references. Include check.test, check.observed and check.finding = {basis, implication}. Use basis source, derivation, design or observation. Explain what the evidence changes or leaves open. A design supports a proposed test only. Layout checks alone cannot support a scientific claim.";

// The Lead supplies one judgment. The runtime binds it to an actual input of
// this revision. It cannot infer scientific validity from a file extension.
export function reviewFinding(collaboration, steps, step, check, evidenceRefs) {
  if (!collaboration?.brief?.requireFinding || step.stepId !== collaboration.finalStepId) return null;
  const finding = check?.finding;
  if (!["source", "derivation", "design", "observation"].includes(finding?.basis)) {
    throw new Error("Missing scientific check.finding. " + finalReview);
  }
  const implication = requireText(finding.implication, "check.finding.implication");
  if ([requireText(check.test, "check.test"), requireText(check.observed, "check.observed")].includes(implication)) {
    throw new Error("Explain what the check implies for the original question in check.finding.implication.");
  }
  const byId = new Map(steps.map(item => [item.stepId, item]));
  const pending = new Set(step.dependsOn);
  const sources = new Map();
  for (const id of pending) {
    const input = byId.get(id);
    if (!input?.receipt || input.kind === "independent") continue;
    for (const ref of input.receipt.evidenceRefs ?? input.receipt.evidence ?? []) {
      if (!sources.has(ref)) sources.set(ref, input);
    }
    if (["challenge", "review", "synthesis"].includes(input.kind)) {
      for (const parent of input.dependsOn) pending.add(parent);
    }
  }
  const evidenceRef = evidenceRefs.find(ref => sources.has(ref));
  if (!evidenceRef) throw new Error("Cite a current upstream evidence reference from inputs or sourceInputs in the final check.");
  const source = sources.get(evidenceRef);
  return { basis: finding.basis, implication, evidenceRef, stepId: source.stepId,
    stepVersion: source.version ?? source.revision };
}

export function verifyFindingCoverage(collaboration, finalReceipt, references) {
  if (!collaboration?.brief?.requireFinding) return;
  const ref = finalReceipt?.check?.finding?.evidenceRef;
  if (!ref || !references.includes(ref)) throw new Error("Complete acceptance must cite the current finding's evidence reference.");
}

const teamworkChecks = {
  engineering: "Exercise the integrated change through the actual user entry point. Check the old failure case, compatibility, and recovery where state changes. Identify untested environments.",
  writing: "Review the complete draft as the intended reader. Check its purpose, factual support, voice and delivery format. Distinguish editorial suggestions from errors that change meaning.",
  research: "Reconstruct why the question matters and which advance survives comparison with prior work. Challenge the decisive inference or reproduce the most informative contrast. Separate proposed experiments from measured outcomes. State what remains open.",
  general: "Independently reproduce the checks that control delivery. Trace material claims to primary evidence, look for counterexamples and conflicting handoffs, and verify the integrated deliverable through its intended entry point.",
  light_engineering: "Perform a focused review of the diff and replay the relevant user-facing check. Check compatibility and failure cases inside the approved scope. Record commands, outputs, and exit status.",
  document_review: "Audit the delivered document against the source material. Verify citations, exact wording where it matters, calculations, internal consistency, and unresolved claims. Return a source-grounded verdict.",
  informal_math: "Check definitions, hypotheses, inference steps, boundary cases, and candidate counterexamples. Provide an independent derivation or a specific failed implication with evidence.",
  team_math: "Reconcile independently assigned constructions and audit each proof obligation. Attempt disproofs against the central claims and check edge cases before issuing an overall mathematical verdict.",
  lean4: "Validate the delivered statements against the agreed theorem and assumptions. Build the relevant Lean 4 modules in the approved environment, check for sorry or unsupported axioms, and report the exact kernel/build result.",
};

const milestoneChecks = {
  engineering: [
    ["behavior", "Replay the user's acceptance case and a relevant failure case against this revision. Record the inputs, outputs and versions."],
    ["integration", "Check affected callers, data formats and compatibility with existing state. Verify recovery for irreversible changes using a disposable copy."],
  ],
  writing: [
    ["reader", "Read the current text as its intended audience. Identify an ambiguous passage, unsupported inference or missing next step and propose a specific edit."],
    ["accuracy", "Check consequential claims, figures, dates, quotations and commitments against permitted sources. Flag material changes to the author's meaning."],
  ],
  research: [
    ["discriminate", "Write a competing prediction before inspecting the author's explanation. Replay the decisive observation under the same controls. State what changes, what is ruled out and what remains undecidable. For a missing measurement, establish what a design or counterexample can settle now and identify the next discriminating observation."],
  ],
  general: [
    ["correctness", "Review correctness and interface assumptions. Run the relevant approved workflow checks once and report the exact output."],
    ["challenge", "Seek a concrete failure, conflicting input, or counterexample against this milestone's current version. Replay any existing unresolved case."],
    ["audit", "Audit provenance, protocol scope and reproducibility. Verify that the logged inputs, observed commands, and evidence actually support the delivery assertion."],
  ],
  light_engineering: [
    ["focused", "Inspect the changed behavior and run the smallest user-facing test that exercises the milestone and its applicable failure cases."],
  ],
  document_review: [
    ["sources", "Cross-check consequential citations, quotes or calculations against the original approved materials."],
    ["argument", "Assess completeness, consistency, evidence strength and whether the requested document is usable by its intended reader."],
  ],
  informal_math: [
    ["construction", "Reconstruct the reasoning from the definitions and check each nontrivial inference."],
    ["disproof", "Attempt counterexamples at the weakest hypothesis or boundary and identify any unresolved proof obligation."],
  ],
  team_math: [
    ["obligations", "Reconcile independently authored proof obligations and verify the interfaces between lemmas or cases."],
    ["adversary", "Seek alternate constructions and counterexamples to the most consequential intermediate statements."],
  ],
  lean4: [
    ["kernel", "Build the exact Lean 4 modules at the current artifact version. Capture the kernel result and inspect axiom or sorry usage."],
    ["statement", "Verify the formal statements and assumptions correspond to the approved mathematical objective and preserve the intended scope."],
  ],
};

function teamworkRoute(intent, authored, domain) {
  const leanMention = /\bLean\s*4\b/i.test(intent.objective);
  const leanDemand = /(?:\b(?:formalize|formalise|mechanize|mechanise|implement|prove|verify)\b[^.!?。！？]{0,95}\b(?:in|using|with)\s+Lean\s*4\b|用\s*Lean\s*4[^。！？]{0,28}(?:形式化|形式证明|核验|实现)|Lean\s*4\s*(?:formalization|implementation|形式化|内核验证))/iu.test(intent.objective);
  const proofDemand = /(?:\b(?:prove|disprove|derive|construct a proof|write a proof|formal proof)\b|(?:证明|证伪|推导)(?:该|此|这个|定理|引理|命题|猜想|公式)|构造.{0,10}证明)/iu.test(intent.objective);
  const documentDemand = /(?:\b(?:review|audit|critique|proofread)\b[^.!?。！？]{0,72}\b(?:document|manuscript|paper|report|draft)\b|(?:审阅|评审|校对|审核)[^。！？]{0,25}(?:文档|稿件|报告|论文))/iu.test(intent.objective);
  const lightEngineeringDemand = /(?:\b(?:small|minor|targeted|lightweight)\s+(?:fix|patch|change|implementation)\b|(?:轻量|小范围|局部)(?:实现|修复|改动))/iu.test(intent.objective);
  const baseline = leanDemand ? "lean4" : documentDemand ? "document_review"
    : proofDemand ? (intent.requestedStrategy.teamSize === "large" ? "team_math" : "informal_math")
    : lightEngineeringDemand ? "light_engineering" : domainRoutes.get(domain) ?? "general";
  // A discovery question can itself concern Lean formalization. A normal
  // implementation request still requires the specialist kernel checks.
  if (leanDemand && authored && authored !== "lean4" && authored !== "discovery") throw new Error("The original objective requires Lean 4 formalization");
  const selected = authored ?? baseline;
  if (!teamworkRoutes.has(selected)) throw new Error(`Unknown teamwork route: ${selected}`);
  if (selected === "lean4" && !leanMention) throw new Error("Lean 4 requires explicit user intent");
  if (selected === "team_math" && !(intent.requestedStrategy.teamSize === "large" &&
      /\b(?:proof|prove|theorem|conjecture|lemma)\b|定理|证明|引理|猜想/iu.test(intent.objective))) {
    throw new Error("Large-team math requires explicit large-team proof work");
  }
  return selected;
}

function normalizeTrack(value, field = "track") {
  object(value, field);
  if (value.workload !== undefined && !WORKLOAD_TYPES.includes(value.workload)) throw new Error(`Unknown workload: ${value.workload}`);
  return {
    id: id(value.id, `${field}.id`),
    title: requireText(value.title, `${field}.title`),
    objective: requireText(value.objective, `${field}.objective`),
    deliverable: requireText(value.deliverable, `${field}.deliverable`),
    acceptance: requireText(value.acceptance, `${field}.acceptance`),
    dependsOn: texts(value.dependsOn, `${field}.dependsOn`),
    writeRoots: texts(value.writeRoots, `${field}.writeRoots`),
    ...(value.workload !== undefined && { workload: value.workload }),
    ...(value.serialGroup !== undefined && { serialGroup: id(value.serialGroup, `${field}.serialGroup`) }),
  };
}

function distinct(tracks, { independent = false, field = "tracks" } = {}) {
  if (!tracks.length || (independent && tracks.length < 2)) {
    throw new Error(`${field} requires ${independent ? "two or more genuinely independent named deliverables" : "at least one deliverable"}`);
  }
  const ids = new Set(tracks.map(track => track.id));
  if (ids.size !== tracks.length) throw new Error(`Duplicate ${field} ID`);
  if (independent && new Set(tracks.map(track => normalizedQuestion(track.deliverable))).size !== tracks.length) {
    throw new Error(`${field} must deliver distinct artifacts or findings`);
  }
  const order = [];
  const visiting = new Set();
  const byName = new Map(tracks.map(track => [track.id, track]));
  const done = new Set();
  function visit(track) {
    if (done.has(track.id)) return;
    if (visiting.has(track.id)) throw new Error(`Cyclic dependency in ${field}: ${track.id}`);
    visiting.add(track.id);
    for (const dep of track.dependsOn) {
      if (!byName.has(dep)) throw new Error(`Unknown ${field} dependency: ${dep}`);
      visit(byName.get(dep));
    }
    visiting.delete(track.id);
    done.add(track.id);
    order.push(track);
  }
  for (const track of tracks) visit(track);
  if (independent && tracks.some(track => track.dependsOn.length ||
      (track.serialGroup && tracks.some(other => other !== track && other.serialGroup === track.serialGroup)))) {
    throw new Error(`${field} must be independently executable. Put dependent work in an integration step or a Teamwork milestone.`);
  }
  return order;
}

function trackList(value, field, independent = false) {
  return distinct(list(value, field).map(track => {
    const entry = normalizeTrack(track, field);
    if (independent && track.mode === "boost") entry.mode = "boost";
    return entry;
  }), { independent, field });
}

function milestoneList(value) {
  const field = "milestones";
  return distinct(list(value, field).map(entry => {
    const milestone = normalizeTrack(entry, "milestone");
    const mode = entry.mode ?? "work";
    if (!["work", "boost", "swarm"].includes(mode)) throw new Error(`Unknown milestone mode: ${mode}`);
    if (entry.tracks !== undefined && mode !== "swarm") throw new Error("Only a Swarm milestone accepts independent tracks");
    return { ...milestone, mode, ...(mode === "swarm" && { tracks: trackList(entry.tracks, `milestone ${milestone.id} tracks`, true) }) };
  }), { field });
}

function builtInTrack(id, title, objective, deliverable, acceptance, writeRoots = []) {
  return { id, title, objective, deliverable, acceptance, writeRoots, dependsOn: [] };
}

// Only promote evidence questions the request actually names. The Lead can
// replace these hints with source-specific tracks after reading the project.
function normalizedQuestion(text) {
  return text.normalize("NFKC").toLowerCase().trim().replace(/[.?!。！？]+$/u, "").replace(/\s+/gu, " ");
}

const researchChecks = [
  ["trajectory", /训练轨迹|训练日志|检查点选择|\b(?:training (?:logs?|traces?|trajectories)|checkpoint selection)\b/iu,
    "Training history", "Reconstruct training exposure and checkpoint selection. Check whether run selection changes the comparison."],
  ["budget", /同预算|等预算|预算匹配|\b(?:matched|equal|same)[ -](?:budget|compute)\b/iu,
    "Budget parity", "Match information and compute across arms. Identify any resource difference that could explain the gain."],
  ["identification", /因果|混杂|可识别性|\b(?:causal|confound\w*|identifiability)\b/iu,
    "Causal identification", "Find two causal accounts with the same observations and the intervention that separates them."],
  ["leakage", /数据泄漏|信息泄漏|时间泄漏|\bleakage\b/iu,
    "Information leakage", "Trace when each input becomes available and check the split for leaked targets."],
  ["ablation", /消融|\bablation\w*\b/iu,
    "Component attribution", "Derive what should change when the proposed component is removed under the same budget."],
  ["replication", /复现|复算|\b(?:replication|replicate|reproduce|reproduction|reproducibility)\b/iu,
    "Independent reconstruction", "Reconstruct the key result from raw inputs and report the first divergent step."],
  ["robustness", /鲁棒性|稳健性|分布偏移|泛化|\b(?:robustness|generalization|distribution shift|out.of.distribution)\b/iu,
    "Transfer boundary", "Find a setting where the underlying assumption changes and predict a failure before checking it."],
  ["uncertainty", /置信区间|统计功效|显著性|\b(?:confidence intervals?|statistical power|significance)\b/iu,
    "Statistical uncertainty", "Check the independent sampling unit and quantify the uncertainty around the decisive contrast."],
  ["complexity", /复杂度|计算成本|\b(?:complexity|compute cost)\b/iu,
    "Resource cost", "Derive the binding cost from the actual operations and compare it with the strongest alternative."],
  ["proof-gap", /定理|引理|理论推导|误差界|\b(?:theorem|lemma|proof|error bound)\b/iu,
    "Critical implication", "Reconstruct the weakest implication under the stated hypotheses and seek a counterexample."],
];

function researchOpportunities(objective) {
  const parts = objective.split(/[。！？!;；\n]|(?<=\.)\s+/u).map(x=>x.trim())
    .filter(x => x && !/(?:不需要|不必|不要|禁止|无需|不做|\b(?:exclude|skip|without|do not|don't)\b)/iu.test(x));
  const questions = new Map();
  for (const line of objective.split("\n")) {
    const q = /^\s*(?:[-*•]|\d+[.)、])\s*(.+[?？])\s*$/u.exec(line)?.[1];
    if (q && normalizedQuestion(q)) questions.set(normalizedQuestion(q), q);
  }
  if (questions.size > 1) return Array.from(questions.values(), (question, i) =>
    builtInTrack("question-" + (i+1), question, question,
      "Independent answer and evidence for " + question,
      "Identify a falsifier and a reproducible source or inference specific to this question."));
  return researchChecks.filter(([,pattern]) => parts.some(part => pattern.test(part)))
    .map(([id,,title,question]) => ({
      ...builtInTrack(id, title, question, title + " findings with the exact source or derivation",
        "State how the finding changes the original claim and what remains untested."),
      workload: ["leakage", "replication"].includes(id) ? "log_evidence_extract" : "math_or_efficiency_audit",
    }));
}

// The first wave needs access to approved live sources. An "independent"
// executor step would instead restrict the worker to a sealed evidence packet.
function discoveryStages(intent, extra) {
  const sources = [
    builtInTrack("prior-art", "Find the frontier of the closest prior work",
      "Find the strongest related result, including equivalent methods under other names. Identify exactly what it solved, the assumptions it needs and any gap between achieved and optimal performance.",
      "One promising extension through a weaker assumption, an unresolved boundary, or a measurable improvement at matched budget.",
      "Cite the source and precise claim. Distinguish prior success from proof of optimality. If search coverage is limited, mark novelty unresolved and identify the next source or comparison to check."),
    builtInTrack("anomalies", "Locate a real anomaly or fragile assumption",
      "Inspect original observations, error cases or a theorem's assumptions. Separate an actual discrepancy from a measurement artifact, selection effect or missing prerequisite.",
      "A consequential boundary case and a question whose answer would change the explanation or method.",
      "Trace the case to an observation or exact premise. When evidence is thin, propose the smallest measurement or derivation that distinguishes a real anomaly from an artifact."),
    { ...builtInTrack("mechanisms", "Derive rival mechanisms",
      "Independently derive a plausible mechanism and its strongest simpler rival, including a null explanation. For theory, contrast two claims by changing one stated assumption.",
      "One question with predictions that diverge on the same observation or proof obligation.",
      "Derive the smallest discriminating case. If an existing result refutes a mechanism, keep the valuable question and propose a replacement with a different prediction."),
      workload: "panoramic_design" },
  ];
  const shortlist = builtInTrack("shortlist", "Select the most consequential open questions",
    "Combine the independent readings. Merge equivalent mechanisms while retaining distinct questions. Rank by what answering each question changes in an explanation, theorem or decision. Prefer a consequential unknown over an easy incremental gain. Use disagreement to sharpen predictions.",
    "For each distinct candidate, give its question, its potential impact, closest result, proposed improvement and a discriminating observation or proof obligation.",
    "Trace the ideas to their basis. When the original idea has already been studied, test where it can still improve. Turn uncertain assumptions into explicit probes.");
  const challenges = [
    builtInTrack("value-originality", "Challenge and strengthen value and originality",
      "Independently find the closest equivalent result. Ask where its guarantees end, which assumption can be relaxed and what a stronger answer would change.",
      "For each question, identify who would benefit and how. Sharpen the contribution if earlier work already supplies the initial answer.",
      "Check a primary claim and its limitations. State what is known, what could improve and what is still uncertain. Missing evidence cannot establish novelty."),
    builtInTrack("matched-alternatives", "Test the strongest matched alternatives",
      "Reconstruct the strongest rival, simpler explanation and null case for every candidate. Match data, information, resources and outcomes, or match the assumptions and conclusion in a proof.",
      "A matched-budget comparison with a meaningful improvement target, or a stronger theorem under explicitly compared assumptions.",
      "Inspect the original settings or derivations. Identify confounds and the smallest adjustment that exposes a genuine difference between explanations."),
    builtInTrack("cheap-disproof", "Run the cheapest informative check",
      "Derive opposing predictions before looking at outcomes. Run a cheap authorized read-only check now, such as recomputing a contrast, inspecting an assumption or deriving a counterexample. If resources are missing, use an accessible boundary case and describe the next measurement. State what a null result would teach.",
      "A feasible first check and a replacement mechanism or changed assumption to pursue if the current explanation fails.",
      "Check prerequisites against actual sources. Distinguish a proposed test from an observed outcome. Tie any stop condition to the specific mechanism tested."),
  ];
  const recommendation = builtInTrack("recommendation", "Recommend the strongest next research move",
    "Weigh the current evidence and challenges against the shortlist. Trace disagreements to primary evidence. Choose the consequential question first. Compare the advance over prior work, the validity of the critical inference and how well the proposed test distinguishes explanations. Use cost to choose between informative checks.",
    "Recommend one direction to pursue, a discriminating probe for the key uncertainty, or a pivot that preserves the question and replaces a refuted mechanism.",
    "Explain the choice against the strongest alternative. Carry out the next cheap check when feasible. When a mechanism fails, preserve the question and develop a stronger replacement with a new prediction. State how each outcome changes the next action.");
  const large = intent.requestedStrategy.teamSize === "large";
  const compact = intent.excludedStrategy.largeTeam || /(?:仅核对|只核对|只检查|只验证|(?<![-\w])only (?:check|verify)\b)/iu.test(intent.objective);
  // Preserve the scientific checks while combining work that needs the same
  // reading. Authored evidence questions take precedence over text hints.
  if (compact && !extra.length) {
    const evidence = builtInTrack("source-check", "Recheck the decisive source", intent.objective,
      "The strongest supported conclusion and its boundary.", "Trace the exact premise or recompute the observation.");
    const rival = builtInTrack("rival-check", "Try to explain the same result independently",
      "Test the weakest assumption against the simplest rival.", "A competing prediction or counterexample.",
      "Check a boundary case using the same inputs.");
    return [{ ...recommendation, mode: "swarm", tracks: [evidence, rival],
      objective: "Resolve the two readings at the source. Explain the finding, its limits and the next discriminating check.",
      dependsOn: [] }];
  }
  if (large && !compact) {
    sources.push(builtInTrack("decision-impact", "Identify the consequential decision",
      "Find the decision or theorem that would change if this question were answered. Work from the intended use or assumptions.",
      "A concrete pair of outcomes that would cause different actions.", "Give the case where the distinction matters and where it does not."));
    sources.push(builtInTrack("null-model", "Reconstruct the simplest competing account",
      "Derive the best explanation without the proposed mechanism, independently of the proposed solution.",
      "An explicit null prediction on the original evidence.", "Identify a comparison on which a new mechanism must beat this account."));
    sources.find(t => t.id === "mechanisms").objective = "Construct a mechanism from first principles and derive its observable prediction before seeing the null analysis.";
  }
  const additions = extra.length ? extra : researchOpportunities(intent.objective);
  const readings = distinct([...sources, ...additions], { independent: true, field: "discovery tracks" });

  return [
    { ...shortlist, mode: "swarm", tracks: readings },
    { ...recommendation, mode: "swarm", tracks: challenges, dependsOn: [shortlist.id] },
  ];
}

const proposalGuidance = [
  "Use a concise recommendation with the evidence that matters to the decision. You may also include check.proposal as {decision:'pursue'|'probe'|'pivot', question, reason, nextStep}.",
  "Optional details include closestWork, difference, impact, mechanism, rival, prediction, rivalPrediction, probe, stopIf (for this mechanism), negativeValue and alternatives [{idea, reason}]. Use only what clarifies the next move.",
].join("\n");

function briefFor(track, context) {
  const { objective, originalPrompt, constraints, approval } = context;
  return [
    `Original user request:\n${originalPrompt}`,
    objective !== originalPrompt && `Working objective: ${objective}`,
    `Assignment: ${track.title}\n${track.objective}`,
    `Deliverable: ${track.deliverable}`,
    `Completion evidence: ${track.acceptance}`,
    track.writeRoots.length ? `Exclusive write scope: ${track.writeRoots.join(", ")}` : "Read-only assignment. Return findings or a proposed revision with evidence.",
    constraints.length && `User constraints:\n${constraints.join("\n")}`,
    approval?.successCriteria?.length && `Approved success conditions:\n${approval.successCriteria.join("\n")}`,
    approval?.attachmentRefs?.length && `Approved source material:\n${approval.attachmentRefs.join("\n")}`,
    "Cite exact inputs and artifact versions, provide reproducible evidence references, and state unresolved limits. Use the bound task's permissions.",
  ].filter(Boolean).join("\n\n");
}

function boostReviewBrief(brief, authorStepId, route) {
  const check = {
    coding: "Replay the user path and a plausible failure case. Record the input, expected and actual result and the tested revision.",
    improvement: "Construct a concrete alternative to the weakest part. Compare it with the candidate under the same criterion, including one way the change could make things worse.",
    investigation: "Name the strongest rival explanation and an observation that would distinguish it. Check that observation at the original source.",
  }[route];
  return `Read-only challenge of ${authorStepId}. Form your check from the original request before judging the proposed answer.\n\n${brief}\n\n${check} Report a failed requirement as a counterexample with evidence. For an optional improvement, show the actual replacement and the tradeoff. Only the owner changes the candidate. On retest, replay the original failure against the new version. State any remaining limit.`;
}

function planningBrief(intent, route) {
  if (route === "discovery") return {
    objective: intent.objective, originalPrompt: intent.originalPrompt, requestedStrategy: intent.requestedStrategy,
    constraints: intent.constraints, route,
    instructions: [
      "Confirm the question, source access, budget and success criteria before approval. The discovery plan is read-only.",
      "Bind each assignment to a distinct agent session. Workers form their own initial judgments before reading peer conclusions. Use only released inputs and approved primary sources.",
      "Compare the strongest distinct candidates. Prior work can expose a remaining boundary, a weaker assumption or a better result at equal cost. Turn uncertainty into a test that distinguishes the strongest explanations.",
      "Provide check.test and check.observed for each synthesis, challenge and final review. A structured check.proposal is optional.",
      intent.requestedStrategy.boostScope === "substantive_tracks" && "Give every substantive assignment a separate Boost challenger.",
    ].filter(Boolean),
    specificationFields: ["mode", "route", "tracks", "requirements", "strategy", "maxParallel", "hostSlots", "comparisonProtocol", "requireChecks"],
  };
  return {
    objective: intent.objective, originalPrompt: intent.originalPrompt, requestedStrategy: intent.requestedStrategy,
    constraints: intent.constraints,
    instructions: [
      "Use the current user request to establish deliverables and authorized scope. Use project context to identify scientific uncertainties and dependencies.",
      "Author named deliverables with a distinct objective, artifact or finding, observable check, and exclusive write roots. Use read-only roles when no write is necessary.",
      "Choose Boost for a difficult implementation or investigation, Swarm for genuinely independent simultaneous work, or Teamwork for a goal requiring approved milestones and an appropriate verdict.",
      "Set requireChecks to true for observed reviews. A checker supplies the test and observed result, or reports a concrete blocker.",
      intent.mode === "boost" && "Choose improvement for a stronger revision, investigation for a causal claim, or coding for an applicable change. Keep the original user criterion fixed.",
      intent.mode === "swarm" && "Supply independent deliverables in tracks. Mark an individual track mode boost for early challenge. Agree on shared inputs and specify the cross-track integration check.",
      intent.mode === "teamwork" && "Supply goal-derived milestones, identify predecessor milestone IDs, and choose the route by the requested outcome.",
      intent.requestedStrategy.teamSize === "large" && "Provide broad, concrete role coverage and a feasible bound on concurrent roles. Assign unique scopes and use waves for remaining roles.",
      intent.requestedStrategy.boostScope === "substantive_tracks" && "Use Boost for each substantive assignment, including delegated integration and verdicts. Its challenger is a primitive role with no recursive Boost.",
    ].filter(Boolean),
    specificationFields: ["mode", "route", "tracks", "milestones", "integration", "requirements", "strategy", "maxParallel", "hostSlots", "comparisonProtocol", "requireChecks"],
    ...(route && { route }),
  };
}

export function prepareCollaboration({ objective, mode = "auto", domain = null, specification = null, approval = null, authorizedWriteRoots = [] } = {}) {
  if (domain != null && !domainRoutes.has(domain)) throw new Error("Unknown Throughline project domain");
  const intent = parseCollaborationIntent(objective, mode);
  if (specification !== null) object(specification, "specification");
  const spec = specification ?? {};
  if (spec.requireChecks !== undefined && typeof spec.requireChecks !== "boolean") throw new Error("requireChecks must be a boolean");
  if (spec.strategy !== undefined) {
    const strategy = object(spec.strategy, "strategy");
    if (strategy.teamSize !== undefined && !["default", "large"].includes(strategy.teamSize)) throw new Error("Unknown team size strategy");
    if (strategy.boostScope !== undefined && !["none", "substantive_tracks"].includes(strategy.boostScope)) throw new Error("Unknown Boost inheritance strategy");
    if (strategy.teamSize === "large") {
      if (intent.excludedStrategy.largeTeam) throw new Error("The original request excludes a large team");
      intent.requestedStrategy.teamSize = "large";
    }
    if (strategy.boostScope === "substantive_tracks") {
      if (intent.excludedStrategy.perAssignmentBoost) throw new Error("The original request excludes Boost across all assignments");
      intent.requestedStrategy.boostScope = "substantive_tracks";
    }
  }
  const selected = intent.mode === "auto"
    ? spec.mode ?? (spec.route === "discovery" || Array.isArray(spec.milestones) ? "teamwork" : Array.isArray(spec.tracks) ? (spec.tracks.length > 1 ? "swarm" : "boost") : "auto")
    : intent.mode;
  if (!modes.has(selected) || (spec.mode && spec.mode !== selected)) throw new Error("The authored plan conflicts with the requested collaboration mode");
  if (intent.route && spec.route != null && spec.route !== intent.route) throw new Error("The original request requires the discovery route");
  if (spec.route === "discovery" && selected !== "teamwork") throw new Error("Discovery requires Teamwork mode");
  let route = selected === "boost" ? spec.route ?? boostRoute(intent.objective)
    : selected === "teamwork" ? teamworkRoute(intent, intent.route ?? spec.route, domain) : null;
  // A direct, broad research request may start with discovery. Never
  // reinterpret a user-defined milestone graph or authorize execution here.
  if (route === "research" && !spec.route && !spec.milestones && !spec.tracks && !spec.integration &&
      !authorizedWriteRoots.length && intent.requestedStrategy.teamSize === "large" &&
      /研究方案|科研问题|选题|研究方向|研究设计|理论创新|research (?:question|proposal|direction|design)/iu.test(intent.objective) &&
      !/(?:训练模型|修改代码|启动实验|运行实验|部署|\b(?:implement|deploy|train|run experiments)\b)/iu.test(intent.objective)) {
    route = "discovery";
  }
  let researchTracks = [];
  if (selected === "teamwork" && spec.tracks !== undefined) {
    if (spec.milestones !== undefined || !["research", "discovery"].includes(route)) {
      throw new Error("Use independent tracks within a Swarm milestone for an authored Teamwork plan.");
    }
    researchTracks = trackList(spec.tracks, "research tracks");
    if (researchTracks.some(t => t.writeRoots.length || t.dependsOn.length || t.serialGroup)) {
      throw new Error("Independent research tracks must be read-only and have no dependencies. Use milestones for dependent or writable work.");
    }
    if (new Set(researchTracks.map(t => normalizedQuestion(t.objective))).size !== researchTracks.length) {
      throw new Error("Research tracks must address distinct questions.");
    }
  }
  if (route === "discovery") {
    if (spec.requireChecks === false) throw new Error("Discovery requires observed checks");
    if (spec.milestones !== undefined || spec.integration !== undefined) {
      throw new Error("Discovery manages its own synthesis and challenge stages. Add distinct read-only questions with tracks.");
    }
  }
  if (selected === "boost" && !boostRoutes.has(route)) throw new Error(`Unknown Boost route: ${route}`);
  // For read-only Teamwork, independent objectives can generate the first
  // milestone. Never replace an authored dependency chain or write contract.
  let milestonesInput = spec.milestones;
  if (route === "research" && milestonesInput === undefined && spec.integration === undefined) {
    const questions = researchTracks.length ? researchTracks : researchOpportunities(intent.objective);
    if (questions.length > 1 && (researchTracks.length || !authorizedWriteRoots.length)) {
      const joint = builtInTrack("evidence", "Reconcile the independent evidence", intent.objective,
        "A source-grounded decision and the strongest outstanding objection", "Reproduce the comparison that resolves the disagreement.");
      milestonesInput = [{ ...joint, mode:"swarm", tracks:questions }];
    } else if (researchTracks.length) {
      milestonesInput = researchTracks;
    }
  }
  if (route === "discovery") domain = "research";
  const instructions = planningBrief({ ...intent, mode: selected }, route);
  const requireFinding = ["discovery", "research", "informal_math", "team_math", "lean4"].includes(route) ||
    (domain === "research" && (selected !== "teamwork" || route === "general"));
  const priorities = [requireFinding && researchPriority, requireFinding && researchModes[selected], deliveryDefault].filter(Boolean);
  instructions.instructions.unshift(...priorities);
  if (selected === "teamwork") {
    instructions.instructions.push("Map distinct questions to independent tracks with different evidence or falsifiers. Merge duplicates. Omit maxParallel for adaptive admission. Keep actual prerequisites and shared writers serial.");
    if (intent.requestedStrategy.teamSize === "large") instructions.instructions.push(
      "Use the full available host capacity for distinct lines of investigation now. Audit the proposed split before approval. Add missing goal-specific tracks, release new work as results arrive, and explain any genuine serial bottleneck.");
  }
  if (domain != null) instructions.domain = domain;
  if (selected === "auto" || (selected === "swarm" && spec.tracks === undefined) ||
      (selected === "teamwork" && route !== "discovery" && milestonesInput === undefined)) {
    return { state: "needs_plan", mode: selected, route, planningBrief: instructions, nextAction: { action: "author_plan" } };
  }
  const comparisonProtocol = spec.comparisonProtocol == null ? null : normalizeComparisonProtocol(spec.comparisonProtocol);
  if (intent.comparisonConstraints.length && !comparisonProtocol) {
    return {
      state: "needs_plan", mode: selected, route,
      planningBrief: { ...instructions, comparisonProtocol: {
        purpose: ["design", "measurement"], dimensions: "Named axes and explicitly requested values",
        matchFields: "Conditions that must match for candidate and baseline",
        openDimensions: "Axes over which the claim goes beyond the named settings",
      } },
      nextAction: { action: "author_comparison_protocol" },
    };
  }
  const constraints = [...new Set([...intent.constraints, ...(approval?.constraints ?? [])])];
  const context = { ...intent, constraints, approval };
  const roles = [];
  const steps = [];
  const boostPairs = [];
  const milestones = [];
  const inheritedBoost = intent.requestedStrategy.boostScope === "substantive_tracks";
  const requireChecks = spec.requireChecks ?? (route === "improvement" || route === "discovery" || Boolean(milestonesInput && !spec.milestones));

  function add(track, { stepId = track.id, memberId = stepId, kind = "work", dependsOn = [], primitive = false, memberRole = "author", brief = briefFor(track, context) } = {}) {
    brief += "\n\n" + (requireFinding ? researchPriority + "\n" : "") + deliveryDefault;
    if (requireFinding && memberRole === "lead") brief += "\n" + researchModes[selected] + "\n" + finalReview;
    if (route === "discovery" && stepId === "recommendation") brief += "\n\n" + proposalGuidance;
    if (route === "discovery" && comparisonProtocol) brief += "\n\nApproved comparison protocol:\n" + JSON.stringify(comparisonProtocol);
    if (requireChecks && ["challenge", "review", "synthesis"].includes(kind)) {
      brief += route === "discovery"
        ? '\nReport an actual source or reasoning check in check.test and check.observed with evidence references. A null finding is a valid result. Return incorrect evidence to its author.'
        : '\nOn delivery include check: {test, observed} for a check you performed, plus evidence references. A concrete failure goes back to its author.';
    }
    steps.push({ stepId, memberId, kind, description: track.title, brief, dependsOn, writeRoots: track.writeRoots });
    const workload = track.workload ?? (memberRole === "orchestrator" || kind === "synthesis" ? "panoramic_design"
      : kind === "challenge" || kind === "review" ? "math_or_efficiency_audit"
      : track.writeRoots.length ? "bounded_module_or_data" : "log_evidence_extract");
    roles.push({ memberId, role: memberRole, stepId, title: track.title, brief, writeRoots: track.writeRoots, primitive, workload });
    return stepId;
  }

  function substantive(track, options = {}) {
    const authorStepId = add(track, options);
    if (!options.boost && !inheritedBoost) return authorStepId;
    const review = builtInTrack("check", `Challenge and retest ${track.title}`, "Verify the current candidate against the original assignment.", "Reproducible independent verdict on the current candidate", "State a plausible failure or alternative and cite the evidence that confirms or rules it out.");
    const challenge = boostReviewBrief(briefFor({ ...track, writeRoots: [] }, context), authorStepId, options.boostRoute ??
      (selected === "boost" ? route : track.writeRoots.length ? "coding" : "investigation"));
    const reviewStepId = add(review, {
      stepId: authorStepId === "candidate" && selected === "boost" ? "candidate-challenge" : `boost-check:${authorStepId}`,
      kind: "challenge", dependsOn: [authorStepId], primitive: true, memberRole: "challenger",
      brief: route === "research" ? challenge + "\n\n" + milestoneChecks.research[0][1] : challenge,
    });
    boostPairs.push({ authorStepId, reviewStepId });
    return reviewStepId;
  }

  function parallel(tracks, milestoneId, deps, integration) {
    const namespace = milestoneId ? `${milestoneId}:` : "";
    const branches = tracks.map(track => {
      const stepId = milestoneId ? `swarm-track:${namespace}${track.id}` : `track-${track.id}`;
      return { track, stepId, output: substantive(track, { stepId, dependsOn: deps, boost: track.mode === "boost" }) };
    });
    // A finished branch can be challenged immediately. Do not make its challenger
    // wait for unrelated work or review that same branch again in the batch.
    const reviewers = branches.filter(item => item.output !== item.stepId).map(item => item.output);
    // A shared test needs one cross-track reviewer. Different verification
    // methods can start independently as soon as their own inputs arrive.
    const batches = new Map();
    for (const branch of branches.filter(item => item.output === item.stepId)) {
      const key = milestoneId ? normalizedQuestion(branch.track.acceptance) : branch.track.workload ?? "shared";
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(branch);
    }
    for (const [group,batch] of [...batches.values()].entries()) {
      const verifier = builtInTrack("verify", "Verify independent contributions",
        `Review ${batch.map(item => item.stepId).join(", ")} using their current board receipt references. Send concrete defects to the original contributor as a counterexample, then recheck their current replacement.`,
        "A cross-check of the assigned tracks and unresolved conflicts", "Replay the decisive checks and check interface or evidence consistency. Cite the exact reviewed steps and versions.");
      reviewers.push(substantive(verifier, { stepId: `swarm-verify:${namespace}${group + 1}`, kind: "review", memberRole: "verifier", dependsOn: batch.map(item => item.output) }));
    }
    const merge = { ...integration, objective: integration.objective +
      "\nUse each current author contribution and its check. Reconcile definitions, budgets and interface versions. Resolve disagreements with the smallest shared test, or state exactly what remains unresolved. Deliver one usable result." };
    return substantive(merge, { stepId: `swarm-integrate${milestoneId ? ":" + milestoneId : ""}`, kind: "synthesis", memberRole: "integrator", dependsOn: reviewers });
  }

  let output;
  if (selected === "boost") {
    const tracks = spec.tracks === undefined ? [] : trackList(spec.tracks, "tracks");
    if (tracks.length > 1) throw new Error("Standalone Boost requires one candidate deliverable");
    const [deliverable, acceptance] = {
      coding: ["A scoped implementation or applicable proposed patch", "Reproduce the initial behavior and run the candidate check through the user entry point."],
      investigation: ["A source-backed explanation and a credible alternative", "Show the observation that separates them and what would disprove the explanation."],
      improvement: ["A usable revision of the original result", "Name the weakest point, show a concrete change and compare both versions on the same user criterion."],
    }[route];
    const candidate = tracks[0] ?? builtInTrack("candidate", "Produce the first candidate", intent.objective,
      deliverable, acceptance, route === "investigation" ? [] : authorizedWriteRoots);
    output = substantive(candidate, { stepId: "candidate", boost: true });
  } else if (selected === "swarm") {
    const tracks = trackList(spec.tracks, "tracks", true);
    const integration = spec.integration ? normalizeTrack(spec.integration, "integration") :
      builtInTrack("integration", "Integrate the verified track results", "Resolve interface or evidence conflicts across the named deliverables and assemble the complete result.",
        "Combined deliverable with source links and outstanding gaps", "Check every assigned track and cite current verifier receipts.");
    output = parallel(tracks, null, [], integration);
  } else if (route === "discovery") {
    for (const stage of discoveryStages(intent, researchTracks)) {
      const firstStep = steps.length;
      const challenging = Boolean(output) && stage.id === "recommendation";
      const upstream = output ? [output] : [];
      for (const track of stage.tracks) {
        const assignment = {
          ...track,
          objective: track.objective + "\nForm your own assessment before consulting any peer's conclusions from this wave." +
            (challenging ? " If a candidate fails, identify a testable improvement or a better mechanism for the underlying question." : ""),
        };
        substantive(assignment, {
          kind: challenging ? "challenge" : "work", memberRole: challenging ? "challenger" : "analyst",
          dependsOn: [...upstream],
        });
      }
      // Give each integrator the original receipts as well as any Boost
      // checks so it can choose the most relevant evidence at current versions.
      output = substantive(stage, {
        kind: "synthesis", memberRole: "integrator", dependsOn: steps.map(step => step.stepId),
      });
      milestones.push({ ...stage, stepIds: steps.slice(firstStep).map(step => step.stepId), exitStepIds: [output] });
    }
  } else {
    const entries = milestoneList(milestonesInput);
    const orchestration = builtInTrack("orchestrator", "Check the milestone execution plan",
      "Check the approved footprint, intended dependency graph, ownership, evidence handoffs and available concurrency. Report missing obligations and suggest versioned changes to the Sentinel. Maintain the board as work proceeds.",
      "An execution and ownership assessment against the approved brief", "Every milestone has a concrete output, an owner and an observable exit check. Explicitly report scope and resource conflicts.");
    // For research, the bound Lead owns plan verification at approval.
    const initial = route === "research" ? [] : [substantive(orchestration, { kind: "milestone", memberRole: "orchestrator" })];
    const finished = new Map();
    for (const entry of entries) {
      const deps = entry.dependsOn.length ? entry.dependsOn.flatMap(dep => finished.get(dep)) : initial;
      const firstStep = steps.length;
      const end = entry.mode === "swarm"
        ? parallel(entry.tracks, entry.id, deps, entry)
        : substantive(entry, { stepId: `milestone-${entry.id}`, ...(entry.serialGroup && { memberId: `writer-${entry.serialGroup}` }),
          kind: "milestone", dependsOn: deps, boost: entry.mode === "boost",
          boostRoute: route === "writing" ? "improvement" : entry.writeRoots.length ? "coding" : "investigation" });
      // A fresh Boost challenge of this exact deliverable already supplies its independent check.
      const reviewed = route === "research" && boostPairs.some(pair => pair.reviewStepId === end);
      const exitStepIds = reviewed ? [end] : milestoneChecks[route].map(([kind, instruction]) => {
        const gate = builtInTrack(kind, `Check ${entry.title} (${kind})`,
          `${instruction} Review the current deliverable: ${entry.deliverable}`,
          `Evidence-linked ${kind} verdict on ${entry.title}`,
          `Evaluate this success condition: ${entry.acceptance}. Record current version and evidence. Send a concrete failed check to the original author.`);
        return substantive(gate, { stepId: `milestone-gate:${entry.id}:${kind}`, kind: "review", memberRole: "verifier", dependsOn: [end] });
      });
      finished.set(entry.id, exitStepIds);
      milestones.push({ ...entry, stepIds: steps.slice(firstStep).map(step => step.stepId), exitStepIds });
    }
    const verdict = builtInTrack("verdict", "Issue the independent route verdict", teamworkChecks[route],
      "A route-specific verdict over all current milestone deliverables", "Cite every current milestone and the check results supporting the verdict. Target any counterexample at its responsible step.");
    output = substantive(verdict, { kind: "review", memberRole: "verifier", dependsOn: [...finished.values()].flat() });
  }

  const final = builtInTrack("lead-check", route === "discovery" ? "Verify the key claim and strongest objection" : selected === "teamwork" ? "Sentinel final acceptance check" : "Lead independent spot-check",
    route === "discovery" ? "Verify the recommendation against the original question and approval. Check its most consequential assumption against the cited evidence. Identify the concrete next step and what a contrary observation would teach."
      : "Compare the current deliverable to the original request and each approved acceptance criterion. Independently replay or corroborate high-impact assertions and direct unresolved failures to the responsible step.",
    "An evidence-linked decision covering every requested outcome",
    comparisonProtocol ? `Submit comparisonEvidence for the approved ${comparisonProtocol.purpose} protocol. Trace every in-scope cell to current evidence and distinguish proposed checks, measured results, and claims beyond the sampled settings.`
      : "Cite checks on current artifact versions, the reviewed findings and unresolved requirements.");
  const finalStepId = add(final, { memberId: "lead", kind: "review", memberRole: "lead", primitive: true, dependsOn: [output] });
  if (new Set(steps.map(step => step.stepId)).size !== steps.length) {
    throw new Error("Named deliverables generate conflicting step IDs. Choose distinct track or milestone names.");
  }
  const requirements = [
    ...list(spec.requirements ?? [], "requirements").map(item => {
      const requirement = {
        requirementId: id(item.id, "requirement id"), description: requireText(item.description, "requirement description"), stepIds: [finalStepId],
      };
      if (item.milestoneId !== undefined) {
        if (!milestones.some(milestone => milestone.id === item.milestoneId)) {
          throw new Error(`Unknown milestone for requirement ${requirement.requirementId}`);
        }
        requirement.milestoneId = item.milestoneId;
      }
      return requirement;
    }),
    ...constraints.map((description, index) => ({ requirementId: `user-constraint-${index + 1}`, description, stepIds: [finalStepId] })),
    ...(approval?.successCriteria ?? []).map((description, index) => ({
      requirementId: `approved-success-${index + 1}`, description, stepIds: [finalStepId],
    })),
  ];
  if (new Set(requirements.map(item => item.requirementId)).size !== requirements.length) throw new Error("Duplicate collaboration requirement ID");
  const maxParallel = spec.maxParallel ?? "auto";
  if (maxParallel !== "auto" && (!Number.isSafeInteger(maxParallel) || maxParallel < 1)) throw new Error("maxParallel must be auto or a positive integer");
  const collaboration = {
    schemaVersion: 1, mode: selected, route, originalPrompt: intent.originalPrompt, objective: intent.objective,
    ...(domain != null && { domain }),
    brief: { objective: intent.objective, constraints, ...(approval && { ...approval }),
      delivery: "inline-unless-requested", requireFinding },
    requestedStrategy: { ...intent.requestedStrategy, maxParallel, ...(requireChecks && { requireChecks: true }) }, milestones,
    ...(comparisonProtocol && { comparisonProtocol }),
    roles: roles.map(({ brief, ...role }) => role), boostPairs, finalStepId,
  };
  const workMode = { boost: "investigate", swarm: "parallel", teamwork: "milestone" }[selected];
  return {
    state: selected === "teamwork" && !approval ? "needs_approval" : "ready", mode: selected, route,
    planningBrief: instructions, roleBriefs: roles, plan: { workMode, steps, requirements, collaboration },
    // Capacity varies between preview, approval, start and each handoff.
    scheduling: {
      plannedMembers: new Set(steps.map(s => s.memberId)).size,
      ...waveCapacity(collaboration.requestedStrategy,
        new Set(steps.filter(s => !s.dependsOn.length && s.memberId !== "lead").map(s => s.memberId)).size,
        0, undefined, spec.hostSlots),
    },
    nextAction: { action: selected === "teamwork" && !approval ? "approve" : "bind_and_start" },
  };
}

export function expandDynamicCollaborationTrack(collaboration, track) {
  if (!collaboration) return { steps: [track], boostPair: null };
  const { boost, ...author } = track;
  const authorStepId = requireText(track.stepId, "track stepId");
  const authorBrief = requireText(track.brief ?? track.description, "track brief");
  author.brief = `Original user request:\n${collaboration.originalPrompt}\n\nAssignment:\n${authorBrief}\n\nApproved constraints:\n${collaboration.brief.constraints.join("\n")}`;
  if (collaboration.brief.requireFinding) author.brief += "\n\n" + researchPriority + "\n" + researchModes[collaboration.mode];
  author.brief += "\n" + deliveryDefault;
  if (collaboration.mode !== "boost" && collaboration.requestedStrategy?.boostScope !== "substantive_tracks" && boost == null) {
    return { steps: [author], boostPair: null };
  }
  const review = object(boost, "Boost reviewer binding");
  const reviewStepId = `boost-check:${authorStepId}`;
  const reviewerMemberId = requireText(review.reviewerMemberId, "boost.reviewerMemberId");
  if (reviewerMemberId === author.memberId) throw new Error("Boost challenger requires a different member from the author");
  return {
    steps: [author, {
      stepId: reviewStepId, memberId: reviewerMemberId, ...(review.reviewerTaskId && { taskId: review.reviewerTaskId }),
      kind: "challenge", dependsOn: [authorStepId], writeRoots: [],
      description: `Challenge and retest ${authorStepId}`, brief: boostReviewBrief(author.brief, authorStepId, author.writeRoots?.length ? "coding" : "investigation"),
    }],
    boostPair: { authorStepId, reviewStepId },
  };
}
