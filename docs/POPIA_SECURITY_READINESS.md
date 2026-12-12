# POPIA & Merchant Data Protection — Release Readiness

**Scope:** Ekhaya Hub, Ekhaya POS, Ekhaya Price Checker and Ekhaya Elevate only.  
**Status:** In progress — this document is a control plan, not a compliance certificate.  
**Owner contact:** hello@ekhayatech.co.za

## Purpose

Make privacy and merchant-data protection an implemented, tested and documented release requirement across the four Ekhaya services. Do not describe the platforms as fully POPIA-compliant or guarantee absolute security until the relevant controls have been implemented, evidenced and reviewed.

## Legal and operational framework

Use the Protection of Personal Information Act 4 of 2013 (POPIA), applicable regulations and current Information Regulator guidance as the baseline. In particular:
- Section 19: identify foreseeable risks; establish and maintain appropriate safeguards; regularly verify them; update them when risks or deficiencies change.
- Section 20: persons processing information on behalf of a responsible party must act with its knowledge or authorisation and maintain confidentiality.
- Section 21: written operator arrangements must address security measures; operators must notify the responsible party immediately when there are reasonable grounds to believe information was accessed or acquired by an unauthorised person.
- Section 22: the responsible party must notify the Regulator and affected data subjects of a security compromise as soon as reasonably possible, subject to the Act.

