#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import process from "node:process";
import { McpStdioServer, detectCallerAgent } from "../core/mcp-server.mjs";
import { BridgeDatabase } from "../core/bridge-db.mjs";
import { childPrompt, isEffortOverride, resolveDispatchEffort } from "../core/dispatch-effort.mjs";
import { registerBridgeTools, READ_ONLY_ANNOTATIONS } from "../core/bridge-tools.mjs";
import {
  resolveBinary,
  runCommand,
} from "../core/process-runner.mjs";
import {
  buildCodexExecCliArgs,
  verifyModelMatch,
  classifyExecutionError,
  checkExecutionReadiness,
  captureWorkRunExecution,
  nativeWorkRunCompletion,
} from "../core/preflight.mjs";
import {
  launchDetachedCliExecution,
  parseCodexOutput,
} from "../core/async-cli-worker.mjs";

const server = new McpStdioServer({
  name: "codex-mcp",
  version: "1.0.0",
  instructions:
    "MCP server for communicating with OpenAI Codex CLI (`codex exec`, `codex exec resume`, `codex exec fork`, `codex review`) with explicit task/session/model bindings and reported identity evidence, structured patch delivery, and bidirectional messaging.",
});

const bridgeDb = new BridgeDatabase();
server.executionAdmission = {
  names: new Set(["codex_exec", "codex_resume", "codex_fork", "codex_review", "pi_exec", "bridge_plan_dispatch"]),
  admit: () => bridgeDb.admitExecution(),
};
const defaultCaller = detectCallerAgent(process.env, "antigravity");
const effortLevels = ["low", "medium", "high", "xhigh", "max", "ultra"];

function isBlindIsolatedTask(taskRecord, execution = null) {
  if (execution?.independentPacket) return true;
  if (!taskRecord) return false;
  return (
    taskRecord.metadata?.isolationProfile === "blind" ||
    ["blind_review", "blind_analysis"].includes(taskRecord.metadata?.taskKind) ||
    Boolean(taskRecord.metadata?.workRunBinding?.independent)
  );
}

