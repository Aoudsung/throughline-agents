import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { needsCodexDiscovery } from "../domain/dispatch-planner.mjs";
import { requestEffort, queryCodexModel, routerRevision, specifiedDecision } from "./router-client.mjs";
import {
  BridgeUserError,
  REASONS,
  canonicalModelIdentity,
  isGeminiModelOrProvider,
  sha256Hex,
} from "../domain/model.mjs";

/**
 * Dynamically locate `@earendil-works/pi-ai` SDK root across env overrides or `~/.pi/agent/install/releases`.
 */
export function resolvePiPackageRoot() {
  const explicit = [process.env.PI_PACKAGE_ROOT, process.env.PI_SDK_ROOT].filter(Boolean);
  for (const root of explicit) {
    if (fs.existsSync(path.join(root, "node_modules"))) return root;
  }
  const releasesDir = path.join(os.homedir(), ".pi", "agent", "install", "releases");
  try {
    if (fs.existsSync(releasesDir)) {
      const dirs = fs
        .readdirSync(releasesDir)
        .filter((d) => fs.existsSync(path.join(releasesDir, d, "node_modules", "@earendil-works", "pi-ai")))
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
      if (dirs.length > 0) {
        return path.join(releasesDir, dirs[0]);
      }
    }
  } catch {
    // ignore
  }
  return null;
}