Official references:
- [POPIA — South African Government / Justice](https://www.justice.gov.za/legislation/acts/2013-004.pdf)
- [Information Regulator: Handling of Security Compromises](https://inforegulator.org.za/2025/08/19/fact-sheet-handling-of-security-compromises/)

## Current evidence snapshot

This is limited to source code inspected in the Ekhaya commerce-platform repository. It does not establish the security posture of all four products or of live production infrastructure.

| Control | Evidence seen | Status |
|---|---|---|
| Hub tenant isolation foundation | Initial schema enables RLS on stores, memberships, domains, products, customers, orders and order items; policies use store membership checks. | Present in inspected migration; negative cross-tenant tests still required. |
| Hub staff permissions | Several customer/order/product policies allow all store members to manage records. | Review required; least-privilege roles not yet demonstrated. |
| Price Checker user isolation | Profiles, subscriptions, marketplace connections and usage policies scope rows to auth.uid(); operational cache/queue tables are revoked from anon/authenticated. | Present in inspected migration; test against live schema and all endpoints. |
| Secret scanning | GitHub Actions Gitleaks workflow exists. | Configured; latest workflow results not yet reviewed. |
| Dependency and code scanning | Workflow includes npm audit, build, lint and CodeQL. | Configured; latest successful run not yet evidenced. |
| Privacy notice | POPIA-oriented privacy notice exists on a feature branch. | Draft; legal identity, controller/operator roles and processing disclosures require final review. |
| Incident response | Security reporting instructions exist. | Needs a named accountable response process, register, escalation and tabletop test. |
| Encryption, backups, retention and vendor contracts | Not established by the source files inspected so far. | Evidence required; do not claim complete. |

## Mandatory workstreams

### A. Data inventory and role mapping
- Create a data map for each of the four services: data categories, data subjects, purposes, collection points, storage locations, access roles, recipients, retention periods and deletion path.
- Map merchant business data separately from personal information about merchants' customers, employees and other users.
- Decide and document, with legal review, when Ekhaya Technologies is a responsible party and when it is an operator acting for a merchant. Do not assume one role applies to every processing activity.
- Record cross-border hosting, support access, subprocessors and transfers.

### B. Tenant isolation and access control
- Test that Merchant A cannot read, change, export or delete Merchant B's records by changing IDs, URLs, API payloads or storage paths.
- Apply least-privilege permissions for owner, administrator, manager and staff roles.
- Ensure staff cannot change store ownership, billing, access controls or sensitive customer/order data unless explicitly authorised.
- Audit server routes, edge functions, background jobs, admin tools, exports and storage policies; RLS alone is not sufficient if privileged service-role code bypasses it.
- Review all SECURITY DEFINER functions, views, triggers and RPCs for unintended privilege escalation.
- Never expose service-role keys or other secrets in browser code, logs or source control.

### C. Encryption, secrets and backups
- Verify HTTPS/TLS for all public and service-to-service traffic.
- Verify database, object storage and backup encryption at rest with provider evidence and configuration review.
- Verify backup frequency, access restrictions, restoration procedure and recovery test.
- Keep secrets in managed secret stores; rotate exposed or stale credentials; use least-privilege service credentials.
- Avoid storing card or bank authentication credentials; use payment providers for payment handling.

### D. Logging and monitoring
- Record security-relevant events: authentication failures, role changes, staff invitations/removals, exports, sensitive record access where appropriate, administrative actions and suspected abuse.
- Exclude passwords, access tokens, payment credentials and unnecessary personal information from logs.
- Restrict log access and define retention.
- Alert on suspicious access patterns and repeated authorisation failures.

### E. Operator and supplier governance
- Inventory hosting, database, email, analytics, support, payment and other subprocessors used by each service.
- Obtain and review current privacy/security terms, data location information, subprocessors and incident notification commitments.
- Put appropriate written operator agreements in place where POPIA section 21 requires them.
- Document instructions, confidentiality, safeguards, breach escalation, deletion/return and audit cooperation.

### F. Data subject and merchant rights
- Publish an accurate privacy notice describing each service and its processing purposes.
- Provide a clear privacy contact and verified request process for access, correction, objection, deletion where legally permitted and complaints.
- Define account closure, export, retention and deletion workflows, including backups and lawful retention exceptions.
- Separate a merchant's rights in its own business account from requests made by the merchant's customers about their personal information.

### G. Incident response
- Name the Information Officer / responsible privacy lead and escalation contacts; confirm registration and details with the Information Regulator as applicable.
- Maintain an incident register and a documented response playbook.
- Require internal escalation immediately; require operators and suppliers to notify Ekhaya promptly under written arrangements.
- Assess scope, containment, evidence preservation, risk, affected data subjects and legal notification duties.
- Prepare regulator and data-subject notification templates; notify as soon as reasonably possible when section 22 applies.
- Run a tabletop exercise before release and record lessons/actions.

### H. Security & Privacy Centre
Create a merchant-facing Security & Privacy Centre within account settings, shared consistently across the four products, containing:
- Plain-language explanation of protections and their limits.
- Merchant/team access and role-management entry points.
- Privacy notice and data-processing information.
- How to submit access, correction, export, deletion and privacy complaints.
- Data retention/account closure information.
- Security incident contact details and status communications where appropriate.

Only display controls and claims that are implemented and verified. Do not imply that a dashboard feature itself proves legal compliance.

## Release acceptance gates

The four-product release is blocked until:
1. Each product has a completed data inventory and responsible-party/operator role assessment.
2. Cross-tenant and role-based access tests pass, including API, background job, storage and export paths.
3. Encryption in transit/at rest and backup/restore evidence is recorded.
4. Vendor/operator register and required written agreements are reviewed.
5. Privacy notice and customer-facing disclosures are reviewed by a South African privacy/legal professional.
6. Data subject request and deletion/retention procedures are operationally tested.
7. Incident response roles, register, notification workflow and tabletop exercise are complete.
8. Security scanning and build/test workflows pass for the exact release candidate.
9. Merchant-facing Security & Privacy Centre is available with accurate, verified information.

## Live Supabase audit findings

A read-only audit of the two connected Supabase projects is recorded in `docs/LIVE_SUPABASE_SECURITY_AUDIT_2026-12-12.md`. Findings include leaked-password protection disabled on both projects, SECURITY DEFINER RPC functions requiring individual review, and 22 Price Checker public tables flagged as RLS-enabled with no policies. These findings are not automatically vulnerabilities: grants, function logic and intended public use must be reviewed before changes. Do not bulk-revoke RPC grants or add blanket policies.

The audit only covers two connected Supabase projects. Repository/database mapping for POS and Elevate remains outstanding. No production database settings, grants, policies or schemas were changed during the audit.

## Evidence register

For every control, record: service, repository, branch, commit SHA, environment, test method, result, date, reviewer and remediation ticket. A code pattern or configured workflow is not proof of a successful live test.

## Scope and deployment guardrails

- This workstream covers only Ekhaya Hub, Ekhaya POS, Ekhaya Price Checker and Ekhaya Elevate.
- Implement and verify on feature branches. Do not create Vercel preview deployments or production deployments.
- Do not change production DNS or merge to production without the owner's separate explicit approval.
- The final coordinated release still requires the exact approval word **APPROVE** and the established OTP process.
