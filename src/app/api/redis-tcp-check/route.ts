
import { NextResponse } from "next/server";
import { createRedisConnection } from "@/lib/redis-tcp";

export async function GET() {
  const redis = createRedisConnection();

  redis.on("error", (error) => {
    console.error("[Redis TCP Event]:", error.message);
  });

  try {
    // Buka koneksi secara eksplisit
    await redis.connect();

    // Tes koneksi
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
