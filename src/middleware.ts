import { NextRequest, NextResponse } from "next/server";

type ProxyTarget = {
  prefix: "/hub" | "/pos";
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
  ];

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

  // Next.js owns canonical trailing-slash redirects for local routes,
  // including the Elevate workspace. Do not proxy /elevate to the
  // separate landing-page deployment.
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
