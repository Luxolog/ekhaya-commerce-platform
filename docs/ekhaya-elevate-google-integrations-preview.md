# Ekhaya Elevate Google Integrations — Preview setup

The Google integration layer uses server-side OAuth 2.0. Merchants sign in with their own Google Account; a Gmail mailbox is not required if their existing business email is registered as a Google Account.

## OAuth client

In Google Cloud Console:

1. Create or select the Ekhaya Technologies Google Cloud project.
2. Configure the OAuth consent screen and set the app audience appropriately for testing.
3. Create an OAuth Client ID of type **Web application**.
4. Add this exact authorised redirect URI:

`https://ekhaya-commerce-platform-git-feature-ekhaya-elev-b85fcd-luxolog.vercel.app/api/elevate/google/callback`

5. Add the Google OAuth client ID and secret to Vercel project `ekhaya-commerce-platform`, for Preview only, scoped to branch `feature/ekhaya-elevate-ai-marketing`:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`

Do not add these credentials to Production or Development. Never commit them or paste them into chat.

## APIs and scopes

- Google Analytics: enable **Google Analytics Data API**. Ekhaya requests `https://www.googleapis.com/auth/analytics.readonly`.
- Google Business Profile: Ekhaya requests `https://www.googleapis.com/auth/business.manage`.

Google Business Profile API access is separately restricted. Google requires a developer project to request and receive API access before the Business Profile API can be used. OAuth connection alone does not bypass that approval. See:
- https://developers.google.com/my-business/content/prereqs
- https://developers.google.com/my-business/content/basic-setup

## Environment variables

Already configured on the isolated Preview branch:
- `GOOGLE_REDIRECT_URI`
- `GOOGLE_TOKEN_ENCRYPTION_KEY` (sensitive; generated specifically for this integration)

The application encrypts OAuth token payloads with AES-256-GCM before storing them in the isolated Elevate Neon database. Each merchant connection is keyed by the authenticated Ekhaya user ID and service.

## Current implementation boundary

The current feature provides:
- Connect Google Account buttons for Business Profile and Analytics.
- OAuth state validation and one-time state consumption.
- Offline consent to request refresh tokens.
- Encrypted token storage.
- Per-merchant connection status and disconnect controls.

It does not yet import Analytics reports, list Business Profile locations, or publish/update Google Business Profile content. Those API operations should be added only after OAuth connection and the relevant Google API access have been verified.
