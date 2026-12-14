import { NextRequest, NextResponse } from "next/server";
import { elevateDb } from "@/lib/elevate/db";
import { createOpaqueToken, hashPassword, hashToken } from "@/lib/elevate/auth";
import { sendElevateEmail } from "@/lib/elevate/email";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const name = typeof body.full_name === "string" ? body.full_name.trim().slice(0, 160) : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 1024 || !name) {
      return NextResponse.json(
        { error: "Enter your name, a valid email and a password of at least 12 characters." },
        { status: 400 },
      );
    }

    const sql = elevateDb();
    const existing = await sql`SELECT id, status FROM elevate_users WHERE email_normalized=${email} LIMIT 1`;

    if (existing.length) {
      // Allow an unverified user to request a fresh link after a failed or expired email attempt.
      // Active and suspended accounts receive the same neutral response to avoid account disclosure.
      if (existing[0].status === "pending_verification") {
        const token = createOpaqueToken();
        await sql`UPDATE elevate_email_tokens
          SET consumed_at = now()
          WHERE user_id = ${existing[0].id}
            AND purpose = 'verify_email'
            AND consumed_at IS NULL`;
        await sql`INSERT INTO elevate_email_tokens(user_id, token_hash, purpose, expires_at)
          VALUES(${existing[0].id}, ${hashToken(token)}, 'verify_email', now() + interval '24 hours')`;
        await sendElevateEmail(email, "verify", token);
      }
      return NextResponse.json({
        message: "If registration is available for this address, a verification email will be sent.",
      });
    }

    const users = await sql`INSERT INTO elevate_users(email, email_normalized, full_name, password_hash)
      VALUES(${email}, ${email}, ${name}, ${hashPassword(password)})
      RETURNING id`;
    const token = createOpaqueToken();
    await sql`INSERT INTO elevate_email_tokens(user_id, token_hash, purpose, expires_at)
      VALUES(${users[0].id}, ${hashToken(token)}, 'verify_email', now() + interval '24 hours')`;
    await sendElevateEmail(email, "verify", token);

    return NextResponse.json({
      message: "Registration received. Check your inbox to verify your Ekhaya Elevate account.",
    }, { status: 201 });
  } catch (error) {
    const missing = error instanceof Error && error.message === "ELEVATE_EMAIL_NOT_CONFIGURED";
    return NextResponse.json({
      error: missing
        ? "Elevate email delivery is not configured. Please contact support."
        : "Unable to complete Elevate registration. Please try again later.",
    }, { status: missing ? 503 : 500 });
  }
}
