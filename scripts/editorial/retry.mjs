import { setTimeout as delay } from "node:timers/promises";

export function transientError(error) {
  return error?.name === "TimeoutError" || error?.message === "fetch failed" ||
    /HTTP (408|429|5\d\d)\b/.test(error?.message);
}

// Only for read operations, generation and idempotent writes.
export async function retryTransient(operation, onRetry, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation(attempt);
    } catch (error) {
      if (attempt >= attempts || !transientError(error)) throw error;
      const wait = Math.max(error.retryAfterMs || 0, 1000 * 2 ** (attempt - 1));
      if (wait > 30000) throw error;
      onRetry?.(error.message);
      await delay(wait);
    }
  }
}
