# Ekhaya Technologies — Unified Release Tracker

**Purpose:** Maintain one living register of Ekhaya Technologies projects, integrations, verification and the eventual coordinated release.

**Last updated:** 12 December 2026  
**Tracker home:** [ekhaya-commerce-platform](https://github.com/Luxolog/ekhaya-commerce-platform)  
**Coordination branch:** `chore/unified-release-tracker`

## Release policy

- Build and test projects on their own feature branches or repositories.
- Do not deploy individual projects while the coordinated release is being prepared.
- Do not create Vercel preview deployments, production deployments, merge to a production branch, or change production DNS without the owner's explicit approval.
- Production deployment requires the exact approval word **APPROVE** and the owner's required one-time passcode process.
- A green build alone is not permission to deploy.
- Keep existing working functionality; prefer integration and targeted fixes over unnecessary rewrites.

## Portfolio register

Statuses below are an initial inventory based on project records available on 12 December 2026. They are not a claim that the latest code in every repository has been inspected or tested. Refresh repository, branch, build and integration evidence whenever work resumes.

| Product / workstream | Repository | Initial status | Release requirement |
|---|---|---|---|
| Ekhaya Technologies main website / commerce platform | [Luxolog/ekhaya-commerce-platform](https://github.com/Luxolog/ekhaya-commerce-platform) | Active coordination repository; policy work is on a separate feature branch | Verify homepage, navigation, service routes, account flows, footer and legal pages |
| Ekhaya Hub / ecommerce | [Luxolog/Ekhaya-ecommerce-](https://github.com/Luxolog/Ekhaya-ecommerce-) | Active development recorded; current branch and latest build need re-checking | Verify merchant onboarding, storefronts, subscriptions, domains, checkout and integrations |
| Ekhaya Business Leads | [Luxolog/Ekhaya-Business-Leads](https://github.com/Luxolog/Ekhaya-Business-Leads) | Active development recorded; current branch and latest build need re-checking | Verify lead allocation, subscriptions, payment/EFT review, uploads and admin controls |
| Ekhaya POS | Repository association to verify | In progress; current implementation and repository mapping need confirmation | Verify merchant setup, POS workflows, payment options, reporting and integration with main site |
| Ekhaya Price Checker | Repository association to verify | In progress; current implementation and repository mapping need confirmation | Verify search quotas, Takealot data, supplier comparison, fees and subscription flows |
| Ekhaya Elevate | Repository association to verify | In progress; current implementation and repository mapping need confirmation | Verify public-facing pages, merchant visibility tools, analytics and main-site integration |
| Coki Driving School / K53 Lux Test | [Luxolog/coki-driving-school](https://github.com/Luxolog/coki-driving-school) | Separate project; latest QA issue previously recorded on Question 5 image | Include only if confirmed in the Ekhaya Technologies coordinated release; otherwise maintain a separate release |
| Robo-Girls | [Luxolog/Robo-Girls](https://github.com/Luxolog/Robo-Girls) | Separate repository; release scope to confirm | Include only if confirmed as part of this release |

## Current known change awaiting integration

- PayFast policy-page work is on `feature/payfast-policy-pages` in the commerce-platform repository.
- That work has not been merged into `main`.
- Build/lint validation and live URL verification have not yet been completed.
- It must be reviewed and tested before inclusion in the coordinated release.

## Release stages and exit criteria

### 1. Intake
For every new build, record:
- Product / workstream name and purpose
- GitHub repository URL
- Working branch and latest commit
- Build date and change summary
- Database, environment-variable and third-party dependencies
- Whether it is in or out of the next coordinated release

### 2. Project completion
- Feature scope is complete or explicitly documented as deferred.
- No secrets are committed; environment variables and required services are documented.
- Database migrations are committed and ordered.
- Authentication, authorisation and tenant boundaries are tested where applicable.
- Payment, email, storage and external integrations have documented test evidence.

### 3. Integration
- Main website navigation and service links resolve correctly.
- Shared account and merchant experiences behave as intended.
- Cross-service data and permissions are checked.
- Domain, subdomain, callback and redirect requirements are documented.
- No duplicate or conflicting implementations are introduced.

### 4. Verification
- Install/build succeeds from a clean checkout.
- Lint, type checks and relevant automated tests pass.
- Critical user journeys are tested end-to-end.
- Mobile and desktop layouts are checked.
- Security, privacy, payment and legal disclosures are reviewed.
- All known blockers are fixed or explicitly accepted by the owner.

### 5. Release candidate
- All included work is merged into the agreed integration/release branch.
- The final commit SHA and included repositories/commits are recorded here.
- A complete regression test is run against that exact candidate.
- Rollback plan, environment configuration and database migration plan are documented.
- Release readiness is reported to the owner for decision.

### 6. Deployment gate
Deployment is **blocked** until the owner explicitly authorises the coordinated release using **APPROVE** and completes the required OTP verification. No automatic deployment or preview deployment is authorised by this tracker.

## Build intake — copy for every new build

```text
Product:
Repository:
Working branch:
Latest commit:
Build date:
What changed:
Dependencies / integrations:
Database migrations:
Environment variables or secrets required (names only; never values):
Tests run and results:
Known issues / deferred work:
Include in next coordinated release? Yes / No / To decide
```

## Update rule

Update this file whenever a project is created, a new build is produced, a feature is completed, a branch is merged, a dependency changes, a test passes/fails, or release scope changes. Record evidence (repository, branch, commit SHA, test result) rather than relying on verbal status alone.

At each update, refresh the portfolio register and the release-stage checklist. Do not mark a project complete or release-ready without current repository and test evidence.
