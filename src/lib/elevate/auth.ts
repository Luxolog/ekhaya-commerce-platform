import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { elevateDb } from "@/lib/elevate/db";

export type ElevateUser = { id: string; email: string };
export const hashToken = (value: string) => createHash("sha256").update(value).digest("hex");
export function createOpaqueToken() { return randomBytes(32).toString("base64url"); }
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}
export function verifyPassword(password: string, encoded: string) {
  const [scheme, salt, expected] = encoded.split(":");
  if (scheme !== "scrypt" || !salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const target = Buffer.from(expected, "hex");
  return actual.length === target.length && timingSafeEqual(actual, target);
}
export async function createElevateSession(userId: string) {
  const token = createOpaqueToken();
  await elevateDb()`INSERT INTO elevate_auth_sessions(user_id,token_hash,expires_at) VALUES(${userId},${hashToken(token)},now()+interval '7 days')`;
  return { token, expiresAt: new Date(Date.now()+7*86400000).toISOString() };
}
export async function requireElevateUser(request: NextRequest): Promise<ElevateUser> {
  const authorization = request.headers.get("authorization") || "";
  const bearer = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const token = bearer || request.cookies.get("elevate_session")?.value || "";
  if (!token) throw new Error("UNAUTHORIZED");
  const sql = elevateDb();
  const rows = await sql`
    SELECT u.id,u.email FROM elevate_auth_sessions s
    JOIN elevate_users u ON u.id=s.user_id
    WHERE s.token_hash=${hashToken(token)} AND s.expires_at>now()
      AND u.status='active' AND u.email_verified_at IS NOT NULL
    LIMIT 1
  `;
  if (!rows.length) throw new Error("UNAUTHORIZED");
  await sql`UPDATE elevate_auth_sessions SET last_used_at=now() WHERE token_hash=${hashToken(token)}`;
  return { id: String(rows[0].id), email: String(rows[0].email) };
}
