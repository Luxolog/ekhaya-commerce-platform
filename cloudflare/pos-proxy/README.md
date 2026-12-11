# Ekhaya POS same-domain proxy

This Cloudflare Worker forwards `https://ekhayatech.co.za/pos` and
`/pos/*` to the existing POS application origin while preserving the
`/pos` prefix required by the POS Next.js `basePath`.

## Important

- This is proxy source/configuration only. It does not deploy anything, change DNS,
  alter Vercel, or merge any pull request.
- GitHub Pages cannot host the POS server. The POS app needs its Next.js runtime,
  API routes, authentication, database connection, and server-side PDF generation.
- The current POS origin is configured as `https://ekhaya-pos.vercel.app`.
  Confirm that origin is reachable and that its deployment is the intended build
  before attaching the Worker route.
- Set the POS application's public/auth URL and trusted origins to
  `https://ekhayatech.co.za/pos` (or the exact format required by the auth setup).
  Verify OAuth/callback URLs, cookie settings, email links, and absolute redirects.
- Keep the POS origin private from direct public access only after the proxied
  route has been fully tested; do not break existing access prematurely.

## Local checks

Install Wrangler in a local working copy, then run:

```sh
npx wrangler types
npx wrangler dev
```

Test GET pages, static assets, POST API requests, login/session cookies,
logout, product creation, stock updates, sales recording, and PDF generation.
Check both `/pos` and `/pos/`, plus a nested route and a missing route.

## Deployment (not performed)

Deployment requires explicit approval and access to the correct Cloudflare account
and zone. Before deployment, verify the POS origin and required environment
variables/secrets, then attach the Worker route for `ekhayatech.co.za/pos*`.