function withoutRoutingOverrides(configOverrides, model) {
  return (configOverrides || []).filter(value =>
    !isEffortOverride(value) && (!model || !/^\s*(["']?)model\1\s*=/.test(value))
  );
}

// =============================================================================
// Tool 1: codex_exec
// =============================================================================
server.registerTool(
  {
    name: "codex_exec",
    description:
      "Run Codex CLI (`codex exec`) non-interactively with explicit model, effort, and task binding.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        prompt: {
          type: "string",
          description: "Task instructions or prompt to send to Codex.",
        },
        taskId: {
          type: "string",
          description: "Optional existing task ID to bind/continue without creating a duplicate task.",
        },
        sessionId: {
          type: "string",
          description: "Optional existing Codex session/thread UUID to resume for prompt-cache reuse.",
        },
        reuseWarmSession: {
          type: "boolean",
          description: "Reuse an idle warm Codex session in the same cwd/model within the 5-minute cache TTL (blocked on blind tasks).",
        },
        waitForCompletion: {
          type: "boolean",
          description: "If false, launch detached async execution and return immediately to preserve caller prompt cache (default: true).",
        },
        remoteUrl: {
          type: "string",
          description: "Optional persistent Codex app-server URL (`--remote <ADDR>`).",
        },
        cwd: {
          type: "string",
          description: "Working directory for Codex (`-C, --cd`). Defaults to current workspace.",
        },
        model: {
          type: "string",
          description: "Explicit model ID (`-m, --model`, e.g. 'synthetic-model').",
        },
        requiredModel: {
          type: "string",
          description: "Strict required model ID. Fails if runtime metadata reports a different model.",
        },
        sandbox: {
          type: "string",
          enum: ["read-only", "workspace-write", "danger-full-access"],
          description: "Sandbox policy (`-s, --sandbox`, default: 'workspace-write').",
        },
        approveForMe: {
          type: "boolean",
          description: "Pass `--approve-for-me` to route approval requests automatically within workspace-write sandbox.",
        },
        ephemeral: {
          type: "boolean",
          description: "Run without persisting session files to disk (`--ephemeral`).",
        },
        skipGitRepoCheck: {
          type: "boolean",
          description: "Allow running outside a Git repository (`--skip-git-repo-check`, default: true).",
        },
        images: {
          type: "array",
          items: { type: "string" },
          description: "Optional file paths of images to attach (`-i`).",
        },
        effort: { type: "string", enum: effortLevels, description: "Reasoning effort for this invocation." },
        configOverrides: {
          type: "array",
          items: { type: "string" },
          description: "Optional `-c key=value` overrides.",
        },
        completeTaskOnExit: {
          type: "boolean",
          description: "Whether to mark the bound task as 'completed' immediately when CLI exits (default: false; RC0 alone does not establish completion).",
        },
        evidenceRefs: { type: "array", items: { type: "string" }, description: "Evidence references for a completed work run step." },
        timeoutMs: {
          type: "number",
          description: "Execution timeout in milliseconds (default: 300000).",
        },
      },
      required: ["prompt"],
    },
  },
  async (args) => {
    const codexBin = resolveBinary("codex", "CODEX_BIN");
    const original = args.taskId ? bridgeDb.getTaskById(args.taskId) : null;
    const execution = captureWorkRunExecution(bridgeDb.engine, original, "codex-cli");
    const cwd = args.cwd || original?.cwd || process.cwd();
    const requestedModel = args.model || args.requiredModel || null;
    const requiredModel = args.requiredModel || args.model || null;
    const customAliases = bridgeDb.getCollaboratorPolicy(cwd)?.modelAliases || null;
    if (args.requiredModel && args.model && !verifyModelMatch(args.requiredModel, args.model, "cli_flag", { customAliases }).ok) throw new Error("Requested model conflicts with requiredModel");

    const taskSpec = {
      taskId: args.taskId || null,
      fromAgent: defaultCaller,
      assignedTo: "codex",
      title: `codex_exec: ${args.prompt.slice(0, 60)}`,
      prompt: args.prompt,
      cwd: args.cwd || original?.cwd || cwd,
      permissions: original?.permissions || {},
      requiredModel,
      metadata: { mode: "cli_exec", model: requestedModel || original?.required_model || null },
    };
    const existingTask = original ? bridgeDb.createTask(taskSpec) : null;

    const readiness = checkExecutionReadiness(existingTask, "codex-cli", cwd);
    if (!readiness.ok) {
      const failedTask = existingTask || bridgeDb.createTask(taskSpec);
      return bridgeDb.engine.recordDispatchFailure(failedTask.id, readiness);
    }
    if (readiness.deliveryMode !== "direct" && args.sandbox && args.sandbox !== "read-only") throw new Error("Sandbox conflicts with the task delivery mode");

    if (codexBin && args.reuseWarmSession && isBlindIsolatedTask(existingTask, execution)) {
      throw new Error("Warm session reuse is prohibited on blind-isolated or independent tasks.");
    }
    const boundSessionId = existingTask?.bound_conversation_id;
    const sameTaskResume = Boolean(boundSessionId && (!args.sessionId || args.sessionId === boundSessionId));
    const savedPrefix = sameTaskResume ? existingTask.metadata?.sessionPrefixContract?.codex : null;
    const prefix = savedPrefix && (!savedPrefix.sessionId || savedPrefix.sessionId === boundSessionId) ? savedPrefix : null;
    const effortRouting = await resolveDispatchEffort({
      bridgeDb, target: "codex", model: requestedModel, cwd, args: { ...args, ...execution?.workRun }, task: existingTask,
      action: sameTaskResume ? "resume" : "exec", prompt: args.prompt, prefix,
    });
    bridgeDb.admitExecution();
    const effectiveModel = requestedModel || effortRouting.model || existingTask?.required_model || null;
    const taskRecord = existingTask || bridgeDb.createTask({
      ...taskSpec,
      metadata: {
        ...taskSpec.metadata,
        ...(!codexBin ? { requestedEffortRouting: effortRouting } : {}),
      },
    });
    if (!codexBin) {
      return {
        ok: false,
        queuedInBridge: true,
        effortRouting,
        effortApplied: false,
        taskId: taskRecord.id,
        binding: taskRecord.binding,
        error:
          "Codex CLI binary ('codex') was not found on PATH or CODEX_BIN. The task has been queued in the shared bridge for an active Codex session.",
      };
    }

    const attemptId = `attempt-${crypto.randomUUID().slice(0, 12)}`;
    const warmHit =
      !args.sessionId && !taskRecord.bound_conversation_id && args.reuseWarmSession
        ? bridgeDb.findWarmReusableSession({
            agent: "codex",
            cwd,
            model: effectiveModel,
            excludeTaskId: taskRecord.id,
            reserveForTaskId: taskRecord.id,
            attemptId,
            customAliases,
          })
        : null;
    const resumeSessionId =
      args.sessionId || taskRecord.bound_conversation_id || warmHit?.sessionId || null;
    const existingPrefix = resumeSessionId
      ? bridgeDb.resolveSessionPrefixContract({
          taskId: taskRecord.id,
          agent: "codex",
          sessionId: resumeSessionId,
        }) || warmHit?.prefixContract || null
      : null;

    const effectiveSandbox =
      readiness.deliveryMode !== "direct"
        ? "read-only"
        : args.sandbox || existingPrefix?.sandbox || "workspace-write";
    const effectiveEffort = effortRouting.effort;
    const effectiveConfigOverrides = withoutRoutingOverrides(args.configOverrides ?? existingPrefix?.configOverrides, effectiveModel);
    const effectiveSkipGit =
      args.skipGitRepoCheck !== undefined
        ? args.skipGitRepoCheck
        : existingPrefix?.skipGitRepoCheck ?? true;
    const effectiveRemoteUrl =
      args.remoteUrl ||
      existingPrefix?.remoteUrl ||
      (process.env.BRIDGE_CODEX_APP_SERVER_URL &&
      /^wss?:\/\//.test(process.env.BRIDGE_CODEX_APP_SERVER_URL)
        ? process.env.BRIDGE_CODEX_APP_SERVER_URL
        : null);

    const prefixContract = {
      model: effectiveModel,
      sandbox: effectiveSandbox,
      effort: effectiveEffort,
      effortRouting,
      configOverrides: effectiveConfigOverrides,
      skipGitRepoCheck: effectiveSkipGit !== false,
      remoteUrl: effectiveRemoteUrl,
    };

    bridgeDb.claimTask({
      taskId: taskRecord.id,
      agent: "codex",
      conversationId: resumeSessionId,
      model: effectiveModel,
    });
    bridgeDb.recordSessionPrefixContract({
      taskId: taskRecord.id,
      agent: "codex",
      sessionId: resumeSessionId,
      contract: prefixContract,
    });

    const tmpLastMsgFile = path.join(
      os.tmpdir(),
      `codex-last-msg-${crypto.randomUUID()}.txt`
    );

    const cliArgs = buildCodexExecCliArgs({
      isResume: Boolean(resumeSessionId),
      sessionId: resumeSessionId,
      tmpLastMsgFile,
      cwd: args.cwd ? cwd : null,
      model: effectiveModel,
      sandbox: effectiveSandbox,
      approveForMe: Boolean(args.approveForMe),
      ephemeral: Boolean(args.ephemeral),
      skipGitRepoCheck: effectiveSkipGit,
      images: args.images || [],
      effort: effectiveEffort,
      configOverrides: effectiveConfigOverrides,
      remoteUrl: effectiveRemoteUrl,
    });

    const cacheReuse = {
      resumed: Boolean(resumeSessionId),
      reusedWarmSession: Boolean(warmHit?.sessionId),
      sessionId: resumeSessionId,
      ...(warmHit ? { idleMs: warmHit.ageMs } : {}),
    };

    if (args.waitForCompletion === false && !execution) {
      const dispatched = launchDetachedCliExecution({
        dbPath: bridgeDb.dbPath,
        agent: "codex",
        callerAgent: defaultCaller,
        taskId: taskRecord.id,
        attemptId,
        command: codexBin,
        cliArgs,
        cwd,
        stdinText: childPrompt(args.prompt),
        prompt: args.prompt,
        timeoutMs: args.timeoutMs || 300_000,
        tmpLastMsgFile,
        resumeSessionId,
        requiredModel,
        effectiveModel,
        customAliases,
        completeTaskOnExit: Boolean(args.completeTaskOnExit),
        prefixContract,
        effortRouting,
        binding: taskRecord.binding,
        cacheReuse,
      });
      return { ...dispatched, effortRouting };
    }

    try {
      const execResult = await runCommand({
        command: codexBin,
        args: cliArgs,
        cwd,
        stdinText: childPrompt(args.prompt),
        timeoutMs: args.timeoutMs || 300_000,
      });

      const parsed = parseCodexOutput(execResult.stdout, tmpLastMsgFile);
      const reportedModel = parsed.actualModel || null;
      const effectiveSessionId = parsed.sessionId || resumeSessionId;

      if (execResult.ok) {
        if (requiredModel && parsed.actualModel) {
          const modelCheck = verifyModelMatch(
            requiredModel,
            parsed.actualModel,
            parsed.modelVerifiedBy,
            { customAliases }
          );
          if (!modelCheck.ok) {
            return {
              ok: false,
              fatal: true,
              agent: "codex",
              errorCode: modelCheck.code,
              error: modelCheck.error,
              taskId: taskRecord.id,
              sessionId: effectiveSessionId,
            };
          }
        }

        bridgeDb.verifyAndBindTask({
          taskId: taskRecord.id,
          actualModel: reportedModel,
          actualEffort: parsed.actualEffort,
          effortEvidence: "cli_event",
          conversationId: effectiveSessionId,
          modelSource: parsed.modelVerifiedBy || "cli_flag",
          strictModel: false,
        });
        bridgeDb.recordSessionPrefixContract({
          taskId: taskRecord.id,
          agent: "codex",
          sessionId: effectiveSessionId,
          contract: prefixContract,
        });

        const shouldComplete =
          args.completeTaskOnExit !== undefined
            ? Boolean(args.completeTaskOnExit)
            : false;

        const finalTask = shouldComplete
          ? bridgeDb.completeTask({
              taskId: taskRecord.id,
              status: "completed",
              result: parsed.response,
              sessionId: effectiveSessionId,
              model: reportedModel,
              ...nativeWorkRunCompletion(execution, "codex", effectiveSessionId, args.evidenceRefs),
            })
          : bridgeDb.updateTaskPhase({
              taskId: taskRecord.id,
              phase: bridgeDb.getTaskById(taskRecord.id).delivery_version > 0 ? "awaiting_validation" : "cli_turn_ended",
              result: parsed.response,
            });

        bridgeDb.recordSession({
          agent: "codex",
          externalSessionId: effectiveSessionId,
          model: reportedModel || effectiveModel || null,
          cwd,
          lastPrompt: args.prompt,
          lastResponse: parsed.response,
        });

        return {
          ok: true,
          agent: "codex",
          effortRouting,
          ...(parsed.actualEffort && { actualEffort: parsed.actualEffort, effortEvidence: "cli_event" }),
          sessionId: effectiveSessionId,
          taskId: taskRecord.id,
          binding: finalTask.binding,
          ...(execution && shouldComplete ? { workRunReceipt: finalTask } : {}),
          taskPhase: {
            phase: finalTask.phase,
            phaseLabel: finalTask.phase_label,
          },
          response: parsed.response,
          ...(parsed.cacheUsage ? { usage: parsed.cacheUsage } : {}),
          cacheReuse: { ...cacheReuse, sessionId: effectiveSessionId },
          exitCode: execResult.exitCode,
          timedOut: execResult.timedOut,
          durationMs: execResult.durationMs,
          stderr: execResult.stderr || undefined,
        };
      } else {
        const errClass = classifyExecutionError(
          execResult.stderr || execResult.error || "",
          execResult.stdout || ""
        );
        const updated = bridgeDb.updateTaskPhase({
          taskId: taskRecord.id,
          phase: "awaiting_revision",
          error: errClass.message,
        });

        return {
          ok: false,
          agent: "codex",
          sessionId: parsed.sessionId,
          taskId: taskRecord.id,
          errorCode: errClass.category,
          retryable: errClass.retryable,
          errorClassification: errClass,
          binding: updated.binding,
          taskPhase: {
            phase: updated.phase,
            phaseLabel: updated.phase_label,
          },
          response: parsed.response,
          exitCode: execResult.exitCode,
          timedOut: execResult.timedOut,
          durationMs: execResult.durationMs,
          stderr: execResult.stderr || undefined,
        };
      }
    } finally {
      bridgeDb.clearTaskInFlightSession({ taskId: taskRecord.id, attemptId });
      try {
        if (fs.existsSync(tmpLastMsgFile)) fs.unlinkSync(tmpLastMsgFile);
      } catch {
        // ignore
      }
    }
  }
);

