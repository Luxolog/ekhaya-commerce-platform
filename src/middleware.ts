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

  // Hub is hosted on its own subdomain under the existing Ekhaya domain.
  // Preserve legacy /hub URLs by redirecting the remaining path to that app.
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
