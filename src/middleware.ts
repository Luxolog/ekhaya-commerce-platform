import { NextRequest, NextResponse } from "next/server";

type ProxyTarget = {
  prefix: "/hub" | "/pos" | "/elevate";
  origin?: string;
  bypassSecret?: string;
};

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(prefix + "/");
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  // Canonicalise platform roots before proxying. The upstream apps use matching
  // Next.js basePaths and trailingSlash, so forwarding a slashless root can
  // otherwise trigger an upstream redirect outside the main-domain proxy.
  const platformPrefixes = ["/hub", "/pos", "/elevate"];
  if (platformPrefixes.includes(pathname)) {
    const canonical = request.nextUrl.clone();
    canonical.pathname = pathname + "/";
    return NextResponse.redirect(canonical, 308);
  }

  const targets: ProxyTarget[] = [
    {
      prefix: "/hub",
      origin: process.env.EKHAYA_HUB_ORIGIN,
      bypassSecret: process.env.EKHAYA_HUB_BYPASS_SECRET,
    },
    {
      prefix: "/pos",
      origin: process.env.EKHAYA_POS_ORIGIN,
      bypassSecret: process.env.EKHAYA_POS_BYPASS_SECRET,
    },
    {
      prefix: "/elevate",
      origin: process.env.EKHAYA_ELEVATE_ORIGIN,
    },
  ];

  const target = targets.find((item) => matchesPrefix(pathname, item.prefix));
  if (!target) {
    // Preserve Commerce's trailing-slash URLs without interfering with API routes.
    if (pathname !== "/" && !pathname.startsWith("/api/") && !pathname.endsWith("/")) {
      const canonical = request.nextUrl.clone();
      canonical.pathname = pathname + "/";
      return NextResponse.redirect(canonical, 308);
    }
    return NextResponse.next();
  }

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

export const config = {
  // Keep matching broad and route selection inside middleware. This avoids
  // path-matcher edge cases across Hub, POS and Elevate prefixes and trailing slashes.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
