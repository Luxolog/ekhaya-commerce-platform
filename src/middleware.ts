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

  // Resolve platform paths before applying the main site's trailing-slash
  // policy. Each upstream owns its own canonical URL behavior; redirecting
  // /hub to /hub/ here can conflict with Hub/POS Next.js basePath settings
  // and create an infinite redirect loop.
  const target = targets.find((item) => matchesPrefix(pathname, item.prefix));
  if (target) {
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

  // Preserve Commerce's trailing-slash URLs without interfering with API routes.
  if (pathname !== "/" && !pathname.startsWith("/api/") && !pathname.endsWith("/")) {
    const canonical = request.nextUrl.clone();
    canonical.pathname = pathname + "/";
    return NextResponse.redirect(canonical, 308);
  }

  return NextResponse.next();
}

export const config = {
  // Platform sub-app paths must pass through so their own Next.js basePath
  // asset and route handling remains intact.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
