import { createClient } from "redis";
import { logger } from "../utils/logger";

export const redisClient = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});

redisClient.on("error", (err) => logger.error("Redis error:", err));
redisClient.on("connect", () => logger.info("✅ Redis connected"));

export const connectRedis = async () => {
  await redisClient.connect();
};

/**
 * Core caching wrapper
 * - On cache HIT  → returns data in ~1-5ms
 * - On cache MISS → calls fetchFn, stores result, returns data
 */
export const withCache = async <T>(
  key: string,
  ttl: number,
  fetchFn: () => Promise<T>
): Promise<{ data: T; fromCache: boolean; durationMs: number }> => {
  const start = Date.now();

  const cached = await redisClient.get(key);
  if (cached) {
    return {
      data: JSON.parse(cached) as T,
      fromCache: true,
      durationMs: Date.now() - start,
    };
  }

  const data = await fetchFn();
  await redisClient.setEx(key, ttl, JSON.stringify(data));

  return {
    data,
    fromCache: false,
    durationMs: Date.now() - start,
  };
};

export const invalidateCache = async (pattern: string) => {
  const keys = await redisClient.keys(pattern);
  if (keys.length > 0) {
    await redisClient.del(keys);
    logger.info(`Invalidated ${keys.length} cache keys matching: ${pattern}`);
  }
};
