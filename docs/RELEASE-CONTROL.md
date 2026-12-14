# Ekhaya Release Control

## Source of truth
- `main` is the only production release source for this repository.
- Feature and fix branches are development sources only.
- Never select a deployment branch by recency or by a familiar branch name.
- Every release record must identify the repository, Vercel project, branch, full commit SHA, environment and preview URL.

## Before preview deployment
1. Confirm the intended repository and Vercel project.
2. Confirm the branch contains the requested changes and is based on the current intended integration state.
3. Record the full commit SHA and inspect its changed files.
4. Confirm required GitHub Actions checks passed for that exact SHA.
5. Confirm preview environment variables point to development services and the development database.
6. Obtain explicit preview approval.
7. Deploy only that exact commit SHA.
8. Verify Vercel reports the same repository, branch and SHA; stop if any field differs.
9. Test the preview and record the result.

## Before production deployment
1. Changes must be merged into `main` through a reviewed pull request.
2. Required validation and security checks must pass for the merge commit.
3. Confirm the production deployment source is `main` and the exact SHA is the reviewed merge commit.
4. Confirm production environment variables and production database target.
5. Obtain a separate, explicit production approval.
6. Deploy and verify the resulting production deployment SHA.
7. Record the deployment URL, SHA, approver, test result and rollback reference.

## Non-negotiable safeguards
- Preview approval never authorizes production.
- A READY build is not proof that the correct source was deployed.
- Never deploy a branch or SHA that has not been inspected and approved for that environment.
- Never run production database migrations as part of preview testing.
- Stop on any mismatch; do not silently substitute another branch or commit.
- Keep a release register for every application and deployment.
