import { NextRequest } from "next/server";

export type ElevateUser = { id: string; email?: string };

export async function requireElevateUser(request: NextRequest): Promise<ElevateUser> {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : "";

  if (!token) {
    throw new Error("UNAUTHORIZED");
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  if (!supabaseUrl || !anonKey) {
    throw new Error("AUTH_NOT_CONFIGURED");
  }

  const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("UNAUTHORIZED");
  }

  const user = (await response.json()) as { id?: string; email?: string; app_metadata?: { role?: string; roles?: string[] } };
  if (!user.id) {
    throw new Error("UNAUTHORIZED");
  }

  const metadata = user.app_metadata ?? {};
  const hasElevateGrant = metadata.role === "elevate" ||
    (Array.isArray(metadata.roles) && metadata.roles.includes("elevate"));
  if (!hasElevateGrant) {
    throw new Error("UNAUTHORIZED");
  }

  return { id: user.id, email: user.email };
}
