
import Redis from "ioredis";

export function createRedisConnection() {
  const url = process.env.REDIS_URL;

  if (!url) {
    throw new Error("REDIS_URL belum dikonfigurasi.");
  }

  return new Redis(
    url.replace(/^redis:\/\//, "rediss://"),
    {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 10000,
      tls: {},
    }
  );
}