// =============================================================================
// Tool 2: codex_resume
// =============================================================================
server.registerTool(
  {
    name: "codex_resume",
    description:
      "Resume a previous Codex conversation session (`codex exec resume`) by session ID or `--last` for multi-turn dialogue.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        prompt: {
          type: "string",
          description: "Follow-up prompt to send to the resumed Codex session.",
        },
        sessionId: {
          type: "string",
          description: "Session/thread UUID to resume. If omitted, resumes the most recent session (`--last`).",
        },
        taskId: {
          type: "string",
          description: "Optional bound task ID.",
        },
        cwd: {
          type: "string",
          description: "Working directory.",
        },
        model: {
          type: "string",
          description: "Optional model override.",
        },
        sandbox: {
          type: "string",
          enum: ["read-only", "workspace-write", "danger-full-access"],
          description: "Optional sandbox policy (`-c sandbox_mode=...`); defaults to the session's initial sandbox.",
        },
        effort: {
          type: "string",
          enum: effortLevels,
          description: "Optional reasoning effort for the resumed turn.",
        },
        configOverrides: {
          type: "array",
          items: { type: "string" },
          description: "Optional `-c key=value` overrides; defaults to the session's initial overrides.",
        },
        remoteUrl: {
          type: "string",
          description: "Optional persistent Codex app-server URL (`--remote <ADDR>`).",
        },
        skipGitRepoCheck: {
          type: "boolean",
          description: "Allow running outside a Git repository (default: true).",
        },
        timeoutMs: {
          type: "number",
          description: "Timeout in milliseconds (default: 300000).",
        },
      },
      required: ["prompt"],
    },
  },
  async (args) => {
    const codexBin = resolveBinary("codex", "CODEX_BIN");
    if (!codexBin) {
      throw new Error("Codex CLI binary ('codex') not found.");
    }

    const boundTask = args.taskId ? bridgeDb.getTaskById(args.taskId) : null;
    if (args.taskId && !boundTask) throw new Error("Task not found");
    const execution = captureWorkRunExecution(bridgeDb.engine, boundTask, "codex-cli resume");
    if (boundTask) {
      bridgeDb.createTask({ taskId: args.taskId, assignedTo: "codex", requiredModel: args.model, cwd: args.cwd });
      if (!boundTask.bound_conversation_id || (args.sessionId && args.sessionId !== boundTask.bound_conversation_id)) throw new Error("Resume session binding mismatch or missing identity");
    }
    const cwd = args.cwd || boundTask?.cwd || process.cwd();
    const readiness = checkExecutionReadiness(boundTask, "codex-cli", cwd);
    if (!readiness.ok) return bridgeDb.engine.recordDispatchFailure(readiness.taskId, readiness);

    const targetSessionId =
      args.sessionId ||
      (args.taskId
        ? bridgeDb.getTaskById(args.taskId)?.bound_conversation_id
        : null) ||
      bridgeDb.getLatestSession("codex")?.external_session_id ||
      null;

    const existingPrefix = bridgeDb.resolveSessionPrefixContract({
      taskId: args.taskId || null,
      agent: "codex",
      sessionId: targetSessionId,
    });
    const savedPrefix = boundTask ? boundTask.metadata?.sessionPrefixContract?.codex : existingPrefix;
    const prefix = savedPrefix && (!savedPrefix.sessionId || savedPrefix.sessionId === targetSessionId) ? savedPrefix : null;
    const effortRouting = await resolveDispatchEffort({
      bridgeDb, target: "codex", model: args.model || null, cwd, args: { ...args, ...execution?.workRun }, task: boundTask,
      action: "resume", prompt: args.prompt, prefix,
    });
    bridgeDb.admitExecution();
    const effectiveModel =
      args.model || effortRouting.model || boundTask?.required_model || existingPrefix?.model || null;
    const effectiveSandbox =
      readiness.deliveryMode !== "direct"
        ? "read-only"
        : args.sandbox || existingPrefix?.sandbox || null;
    const effectiveEffort = effortRouting.effort;
    const effectiveConfigOverrides = withoutRoutingOverrides(args.configOverrides ?? existingPrefix?.configOverrides, effectiveModel);
    const effectiveRemoteUrl =
      args.remoteUrl ||
      existingPrefix?.remoteUrl ||
      (process.env.BRIDGE_CODEX_APP_SERVER_URL &&
      /^wss?:\/\//.test(process.env.BRIDGE_CODEX_APP_SERVER_URL)
        ? process.env.BRIDGE_CODEX_APP_SERVER_URL
        : null);
    const effectiveSkipGit =
      args.skipGitRepoCheck !== undefined
        ? args.skipGitRepoCheck
        : existingPrefix?.skipGitRepoCheck ?? true;

    const tmpLastMsgFile = path.join(
      os.tmpdir(),
      `codex-resume-msg-${crypto.randomUUID()}.txt`
    );

    const cliArgs = buildCodexExecCliArgs({
      isResume: true,
      sessionId: targetSessionId,
      useLast: !targetSessionId,
      tmpLastMsgFile,
      model: effectiveModel,
      sandbox: effectiveSandbox,
      effort: effectiveEffort,
      configOverrides: effectiveConfigOverrides,
      remoteUrl: effectiveRemoteUrl,
      skipGitRepoCheck: effectiveSkipGit,
    });

    try {
      const execResult = await runCommand({
        command: codexBin,
        args: cliArgs,
        cwd,
        stdinText: childPrompt(args.prompt),
        timeoutMs: args.timeoutMs || 300_000,
      });

      const parsed = parseCodexOutput(execResult.stdout, tmpLastMsgFile);
      const effectiveSessionId = parsed.sessionId || targetSessionId;

      if (execResult.ok && boundTask) bridgeDb.verifyAndBindTask({ taskId: args.taskId, actualModel: parsed.actualModel, actualEffort: parsed.actualEffort, conversationId: parsed.sessionId, modelSource: parsed.modelVerifiedBy || "runtime_missing", strictModel: false });
      if (execResult.ok) {
        bridgeDb.recordSessionPrefixContract({
          taskId: args.taskId || null,
          agent: "codex",
          sessionId: effectiveSessionId,
          contract: {
            model: effectiveModel,
            sandbox: effectiveSandbox,
            effort: effectiveEffort,
            effortRouting,
            configOverrides: effectiveConfigOverrides,
            skipGitRepoCheck: effectiveSkipGit !== false,
            remoteUrl: effectiveRemoteUrl,
          },
        });
        bridgeDb.recordSession({
          agent: "codex",
          externalSessionId: effectiveSessionId,
          model: parsed.actualModel || null,
          cwd,
          lastPrompt: args.prompt,
          lastResponse: parsed.response,
        });
      }

      return {
        ok: execResult.ok,
        agent: "codex",
        effortRouting,
        ...(parsed.actualEffort && { actualEffort: parsed.actualEffort, effortEvidence: "cli_event" }),
        sessionId: effectiveSessionId,
        actualModel: parsed.actualModel || null,
        response: parsed.response,
        ...(parsed.cacheUsage ? { usage: parsed.cacheUsage } : {}),
        exitCode: execResult.exitCode,
        durationMs: execResult.durationMs,
        stderr: execResult.stderr || undefined,
      };
    } finally {
      try {
        if (fs.existsSync(tmpLastMsgFile)) fs.unlinkSync(tmpLastMsgFile);
      } catch {
        // ignore
      }
    }
  }
);

