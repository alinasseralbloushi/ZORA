// Both AI features share one conservative free-tier budget per server instance.
let day = "";
let dailyRequests = 0;
let minuteStart = 0;
let minuteRequests = 0;
let active = 0;

export function acquireFreeAiSlot(): { release: () => void } | { retryAfter: number } {
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== day) { day = today; dailyRequests = 0; }
  if (now - minuteStart >= 60000) { minuteStart = now; minuteRequests = 0; }
  if (dailyRequests >= 45 || minuteRequests >= 15 || active >= 2) {
    return { retryAfter: dailyRequests >= 45 ? Math.ceil((Date.parse(`${today}T00:00:00Z`) + 86400000 - now) / 1000) : 60 };
  }
  dailyRequests++;
  minuteRequests++;
  active++;
  let released = false;
  return { release: () => { if (!released) { active--; released = true; } } };
}
