# Ekhaya Elevate Google Integrations — Preview and production setup

The intended customer-facing Elevate route is `https://ekhayatech.co.za/elevate`. Google OAuth uses a separate callback endpoint; do not enter a page path as an authorised JavaScript origin.

## OAuth client

In Google Cloud Console, use the existing Ekhaya Technologies project and the existing **Ekhaya Elevate Web Client** OAuth client.

### Authorised JavaScript origins

Add origins only (scheme + hostname; no path and no trailing slash):

- `https://ekhayatech.co.za`
- `https://ekhaya-commerce-platform-git-feature-ekhaya-elev-b85fcd-luxolog.vercel.app` (Preview testing only)

### Authorised redirect URIs

Add both exact callback URLs:

- Preview testing: `https://ekhaya-commerce-platform-git-feature-ekhaya-elev-b85fcd-luxolog.vercel.app/api/elevate/google/callback`
- Intended production domain: `https://ekhayatech.co.za/api/elevate/google/callback`

The Preview callback must be authorised separately because Google requires an exact redirect URI match. The Preview environment variable `GOOGLE_REDIRECT_URI` must match the Preview callback exactly. The future Production value must be the ekhayatech.co.za callback. Do not point a Preview callback at the live production domain.

### Vercel secrets

In Vercel project `ekhaya-commerce-platform`, keep all Google values scoped to Preview branch `feature/ekhaya-elevate-ai-marketing` while testing:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI` = the Preview callback URL above
- `GOOGLE_TOKEN_ENCRYPTION_KEY` = dedicated base64-encoded 32-byte key

Never paste credentials into chat or commit them. Production Google variables must not be created until a separate production release is approved.

## APIs and scopes

- Google Analytics: enable **Google Analytics Data API**. Ekhaya requests `https://www.googleapis.com/auth/analytics.readonly`.
- Google Business Profile: Ekhaya requests `https://www.googleapis.com/auth/business.manage`.

Google Business Profile API access is separately restricted. Google requires a developer project to request and receive API access before the Business Profile API can be used. OAuth connection alone does not bypass that approval. See:
- https://developers.google.com/my-business/content/prereqs
- https://developers.google.com/my-business/content/basic-setup

## Token security and current implementation boundary

The application uses AES-256-GCM to encrypt Google OAuth token payloads before storing them in the isolated Elevate Neon database. OAuth state is random, hashed before storage, expires after ten minutes, and is consumed once. Merchant connections are keyed by the authenticated Ekhaya user ID and service. Reconnection preserves the previously stored refresh token when Google omits a new refresh token.

The current feature provides:
- Connect Google Account buttons for Business Profile and Analytics.
- OAuth state validation and one-time state consumption.
- Offline consent to request refresh tokens.
- Encrypted token storage.
- Per-merchant connection status and disconnect controls.

It does not yet import Analytics reports, list Business Profile locations, or publish/update Google Business Profile content. Those API operations should be added only after OAuth connection and the relevant Google API access have been verified.

## Release boundary

Preview testing uses the Vercel branch URL. The customer-facing production URL remains `https://ekhayatech.co.za/elevate`. This document does not authorise a production environment change, domain change, merge, or production deployment.
