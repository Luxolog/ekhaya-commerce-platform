import { NextRequest, NextResponse } from "next/server";

type ProxyTarget = {
  prefix: "/pos";
  origin?: string;
  bypassSecret?: string;
};

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(prefix + "/");
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Elevate authentication is independent; redirect legacy Elevate account links away from shared Supabase Auth.
  if (pathname === "/account" && request.nextUrl.searchParams.get("role") === "elevate") {
    const destination = new URL("/elevate/account/", request.url);
    if (request.nextUrl.searchParams.get("mode") === "signup") destination.searchParams.set("mode", "signup");
    return NextResponse.redirect(destination, 308);
  }

  // Elevate workspace pages are private. Public landing, pricing, account and token-share pages remain accessible.
  if (matchesPrefix(pathname, "/elevate") &&
      pathname !== "/elevate" && pathname !== "/elevate/" &&
      !matchesPrefix(pathname, "/elevate/account") &&
      !matchesPrefix(pathname, "/elevate/pricing") &&
      !matchesPrefix(pathname, "/elevate/share")) {
    const session = request.cookies.get("elevate_session")?.value;
    let authenticated = false;
    if (session) {
      try {
        const check = await fetch(new URL("/api/elevate/auth/session", request.url), {
          headers: { cookie: "elevate_session=" + encodeURIComponent(session) },
          cache: "no-store",
        });
        authenticated = check.ok;
      } catch {
        return new NextResponse("Unable to verify your Ekhaya Elevate session. Please try again.", { status: 503 });
      }
    }
    if (!authenticated) {
      const destination = new URL("/elevate/account/", request.url);
      destination.searchParams.set("next", pathname + request.nextUrl.search);
      return NextResponse.redirect(destination);
    }
  }

  // Hub is hosted on its own subdomain. Preserve legacy /hub URLs and query strings.
  if (matchesPrefix(pathname, "/hub")) {
    const suffix = pathname.slice("/hub".length);
    const destination = new URL(suffix || "/", "https://hub.ekhayatech.co.za");
    destination.search = request.nextUrl.search;
    return NextResponse.redirect(destination, 308);
  }

  const target: ProxyTarget = {
    prefix: "/pos",
    origin: process.env.EKHAYA_POS_ORIGIN,
    bypassSecret: process.env.EKHAYA_POS_BYPASS_SECRET,
  };

  if (matchesPrefix(pathname, target.prefix)) {
    if (!target.origin) {
      return new NextResponse("Platform service is not configured.", { status: 503 });
    }

    let destination: URL;
    try {
      destination = new URL(pathname + request.nextUrl.search, target.origin);
    } catch {
      return new NextResponse("Platform service has an invalid upstream URL.", { status: 500 });
    }

    const headers = new Headers(request.headers);
    headers.delete("host");
    if (target.bypassSecret) {
      headers.set("x-vercel-protection-bypass", target.bypassSecret);
      headers.set("x-vercel-set-bypass-cookie", "true");
    }

    return NextResponse.rewrite(destination, { request: { headers } });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
