import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { logger } from '@/lib/logger';

// Max 5 attempts per IP per 10 minutes (sliding window)
export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_WINDOW_SECONDS = 600; // 10 minutes

const redis = Redis.fromEnv();

export const authRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(LOGIN_MAX_ATTEMPTS, `${LOGIN_WINDOW_SECONDS}s`),
  analytics: true,
});

/**
 * Checks the rate limit for a given key.
 * If the rate limiter throws an error (e.g. Redis is down or misconfigured),
 * it logs the error and gracefully falls back to allowing the request.
 */
export async function checkRateLimit(key: string): Promise<boolean> {
  try {
    const { success } = await authRateLimit.limit(key);
    return success;
  } catch (error) {
    logger.error('rate_limit_redis_failed', { key, error: error instanceof Error ? error.message : String(error) });
    return true; // Graceful fallback
  }
}
