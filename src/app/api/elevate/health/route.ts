import { NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sql = elevateDb();
    await sql`SELECT 1`;
    return NextResponse.json({ ok: true, service: "ekhaya-elevate", database: "connected" });
  } catch {
    return NextResponse.json(
      { ok: false, service: "ekhaya-elevate", database: "unavailable" },
      { status: 503 },
    );
  }
}
