import { Redis } from '@upstash/redis';

const isRedisConfigured = !!(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);

const redis = isRedisConfigured
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

const usedJtis = new Map<string, number>();

/**
 * Marks an MFA challenge `jti` as consumed for 5 minutes (300s).
 * Returns `true` if this is the first use, `false` if already replayed.
 */
export async function consumeMfaJti(jti: string): Promise<boolean> {
  if (!jti) return false;
  const key = `mfa_jti:${jti}`;
  if (redis) {
    try {
      const res = await redis.set(key, '1', { nx: true, ex: 300 });
      return res === 'OK';
    } catch {
      // fall through to memory
    }
  }
  const now = Date.now();
  for (const [k, exp] of usedJtis.entries()) {
    if (exp <= now) usedJtis.delete(k);
  }
  if (usedJtis.has(key)) return false;
  usedJtis.set(key, now + 300_000);
  return true;
}
