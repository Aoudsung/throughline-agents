// The only Node adapter for Luna. The portable skill build copies this file
// verbatim. Catalog lookup never starts a worker or a model turn.
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.join(os.homedir(), ".codex", "luna-router");
const binary = path.join(root, "codex-route");

export function codexLauncher(configured, home = os.homedir()) {
  if (!configured || fs.existsSync(configured)) return configured;
  const base = path.join(home, ".codex", "packages", "standalone");
  const rel = path.relative(path.join(base, "releases"), configured).split(path.sep);
  if (rel.length !== 3 || !/^\d+\.\d+\.\d+-[a-zA-Z0-9.-]+$/.test(rel[0]) ||
      rel[1] !== "bin" || rel[2] !== "codex" || fs.existsSync(path.join(base, "releases", rel[0]))) {
    return configured;
  }
  const current = path.join(base, "current", "bin", "codex");
  try {
    fs.accessSync(current, fs.constants.X_OK);
    return fs.statSync(current).isFile() ? current : configured;
  } catch { return configured; }
}

export function routerRevision() {
  try {
    return [binary, path.join(root, "effort_policy.py")].map(file => fs.statSync(file).mtimeMs).join("-");
  } catch { return null; }
}

function request(args, cwd, input) {
  return new Promise((resolve,reject) => {
    if (!fs.existsSync(binary)) {
      return reject(new Error("Luna Router is unavailable. Install the Router or supply an explicit effort."));
    }
    if (process.env.CODEX_BIN) args.unshift("--codex", codexLauncher(process.env.CODEX_BIN));
    const proc = execFile(binary, args, {cwd, timeout:45000, maxBuffer:256*1024}, (error, stdout) => {
      if (error) {
        const cause = error.killed ? "timed out" : input ? "could not select effort" : "could not verify the model catalog";
        return reject(new Error(`Luna Router ${cause}. Check the selected model, project and Router. No worker started.`));
      }
      try { resolve(JSON.parse(stdout)); }
      catch { reject(new Error("Luna Router returned unreadable JSON.")); }
    });
    proc.stdin.on("error", () => reject(new Error("Could not send the assignment to Luna Router.")));
    proc.stdin.end(input ? JSON.stringify(input) : undefined);
  });
}

export async function queryCodexModel({cwd=process.cwd(), targetModel, defaultModel, visibleOnly=false}) {
  const data = await request(["catalog", "--cwd", cwd, ...(targetModel ? ["--model",targetModel] : []),
    ...(defaultModel === "review" ? ["--review"] : []), ...(visibleOnly ? ["--visible-only"] : [])],cwd);
  if (!data?.model || (targetModel && data.model !== targetModel) || !Array.isArray(data.supportedEfforts) ||
      !data.supportedEfforts.length || !Array.isArray(data.automaticEfforts) ||
      data.automaticEfforts.some(e=>!data.supportedEfforts.includes(e))) {
    throw new Error("Luna Router did not confirm the selected model's capabilities.");
  }
  return data;
}

// Explicit choices and immutable roles are shared by all Node entry points.
export function specifiedDecision({model, channel="codex", effort, fixed, allowedEfforts}) {
  const required = fixed || (channel === "web_pro" ? "pro_max" : model === "gpt-6-luna" ? "low" : null);
  if (required && effort && required !== effort) throw new Error(`This assignment has fixed effort '${required}'.`);
  const level = required || effort;
  if (!level) return null;
  if (!required && !["minimal","low","medium","high","xhigh","max","ultra","persistent"].includes(level)) {
    throw new Error("Unknown explicit effort.");
  }
  if (allowedEfforts && !allowedEfforts.includes(level)) throw new Error(`Unsupported effort ${level} for ${model}.`);
  return { model, effort:level, source:required ? channel==="web_pro" ? "fixed_web_pro" : "fixed_model" : "explicit_user",
    reason:required ? "Fixed by role or channel policy." : "Using the specified effort." };
}

export async function requestEffort({cwd=process.cwd(), model, task, context="", channel="codex",
  allowedEfforts, origin="bridge"}) {
  if (!model || !task?.trim() || !allowedEfforts?.length) throw new Error("A model, assignment and permitted levels are required.");
  const data = await request(["effort","--model",model,"--cwd",cwd,"--task-json","--timeout","30","-"],cwd,
    {task,context,channel,origin,allowed_efforts:allowedEfforts});
  if (data?.model !== model || data.source !== "luna" || !allowedEfforts.includes(data.effort)) {
    throw new Error("Luna Router did not confirm this model and effort.");
  }
  return {model, effort:data.effort, reason:data.reason, source:"luna_judge"};
}
