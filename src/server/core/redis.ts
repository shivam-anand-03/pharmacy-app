import { env } from "@/env";
import Redis from "ioredis";

let redis: Redis | null = null;

export const getRedis = (): Redis => {
  if (!redis) {
    redis = new Redis({
      host: env.REDIS_HOST || "localhost",
      port: parseInt(env.REDIS_PORT || "6379", 10),
      password: env.REDIS_PASSWORD || undefined,
    });

    redis.on("connect", () => {
      console.log("✅ Redis Connected");
    });

    redis.on("error", (error) => {
      console.error("❌ Redis Error:", error);
    });
  }

  return redis;
};

export const setCache = async (key: string, value: unknown, ttl?: number) => {
  const data = typeof value === "string" ? value : JSON.stringify(value);

  if (ttl) {
    await getRedis().set(key, data, "EX", ttl);
  } else {
    await getRedis().set(key, data);
  }
};

export const getCache = async <T>(key: string): Promise<T | null> => {
  const value = await getRedis().get(key);

  if (!value) return null;

  try {
    return JSON.parse(value) as T;
  } catch {
    return value as T;
  }
};

export const deleteCache = async (key: string) => {
  await getRedis().del(key);
};
