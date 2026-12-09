// Both AI features share one conservative free-tier budget per server instance.
let day = "";
let dailyRequests = 0;
let minuteStart = 0;
let minuteRequests = 0;
let active = 0;

function refreshUsageWindow(now: number) {
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== day) { day = today; dailyRequests = 0; }
  if (now - minuteStart >= 60000) { minuteStart = now; minuteRequests = 0; }
  return today;
}

function nextRetryAfter(today: string, now: number) {
  return dailyRequests >= 45
    ? Math.max(1, Math.ceil((Date.parse(`${today}T00:00:00Z`) + 86400000 - now) / 1000))
    : 60;
}

export function acquireFreeAiRetry(): number | undefined {
  const now = Date.now();
  const today = refreshUsageWindow(now);
  if (dailyRequests >= 45 || minuteRequests >= 15) return nextRetryAfter(today, now);
  dailyRequests++;
  minuteRequests++;
  return undefined;
}

export function acquireFreeAiSlot(): { release: () => void } | { retryAfter: number } {
  const now = Date.now();
  const today = refreshUsageWindow(now);
  if (dailyRequests >= 45 || minuteRequests >= 15 || active >= 2) {
    return { retryAfter: nextRetryAfter(today, now) };
  }
  dailyRequests++;
  minuteRequests++;
  active++;
  let released = false;
  return { release: () => { if (!released) { active--; released = true; } } };
}