// =============================================================================
// Tool 3: codex_fork
// =============================================================================
server.registerTool(
  {
    name: "codex_fork",
    description:
      "Fork an existing Codex session into a new thread (`codex exec fork <SESSION_ID>`) and send a follow-up prompt.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        sessionId: {
          type: "string",
          description: "Session/thread UUID to fork.",
        },
        prompt: {
          type: "string",
          description: "Prompt to send in the newly forked session.",
        },
        cwd: {
          type: "string",
          description: "Working directory.",
        },
        model: {
          type: "string",
          description: "Optional model override.",
        },
        effort: { type: "string", enum: effortLevels, description: "Reasoning effort for the forked turn." },
        timeoutMs: {
          type: "number",
          description: "Timeout in milliseconds (default: 300000).",
        },
      },
      required: ["sessionId", "prompt"],
    },
  },
  async (args) => {
    const codexBin = resolveBinary("codex", "CODEX_BIN");
    if (!codexBin) {
      throw new Error("Codex CLI binary ('codex') not found.");
    }

    const cwd = args.cwd || process.cwd();
    const effortRouting = await resolveDispatchEffort({
      bridgeDb, target: "codex", model: args.model || null, cwd, args, task: null,
      action: "fork", prompt: args.prompt, prefix: null,
    });
    bridgeDb.admitExecution();
    const effectiveModel = args.model || effortRouting.model || null;
    const tmpLastMsgFile = path.join(
      os.tmpdir(),
      `codex-fork-msg-${crypto.randomUUID()}.txt`
    );

    const cliArgs = [
      "exec",
      "fork",
      "--json",
      "-o",
      tmpLastMsgFile,
      "--skip-git-repo-check",
    ];
    if (effectiveModel) {
      cliArgs.push("-m", effectiveModel);
    }
    if (effortRouting.effort) {
      cliArgs.push("-c", `model_reasoning_effort=${JSON.stringify(effortRouting.effort)}`);
    }
    cliArgs.push(args.sessionId, "-");

    try {
      const execResult = await runCommand({
        command: codexBin,
        args: cliArgs,
        cwd,
        stdinText: childPrompt(args.prompt),
        timeoutMs: args.timeoutMs || 300_000,
      });

      const parsed = parseCodexOutput(execResult.stdout, tmpLastMsgFile);
      if (execResult.ok) {
        bridgeDb.recordSession({
          agent: "codex",
          externalSessionId: parsed.sessionId,
          model: parsed.actualModel || null,
          cwd,
          lastPrompt: args.prompt,
          lastResponse: parsed.response,
        });
      }

      return {
        ok: execResult.ok,
        effortRouting,
        forkedFrom: args.sessionId,
        sessionId: parsed.sessionId,
        actualModel: parsed.actualModel || null,
        response: parsed.response,
        exitCode: execResult.exitCode,
        durationMs: execResult.durationMs,
        stderr: execResult.stderr || undefined,
      };
    } finally {
      try {
        if (fs.existsSync(tmpLastMsgFile)) fs.unlinkSync(tmpLastMsgFile);
      } catch {
        // ignore
      }
    }
  }
);

