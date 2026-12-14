interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 5 * 60 * 1000; // 5 minutos
const MAX_ATTEMPTS = 15;

const attemptsStore = new Map<string, RateLimitEntry>();

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
} {
  const now = Date.now();
  const current = attemptsStore.get(key);

  if (!current || now >= current.resetAt) {
    attemptsStore.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return {
      allowed: true,
      remaining: MAX_ATTEMPTS - 1,
      retryAfterSec: 0,
    };
  }

  if (current.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  attemptsStore.set(key, current);
  return {
    allowed: true,
    remaining: MAX_ATTEMPTS - current.count,
    retryAfterSec: 0,
  };
}

export function resetLoginRateLimit(key: string): void {
  attemptsStore.delete(key);
}
