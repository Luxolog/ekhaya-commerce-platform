import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const HUB_CONTACT_URL = "https://hub.ekhayatech.co.za/api/contact";
const ALLOWED_ORIGINS = new Set([
  "https://ekhayatech.co.za",
  "https://www.ekhayatech.co.za",
]);

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin") ?? "";
  if (!ALLOWED_ORIGINS.has(origin)) {
    return NextResponse.json({ error: "Request not allowed." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }

  try {
    const upstream = await fetch(HUB_CONTACT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": origin,
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });

    const payload = await upstream.json().catch(() => ({
      error: "The enquiry service returned an unreadable response.",
    }));

    return NextResponse.json(payload, { status: upstream.status });
  } catch {
    return NextResponse.json({
      error: "The enquiry service could not be reached. Please email hello@ekhayatech.co.za directly.",
    }, { status: 502 });
  }
}
