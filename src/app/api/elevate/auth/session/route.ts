import { NextRequest, NextResponse } from "next/server";
import { requireElevateUser } from "@/lib/elevate/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await requireElevateUser(request);
    return NextResponse.json({ authenticated: true, user }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ authenticated: false }, {
      status: message === "UNAUTHORIZED" ? 401 : 503,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
}
