import Redis from "ioredis";
import { NextRequest, NextResponse } from "next/server";

const redis = new Redis(process.env.REDIS_URL!);
const KEY = "nebula_state_v1";
const BACKUP_PREFIX = "nebula_state_backup";
const BACKUP_TTL_SECONDS = 35 * 24 * 60 * 60;

export async function GET() {
  try {
    const raw = await redis.get(KEY);
    if (!raw) return NextResponse.json(null);
    return NextResponse.json(JSON.parse(raw));
  } catch {
    return NextResponse.json(null);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const previous = await redis.get(KEY);
    if (previous) {
      const date = new Date().toISOString().slice(0, 10);
      await redis.set(`${BACKUP_PREFIX}:${date}`, previous, "EX", BACKUP_TTL_SECONDS, "NX");
    }
    await redis.set(KEY, JSON.stringify(body));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