// =============================================================================
// Tool 4: codex_review
// =============================================================================
server.registerTool(
  {
    name: "codex_review",
    description:
      "Run a non-interactive code review using Codex (`codex review`) on uncommitted changes, a branch diff, or a specific commit.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        prompt: {
          type: "string",
          description: "Optional custom review instructions.",
        },
        uncommitted: {
          type: "boolean",
          description: "Review staged, unstaged, and untracked changes (`--uncommitted`).",
        },
        baseBranch: {
          type: "string",
          description: "Review changes against a base branch (`--base <BRANCH>`).",
        },
        commitSha: {
          type: "string",
          description: "Review changes introduced by a specific commit (`--commit <SHA>`).",
        },
        title: {
          type: "string",
          description: "Optional commit title for the review summary (`--title`).",
        },
        cwd: {
          type: "string",
          description: "Repository working directory.",
        },
        model: { type: "string", description: "Optional review model override." },
        effort: { type: "string", enum: effortLevels, description: "Reasoning effort for the review." },
        timeoutMs: {
          type: "number",
          description: "Timeout in milliseconds (default: 300000).",
        },
      },
    },
  },
  async (args) => {
    const codexBin = resolveBinary("codex", "CODEX_BIN");
    if (!codexBin) {
      throw new Error("Codex CLI binary ('codex') not found.");
    }

    const cwd = args.cwd || process.cwd();
    const reviewTarget = args.commitSha ? ` commit ${args.commitSha}`
      : args.baseBranch ? ` changes against ${args.baseBranch}`
      : args.uncommitted ? " uncommitted changes" : " the requested changes";
    const prompt = [`Review${reviewTarget}.`, args.prompt].filter(Boolean).join("\n\n");
    const effortRouting = await resolveDispatchEffort({
      bridgeDb, target: "codex", model: args.model || null, cwd, args, task: null,
      action: "review", prompt, prefix: null,
    });
    bridgeDb.admitExecution();
    const effectiveModel = args.model || effortRouting.model || null;
    const cliArgs = ["review"];
    if (effectiveModel) {
      cliArgs.push("-c", `review_model=${JSON.stringify(effectiveModel)}`);
    }
    if (effortRouting.effort) {
      cliArgs.push("-c", `model_reasoning_effort=${JSON.stringify(effortRouting.effort)}`);
    }
    if (args.uncommitted) {
      cliArgs.push("--uncommitted");
    }
    if (args.baseBranch) {
      cliArgs.push("--base", args.baseBranch);
    }
    if (args.commitSha) {
      cliArgs.push("--commit", args.commitSha);
    }
    if (args.title) {
      cliArgs.push("--title", args.title);
    }
    if (args.prompt) {
      cliArgs.push("-");
    }

    const execResult = await runCommand({
      command: codexBin,
      args: cliArgs,
      cwd,
      stdinText: childPrompt(args.prompt) || undefined,
      timeoutMs: args.timeoutMs || 300_000,
    });

    return {
      ok: execResult.ok,
      agent: "codex",
      effortRouting,
      reviewOutput: execResult.stdout,
      exitCode: execResult.exitCode,
      durationMs: execResult.durationMs,
      stderr: execResult.stderr || undefined,
    };
  }
);

// =============================================================================
// Tool 5: codex_status
// =============================================================================
server.registerTool(
  {
    name: "codex_status",
    description:
      "Check Codex CLI availability, version, binary path, current cursor seq, and recent Codex sessions/tasks in the shared bridge.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
  async () => {
    const codexBin = resolveBinary("codex", "CODEX_BIN");
    let version = null;
    if (codexBin) {
      const verRes = await runCommand({
        command: codexBin,
        args: ["--version"],
        timeoutMs: 10_000,
      });
      version = verRes.stdout || verRes.stderr;
    }

    return {
      ok: true,
      agent: "codex",
      cliInstalled: Boolean(codexBin),
      binaryPath: codexBin,
      version,
      currentCursor: bridgeDb.getCurrentSeq(),
      latestSession: bridgeDb.getLatestSession("codex"),
      pendingTasks: bridgeDb.listTasks({
        assignedTo: "codex",
        status: "pending",
      }),
      unreadMessages: bridgeDb.readMessages({
        toAgent: "codex",
        unreadOnly: true,
        markAsRead: false,
      }),
    };
  }
);

// Register shared bidirectional bridge tools
registerBridgeTools(server, bridgeDb, {
  defaultCaller,
  defaultTarget: "codex",
});

server.start();
