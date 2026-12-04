// Simple in-memory sliding-window rate limiter for API routes
const buckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const timestamps = buckets.get(key) ?? [];
  const valid = timestamps.filter((t) => now - t < windowMs);

  if (valid.length >= maxRequests) {
    buckets.set(key, valid);
    return { allowed: false, remaining: 0 };
  }

  valid.push(now);
  buckets.set(key, valid);

  // Periodic cleanup
  if (buckets.size > 5000) {
    for (const [k, v] of buckets.entries()) {
      if (v.every((t) => now - t >= windowMs)) {
        buckets.delete(k);
      }
    }
  }

  return { allowed: true, remaining: maxRequests - valid.length };
}

