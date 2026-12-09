
import { NextResponse } from "next/server";
import { connection } from "next/server";
import { createRedisConnection } from "@/lib/redis-tcp";

export async function GET() {
  // Pastikan route hanya berjalan saat ada request.
  await connection();

  const redis = createRedisConnection();

  redis.on("error", (error) => {
    console.error("[Redis TCP Event]:", error.message);
  });

  try {
    await redis.connect();

    const result = await redis.ping();

    return NextResponse.json({
      success: true,
      message: "Redis TCP berhasil terhubung!",
      result,
    });
  } catch (error) {
    console.error("[Redis TCP Error]:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Koneksi Redis TCP gagal.",
      },
      { status: 500 }
    );
  } finally {
    redis.disconnect();
  }
}
