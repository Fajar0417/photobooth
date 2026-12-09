
import Redis from "ioredis";

const globalForRoomRedis = globalThis as typeof globalThis & {
  roomRedis?: Redis;
};

function createRoomRedis(): Redis {
  const url = process.env.REDIS_URL;

  if (!url) {
    throw new Error("REDIS_URL belum dikonfigurasi.");
  }

  return new Redis(url, {
    maxRetriesPerRequest: null,
    retryStrategy: (times) =>
      Math.min(times * 200, 5000),
  });
}

export const roomRedis =
  globalForRoomRedis.roomRedis ??
  createRoomRedis();

if (process.env.NODE_ENV !== "production") {
  globalForRoomRedis.roomRedis = roomRedis;
}