async function queryPiSupportedEfforts({ model, provider = null, policy = null }) {
  const sdkRoot = resolvePiPackageRoot();
  if (sdkRoot) {
    try {
      const runtimeModUrl = pathToFileURL(
        path.join(sdkRoot, "node_modules", "@earendil-works", "pi-coding-agent", "dist", "core", "model-runtime.js")
      ).href;
      const modelsModUrl = pathToFileURL(
        path.join(sdkRoot, "node_modules", "@earendil-works", "pi-ai", "dist", "models.js")
      ).href;
      const [{ ModelRuntime }, { getSupportedThinkingLevels }] = await Promise.all([
        import(runtimeModUrl),
        import(modelsModUrl),
      ]);
      const runtime = await ModelRuntime.create({
        allowModelNetwork: false,
      });
      const catalogProvider = provider || "magpie";
      const modCandidates = [
        model,
        `auto/${model}`,
        model.replace(/^auto\//, ""),
      ];
      for (const m of modCandidates) {
        const phys = runtime.getPhysicalModel?.(catalogProvider, m);
        if (phys) {
          const levels = (getSupportedThinkingLevels?.(phys) || []).filter(
            (v) => v && v !== "auto"
          );
          if (levels.length > 0) return levels;
        }
      }
    } catch {
      // fall through to deterministic error if catalog lookup fails
    }
  }
  if (process.env.AGENT_BRIDGE_OFFLINE_TEST === "1" && !sdkRoot) {
    const declared = policy?.supportedEffortsByModel?.[canonicalModelIdentity(model)];
    if (Array.isArray(declared) && declared.length > 0) {
      return declared.filter((e) => e !== "auto");
    }
    const canon = canonicalModelIdentity(model);
    if (/deepseek-v4\.1-flash|kimi-3\.1-pro|gemini-4-(?:carbon|argon)/.test(canon)) {
      return ["minimal", "low", "medium", "high"];
    }
  }
  throw new BridgeUserError(
    REASONS.EFFORT_JUDGE_UNAVAILABLE,
    `No supported thinking levels discovered for PI model '${model}'.`
  );
}

async function queryCatalog(options) {
  try { return await queryCodexModel(options); }
  catch (error) { throw new BridgeUserError(REASONS.EFFORT_JUDGE_UNAVAILABLE, error.message); }
}

export async function getCodexDefault(cwd, action) {
  return (await queryCatalog({ cwd, defaultModel: action || "exec" })).model;
}

export async function withCodexDiscovery(request, context, query = queryCatalog) {
  if (!needsCodexDiscovery(request, context.policy)) return context;
  const model = request.explicitModel;
  const { supportedEfforts, automaticEfforts } = await query({
    cwd: request.cwd, targetModel: model, visibleOnly: true,
  });
  return { ...context, liveCodexModel: { model, supportedEfforts, automaticEfforts } };
}

/**
 * Determine supported effort tiers and judge minimal sufficient reasoning effort via
 * task-scoped cache + read-only `gpt-6-luna (low)`.
 * Honors `bridgeDb.admitExecution()`, validates permissions/catalog, and never silently falls back on error.
 */
export async function judgeTaskEffort({
  bridgeDb = null,
  objective,
  contextSummary = "",
  targetModel,
  selectedChannel = "codex",
  provider = null,
  policy = null,
  taskKey = null,
  explicitEffort = null,
  fixedEffort = null,
  cwd = process.cwd(),
  catalogProvider = null,
  judgeRunner = null,
  liveCodexModel = null,
} = {}) {
  if (!targetModel) {
    throw new BridgeUserError(
      REASONS.EFFORT_JUDGE_UNAVAILABLE,
      "targetModel is required for effort judgment."
    );
  }
  const canonModel = canonicalModelIdentity(targetModel, policy?.modelAliases || null);
  if (selectedChannel === "pi") selectedChannel = "pi_task_explicit";
  // Enforce bridge pause & readiness admission BEFORE any catalog/judge call
  if (bridgeDb) {
    bridgeDb.admitExecution();
  }

  if (
    ["pi", "pi_pinned", "pi_task_explicit"].includes(selectedChannel) &&
    isGeminiModelOrProvider(targetModel, provider, policy?.modelAliases)
  ) {
    throw new BridgeUserError(
      REASONS.MODEL_CHANNEL_MISMATCH,
      `PI Gemini channel ('${selectedChannel}') is disabled on this machine; judge/dispatch Gemini model '${targetModel}' on 'antigravity'.`
    );
  }

  let immediate;
  try {
    immediate = specifiedDecision({model:canonModel, channel:selectedChannel, effort:explicitEffort, fixed:fixedEffort});
  } catch (error) { throw new BridgeUserError(REASONS.EFFORT_JUDGE_UNAVAILABLE, error.message); }
  if (immediate && immediate.source !== "explicit_user") return { ...immediate, cached:false };
  let allowedEfforts;
  if (typeof catalogProvider === "function") {
    allowedEfforts = await catalogProvider({ targetModel, selectedChannel, provider, policy });
  } else if (selectedChannel === "codex" && liveCodexModel?.model === targetModel) {
    allowedEfforts = explicitEffort ? liveCodexModel.supportedEfforts : liveCodexModel.automaticEfforts ?? liveCodexModel.supportedEfforts;
  } else if (selectedChannel === "antigravity" || selectedChannel === "claude-code") {
    allowedEfforts =
      policy?.supportedEffortsByModel?.[targetModel] || policy?.supportedEffortsByModel?.[canonModel] ||
      (selectedChannel === "antigravity" ? ["low", "medium", "high", "xhigh"] : ["low", "medium", "high", "xhigh", "max"]);
  } else if (["pi_pinned", "pi_task_explicit"].includes(selectedChannel)) {
    allowedEfforts = await queryPiSupportedEfforts({ model: targetModel, provider, policy });
  } else {
    const res = await queryCatalog({ cwd, targetModel });
    allowedEfforts = explicitEffort ? res.supportedEfforts : res.automaticEfforts;
  }

  allowedEfforts = (Array.isArray(allowedEfforts) ? allowedEfforts : []).filter(
    (v) => typeof v === "string" && v && v !== "auto" &&
      (explicitEffort || !["persistent", "ultra", "disabled"].includes(v))
  );
  if (!explicitEffort) {
    const declared = policy?.supportedEffortsByModel?.[targetModel] ?? policy?.supportedEffortsByModel?.[canonModel];
    const matching = Object.values(policy?.effortRoutingPolicy || {}).filter(
      rule => rule?.models?.includes(targetModel) && Array.isArray(rule.thinkingEffort)
    );
    const projectLevels = matching.flatMap(rule => rule.thinkingEffort);
    allowedEfforts = allowedEfforts.filter(level =>
      ["minimal", "low", "medium", "high", "xhigh", "max"].includes(level) &&
      (!Array.isArray(declared) || declared.includes(level)) &&
      (!matching.length || projectLevels.includes(level))
    );
  }
  if (allowedEfforts.length === 0) {
    throw new BridgeUserError(
      REASONS.EFFORT_JUDGE_UNAVAILABLE,
      `No valid supported efforts returned for '${targetModel}'.`
    );
  }

  if (explicitEffort) {
    if (!allowedEfforts.includes(explicitEffort)) {
      throw new BridgeUserError(
        REASONS.EFFORT_JUDGE_UNAVAILABLE,
        `Explicit effort '${explicitEffort}' unsupported by '${targetModel}'. Available: [${allowedEfforts.join(", ")}].`
      );
    }
    return { ...immediate, supportedEfforts: allowedEfforts, cached: false };
  }

  const cacheKey = sha256Hex(JSON.stringify([
    "task-effort-v3", path.resolve(cwd), taskKey, objective, contextSummary, canonModel,
    selectedChannel, provider, policy?.protocolEpoch, allowedEfforts,
    judgeRunner ? "fixture" : routerRevision(),
  ])).slice(0, 24);
  const fullCacheKey = `effort_cache:${cacheKey}`;
  if (bridgeDb) {
    const cachedCtx = bridgeDb.getContext(fullCacheKey);
    let cachedVal = null;
    if (cachedCtx?.value) {
      try {
        cachedVal =
          typeof cachedCtx.value === "string"
            ? JSON.parse(cachedCtx.value)
            : cachedCtx.value;
      } catch {
        cachedVal = null;
      }
    }
    if (
      cachedVal &&
      typeof cachedVal.effort === "string" &&
      allowedEfforts.includes(cachedVal.effort)
    ) {
      return {
        effort: cachedVal.effort,
        source: "task_cache",
        reason: cachedVal.reason || "Reused task-scoped Luna effort judgment.",
        supportedEfforts: allowedEfforts,
        cached: true,
        cacheKey,
      };
    }
  }

  let parsed;
  if (typeof judgeRunner === "function") {
    parsed = await judgeRunner({
      targetModel,
      allowedEfforts,
      objective,
      contextSummary,
      cwd,
    });
  } else {
    try {
      parsed = await requestEffort({cwd, model:targetModel, task:objective, context:contextSummary,
        channel:selectedChannel, allowedEfforts});
    } catch (error) { throw new BridgeUserError(REASONS.EFFORT_JUDGE_UNAVAILABLE, error.message); }
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    !allowedEfforts.includes(parsed.effort) ||
    typeof parsed.reason !== "string" ||
    !parsed.reason.trim()
  ) {
    throw new BridgeUserError(
      REASONS.EFFORT_JUDGE_UNAVAILABLE,
      `Invalid Luna effort judgment output for '${targetModel}'. Silent default substitution is forbidden.`
    );
  }

  const finalResult = {
    effort: parsed.effort,
    source: "luna_judge",
    reason: parsed.reason.trim(),
    supportedEfforts: allowedEfforts,
    cached: false,
    cacheKey,
  };

  if (bridgeDb) {
    bridgeDb.setContext({
      key: fullCacheKey,
      value: {
        effort: finalResult.effort,
        reason: finalResult.reason,
        targetModel,
        canonicalModel: canonModel,
        taskKey: taskKey || null,
        cachedAt: new Date().toISOString(),
      },
      contentType: "application/json",
      description: `Task-scoped Luna effort judgment cache for ${targetModel}`,
      updatedBy: "codex",
    });
  }

  return finalResult;
}
