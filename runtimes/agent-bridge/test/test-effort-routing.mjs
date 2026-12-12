import test from "node:test";
import assert from "node:assert/strict";
import { judgeTaskEffort, withCodexDiscovery } from "../src/core/effort-judge.mjs";
import { buildDispatchPlan } from "../src/domain/dispatch-planner.mjs";

const request = { explicitChannel: "codex", explicitModel: "gpt-42.7-astra", objective: "Count two entries" };
const tiers = ["low", "medium", "high", "xhigh", "max", "ultra", "persistent"];

test("future visible Codex releases work without modifying the role defaults", async () => {
  const context = await withCodexDiscovery(request, {}, async query => {
    assert.equal(query.targetModel, request.explicitModel);
    assert.equal(query.visibleOnly, true);
    return { supportedEfforts: tiers };
  });
  const plan = buildDispatchPlan(request, context, { effort: "low", source: "luna_judge" });
  assert.deepEqual(plan.spawnArgs, {
    model: request.explicitModel, reasoning_effort: "low", fork_turns: "none",
  });
  assert.throws(() => buildDispatchPlan(request, {}), /outside the authorized/);
  assert.throws(() => buildDispatchPlan({ ...request, explicitModel: "gpt-42.8-astra" }, context), /outside the authorized/);
  assert.equal(buildDispatchPlan({ workload: "coupled_core_impl", explicitChannel: "codex" }, context).selectedModel,
    buildDispatchPlan({ workload: "coupled_core_impl", explicitChannel: "codex" }).selectedModel);
});

test("account discovery cannot widen a project catalog, role list or channel", async () => {
  for (const policy of [
    { modelCatalog: { "gpt-6.2-sol": { channels: ["codex"], capabilities: [] } } },
    { forbiddenExecutorModels: [request.explicitModel] },
    { effortRoutingPolicy: { core: { models: ["gpt-6.2-sol"], thinkingEffort: ["high"] } } },
  ]) {
    const ctx = await withCodexDiscovery(request, { policy }, () => assert.fail("unexpected lookup"));
    assert.throws(() => buildDispatchPlan(request, ctx), /outside the authorized/);
  }
  for (const req of [{ ...request, explicitChannel: "pi_task_explicit" },
    { ...request, explicitModel: "external/gpt-42.7-astra" }]) {
    await withCodexDiscovery(req, {}, () => assert.fail("invalid channel lookup"));
  }
  await assert.rejects(withCodexDiscovery(request, {}, async () => { throw Error("hidden"); }), /hidden/);
});

test("explicit effort wins, Astra uses ordinary levels and context invalidates old judgments", async () => {
  const cache = new Map();
  let calls = 0;
  const params = {
    bridgeDb: {
      admitExecution() {},
      setContext(entry) { cache.set(entry.key, entry); },
      getContext(key) { return cache.get(key); },
    },
    targetModel: request.explicitModel,
    taskKey: "same",
    objective: "Continue.",
    catalogProvider: async () => tiers,
    judgeRunner: async ({ allowedEfforts, contextSummary }) => {
      calls++;
      assert.deepEqual(allowedEfforts, tiers.slice(0, 5));
      return { effort: contextSummary ? "xhigh" : "low", reason: "Synthetic case" };
    },
  };
  assert.equal((await judgeTaskEffort({ ...params, explicitEffort: "medium" })).effort, "medium");
  assert.equal(calls, 0);
  assert.equal((await judgeTaskEffort(params)).effort, "low");
  assert.equal((await judgeTaskEffort(params)).cached, true);
  assert.equal((await judgeTaskEffort({ ...params, contextSummary: "Prove the remaining invariants." })).effort, "xhigh");
  assert.equal((await judgeTaskEffort({ ...params, cwd: "/another-project" })).cached, false);
  assert.equal((await judgeTaskEffort({ ...params, objective: "Different task." })).cached, false);
  assert.equal(calls, 4);
});

test("project-specific levels and model capabilities intersect", async () => {
  const result = await judgeTaskEffort({
    targetModel: "gpt-6.2-astra", objective: "Audit",
    policy: { effortRoutingPolicy: { audit: { models: ["gpt-6.2-astra"], thinkingEffort: ["high", "xhigh"] } } },
    catalogProvider: async () => tiers,
    judgeRunner: async ({ allowedEfforts }) => {
      assert.deepEqual(allowedEfforts, ["high","xhigh"]);
      return { effort: "high", reason: "Audit" };
    },
  });
  assert.equal(result.effort, "high");
});
