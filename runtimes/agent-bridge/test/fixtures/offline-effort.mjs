// Shared by isolated fake-worker tests. The child process inherits this fixture path.
import { fileURLToPath } from "node:url";

process.env.AGENT_BRIDGE_ALLOW_TEST_RUNNER = "1";
process.env.BRIDGE_TEST_JUDGE_MODULE = fileURLToPath(import.meta.url);

export const defaultModel = "gpt-6.2-sol";
export const catalogProvider = async () => ["low", "medium", "high", "xhigh", "max"];
export const judgeRunner = async ({ objective, allowedEfforts }) => {
  if (objective === "ROUTE_FAILURE_FIXTURE") throw new Error("Synthetic judge failure.");
  const preferred = objective.includes("COMPLEX_FIXTURE") ? "high" : "low";
  return { effort: allowedEfforts.includes(preferred) ? preferred : allowedEfforts[0], reason: "Offline fixture" };
};
