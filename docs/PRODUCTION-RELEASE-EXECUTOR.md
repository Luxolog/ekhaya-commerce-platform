# Ekhaya Price Checker production release executor

This release workflow is manual and is not active until the pull request is reviewed, merged, and the GitHub `production` Environment is configured.

## Approval requirements

Request an OTP from the secured Ekhaya Hub deployment approval endpoint for project `ekhaya-commerce-platform`, environment `production`, and the full 40-character commit SHA. The exact word `APPROVE` is required both when requesting/verifying the OTP and when manually starting this workflow.

OTP is delivered to both approved inboxes:
- `gozongo@live.com`
- `luxolog@ekhayatech.co.za`

The central approval record is bound to this exact project, immutable Vercel project ID, environment and commit SHA. It expires after 10 minutes, permits no more than five verification attempts, and is consumed once by the release workflow.

## Required GitHub Environment configuration

Create a `production` environment in this repository with required owner/authorised reviewer approval. Ensure the configured reviewer arrangement permits the repository owner to approve their own manually initiated release if the owner is the sole authorised operator.

Add environment secrets:
- `VERCEL_TOKEN`: dedicated Vercel token with access to the Price Checker project/team.
- `SUPABASE_SERVICE_ROLE_KEY`: service-role/secret key for the central Ekhaya Hub approval database. Store only as an environment secret.

Add environment variables:
- `SUPABASE_URL`: `https://rlylfwvxxdxzmicxjbiy.supabase.co`
- `VERCEL_SCOPE`: `luxolog`

## Release

Start **Approved Price Checker production release** from `main`, provide exact `APPROVE`, approval request ID, and the same full commit SHA. The workflow checks main ancestry, verifies the fixed Vercel project identity, and builds the exact approved source without deploying. It then atomically consumes the approval and deploys the already-built output to Vercel project `ekhaya-commerce-platform`.

A failed build happens before the approval is consumed. A deployment failure after successful approval consumption requires a fresh OTP approval for a retry.

## Activation blockers

This remains an unmerged draft change. Before activation, audit and disable every alternate production path including Vercel Git auto-production deployments, deploy hooks, API/CLI access and other connected integrations. Preview deployments may continue only if they cannot be promoted or aliased to production without this approval process.
