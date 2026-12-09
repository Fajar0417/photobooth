
import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

export async function GET() {
  try {
    const result = await redis.ping();

    return NextResponse.json({
      success: true,
      message: "Redis berhasil terhubung!",
      result,
    });
  } catch (error) {
    console.error("Redis connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal terhubung ke Redis.",
      },
      { status: 500 }
    );
  }
}
