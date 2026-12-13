import os from "node:os";
import process from "node:process";

// A transient estimate, never part of a saved plan or its approval fingerprint.
// Node's availableMemory accounts for process limits when reported by the OS.
export function workerCapacity({
  cores = os.availableParallelism(),
  load = os.loadavg()[0],
  memory = process.availableMemory?.() || os.freemem(),
  bytesPerWorker = Number(process.env.BRIDGE_WORKER_MEMORY_MB) * 1024 ** 2 || 512 * 1024 ** 2,
  hostLimit = Number(process.env.BRIDGE_MAX_WORKERS),
} = {}) {
  const processors = Math.max(1, Math.floor(cores));
  const cpuSlots = Math.max(1, processors - Math.ceil(Math.max(0, load - processors / 2)));
  const memorySlots = Math.max(1, Math.floor(memory / (bytesPerWorker > 0 ? bytesPerWorker : 512 * 1024 ** 2)));
  const ceiling = Number.isSafeInteger(hostLimit) && hostLimit > 0 ? hostLimit : null;
  return { maxWorkers: Math.min(cpuSlots, memorySlots, ceiling ?? Infinity), cpuSlots, memorySlots, hostLimit: ceiling };
}

// An explicit user limit can narrow the budget. Losing capacity never evicts
// running members, and ready work from the same writer takes just one slot.
export function waveCapacity(strategy, demand, occupied = 0, budget = workerCapacity(), hostSlots = null) {
  if (hostSlots !== null && (!Number.isSafeInteger(hostSlots) || hostSlots < 0)) {
    throw new Error("hostSlots must be a nonnegative total worker allowance or null for automatic sizing");
  }
  const configured = strategy?.maxParallel;
  const ceiling = Number.isSafeInteger(configured) && configured > 0 ? configured : null;
  const limit = Math.min(budget.maxWorkers, ceiling ?? Infinity, hostSlots ?? Infinity);
  return { ...budget, ceiling, hostSlots, demand, occupied, limit, available: Math.max(0, Math.min(limit, demand) - occupied) };
}
