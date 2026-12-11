export interface Env {
  POS_ORIGIN: string;
}

const POS_PREFIX = "/pos";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const incoming = new URL(request.url);

    // The route pattern also catches /posanything; leave those paths to the
    // main site rather than accidentally proxying them into the POS app.
    if (incoming.pathname !== POS_PREFIX && !incoming.pathname.startsWith(POS_PREFIX + "/")) {
      return fetch(request);
    }

    if (!env.POS_ORIGIN) {
      return new Response("POS proxy is not configured.", { status: 503 });
    }

    let origin: URL;
    try {
      origin = new URL(env.POS_ORIGIN);
    } catch {
      return new Response("POS proxy origin is invalid.", { status: 500 });
    }

    if (origin.protocol !== "https:") {
      return new Response("POS proxy origin must use HTTPS.", { status: 500 });
    }

    // Keep the /pos prefix: the POS Next.js application is configured with
    // basePath: "/pos", so its pages, assets, and API routes all depend on it.
    const upstreamUrl = new URL(incoming.pathname + incoming.search, origin);
    const upstreamHeaders = new Headers(request.headers);
    upstreamHeaders.set("x-forwarded-host", incoming.host);
    upstreamHeaders.set("x-forwarded-proto", incoming.protocol.slice(0, -1));
    upstreamHeaders.set("x-forwarded-prefix", POS_PREFIX);
    upstreamHeaders.delete("host");

    const upstreamRequest = new Request(upstreamUrl, {
      method: request.method,
      headers: upstreamHeaders,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      redirect: "manual",
    });

    const upstreamResponse = await fetch(upstreamRequest);
    const responseHeaders = new Headers(upstreamResponse.headers);

    // Keep browser navigation on the public host if the upstream sends an
    // absolute redirect to its Vercel hostname.
    const location = responseHeaders.get("location");
    if (location) {
      try {
        const redirectUrl = new URL(location, origin);
        if (redirectUrl.origin === origin.origin) {
          responseHeaders.set("location", incoming.origin + redirectUrl.pathname + redirectUrl.search + redirectUrl.hash);
        }
      } catch {
        // Preserve non-URL Location values unchanged.
      }
    }

    // POS pages and authenticated/API responses must not be cached at the edge.
    responseHeaders.set("cache-control", "private, no-store, no-cache, max-age=0");
    responseHeaders.set("x-proxy-by", "ekhaya-pos-cloudflare-worker");

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: responseHeaders,
    });
  },
} satisfies ExportedHandler<Env>;
