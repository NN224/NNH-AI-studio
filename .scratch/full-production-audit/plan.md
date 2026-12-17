# NNH AI Studio full production audit

Status: ready-for-human
Resume from [progress.md](progress.md). Each numbered checkbox is a checkpoint. No phase has run.
Authority: [owner decision](../../docs/decisions/2026-12-17-audit-handoff.md). Review first, fixes separately.

## Review standard

Read every first-party text file in full, including generated text, docs, comments, translations, config, tests and SQL. No sampling or time cap.
For binaries inspect content, format, integrity, usage and size. Record uninspectable material and limitations. Never expose secrets.
Trace every function, import, export, caller, error path, validation, dead code, unsafe type, cleanup, logging and project convention.
Treat documentation and comments as claims. Preserve owner decisions as requirements. Prove implementation independently.
Record verified behavior, confirmed issue, refuted claim, needs verification, blocked or N/A with reasons and evidence.
For each issue record ID, severity, SHA/path/lines, sanitized evidence, reproduction, root cause, affected flows, customer/business/scale impact,
proposed fix and affected callers, regression test, confidence, verification and remediation status. Separate suggestions from defects.
Critical covers major exposure, data loss or outage. High covers broken core flows, billing errors or serious reliability risk.
Medium covers material degradation. Low covers limited impact. Prioritize by reach and likelihood. Report critical findings immediately.
Keep sensitive evidence outside the repo. Maintain separate coverage, findings, remediation and release decisions.

## 00 — Scope and isolation

- [ ] 00.1 Identify local root, branch, full commit, working changes and candidate target. Preserve other work and distinguish deployed vs candidate.
- [ ] 00.2 Inventory tracked, hidden, generated, binary, symlink and relevant local paths. Record exclusions. Pin hashes and line counts.
- [ ] 00.3 Record runtimes, environment names, services and approved boundaries. Confirm deployed SHA from Railway only with live-read approval.

## 01 — Architecture

- [ ] 01.1 Map browser through Next.js actions, routes, loaders, workers and providers to persistence. Trace reads, writes and trust boundaries.
- [ ] 01.2 Document dependencies, cycles, duplicated responsibilities, shared failures and business logic ownership.

## 02 — Documentation

- [ ] 02.1 Read all records including historical decisions and .ai-docs. Index technical claims with source lines.
- [ ] 02.2 Link each claim to code and required runtime proof. Resolve contradictions or name missing evidence.

## 03 — Build and dependencies

- [ ] 03.1 Review manifests, lockfiles, scripts, transitive dependencies, advisories, unused packages, versions, hooks, CI, env validation and config.
- [ ] 03.2 After isolation approval baseline project gates, strict library checking, lint warnings and unused exports. Preserve sanitized counts and exceptions.
- [ ] 03.3 Compare frozen install with actual Nixpacks/Railway install, build validation, standalone assets, startup, routes and health checks.

## 04 — Authentication

- [ ] 04.1 Trace registration, email verification, login, OAuth, reset, recovery, refresh, concurrent sessions, expiry and logout.
- [ ] 04.2 Verify linking, disconnection, token invalidation, suspension and deletion across sessions and jobs.

## 05 — Tenant isolation

- [ ] 05.1 Map read/write/export/action privileges for accounts, locations, reviews, posts, reports, chats, files, plans, jobs and owner tools.
- [ ] 05.2 Verify expected allow/deny outcomes with isolated synthetic owners, other tenants, anonymous, revoked and limited accounts. Check side effects.

## 06 — Database integrity

- [ ] 06.1 Review every table, column, type, constraint, default, relationship, index, cascade, timestamp, JSON and vector field.
- [ ] 06.2 Trace duplicates, orphan records, partial writes, transactions, retention and deletion. Compare migrations, schema and authorized live metadata.
- [ ] 06.3 Rehearse empty creation and populated upgrades in isolation. Check locks, consistency, drift, privileges and rollback compatibility.

## 07 — Database access

- [ ] 07.1 Inventory Drizzle, browser/server clients, workers, service roles, functions, RPC and storage paths.
- [ ] 07.2 Establish actual roles, ownership, grants, forced RLS, bypass and policies per connection. Record access matrix without assuming exemptions.

## 08 — Server interfaces

- [ ] 08.1 Catalogue each action, endpoint and loader with callers, inputs, ownership, quota, authorization and rate limits.
- [ ] 08.2 Trace responses, caching, errors, logging, timeouts, retries, partial failures and idempotency through storage and back.

## 09 — Google Business Profile

- [ ] 09.1 Trace OAuth, permissions, discovery, pagination, ownership, multiple accounts, reviews, replies, posts, profiles and performance.
- [ ] 09.2 Verify token refresh, disconnect, stale or partial sync, duplicates, quota, timeouts and recovery with fixtures. Count calls per customer.

## 10 — Background jobs

- [ ] 10.1 Reconcile definitions with registrations. Document each trigger, schedule, scope, fan-out, concurrency, queries, external calls and cost.
- [ ] 10.2 Verify retry safety, backlog, cancellation, deleted accounts, partial failure and restart. Trace auto-reply delay end to end.

## 11 — Concurrency

- [ ] 11.1 Map competing syncs, token refresh, replies, duplicate events, quota, plan changes, deletion and multi-device edits.
- [ ] 11.2 Verify constraints, locks, transactions and repeat safety under controlled concurrency and interrupted retries.

## 12 — Resource lifecycle

- [ ] 12.1 Inspect effects, listeners, timers, polling, subscriptions, object URLs, abandoned requests, DOM retention and caches.
- [ ] 12.2 Inspect server pools, globals, maps, streams, payloads and cancellation. Compare repeated journeys and soak memory after cleanup.

## 13 — AI and intelligence

- [ ] 13.1 Map models, prompts, context, business/brand DNA, reports, history, retrieval, embeddings, tools, approvals and structured outputs.
- [ ] 13.2 Verify tenant isolation, untrusted content handling, consent, accuracy, streaming cancellation, failures, fallback, quotas and token cost.

## 14 — Calculation accuracy

- [ ] 14.1 Index scores, ratings, response rates, trends, comparisons, periods, report totals, counters, usage and AI statistics.
- [ ] 14.2 Independently recompute known fixtures including empty, boundary, rounding and time-zone cases. Compare numbers, labels, colors and explanations.

## 15 — Billing

- [ ] 15.1 Map public promises to prices, plan limits, UI, server enforcement and persisted entitlement.
- [ ] 15.2 Verify supported checkout, trial, plan changes, cancellation, expiry, payment failure, refunds, signatures, delayed/duplicate events and reconciliation.

## 16 — Frontend

- [ ] 16.1 Inventory every page, component and hook across onboarding, dashboard tabs, settings, owner and tools.
- [ ] 16.2 Check loading, empty, error, disabled, success, permissions, refresh, navigation, forms, filters, pagination and search.
- [ ] 16.3 Verify desktop/mobile layout, keyboard, focus, labels and contrast. Attach sanitized visual evidence.

## 17 — Languages

- [ ] 17.1 Compare key sets and read every English and Arabic string including errors, emails, reports and image text.
- [ ] 17.2 Verify RTL, plurals, dates, currency, number direction, untranslated copy and stale wording on rendered surfaces.

## 18 — Performance

- [ ] 18.1 Trace bundles, rendering, hydration, re-renders, waterfalls, duplicate calls, N+1, polling, invalidation and stale caches.
- [ ] 18.2 Measure page, query and API timings, payloads and images across data volumes. Rank by customer impact and cost.

## 19 — Public site

- [ ] 19.1 Check all pages, blog, tools, metadata, canonical links, sitemap, robots, structured data, social previews, accessibility and indexing.
- [ ] 19.2 Verify links, performance, marketing and pricing claims against actual capabilities.

## 20 — Privacy

- [ ] 20.1 Map identity, Google data, reviews, tokens, files, AI, billing references, logs, analytics and vectors to storage, readers and vendors.
- [ ] 20.2 Verify retention, deletion, backup handling, secret protection and policy alignment. Separate legal questions from technical evidence.

## 21 — Operations and recovery

- [ ] 21.1 Distinguish liveness from readiness. Verify logs, alerts, quotas, cost, failed jobs and escalation ownership.
- [ ] 21.2 Model provider outages, exhausted connections, deployment and migration failures. Agree RPO/RTO before recovery trials.
- [ ] 21.3 Verify backups and PITR availability. Rehearse isolated restore, integrity validation, rollback and recovery timing.

## 22 — Test assurance

- [ ] 22.1 Map requirements to unit, integration, E2E and golden journeys. Inspect mocks, setup, fixtures, weak assertions, skipped and flaky cases.
- [ ] 22.2 Reconcile expected vs discovered, passed, failed, skipped, todo and undiscovered tests per suite. Record uncovered critical paths.

## 23 — Supabase and scaling

- [ ] 23.1 Model 100/1k/10k/100k customers at 5 and 20 locations each as scenarios only. Separate active users, concurrency, requests and data volume.
- [ ] 23.2 Measure per-location sync frequency × locations × customers plus retries, fan-out, queries, jobs, Google calls, AI tokens, vectors, storage and egress.
- [ ] 23.3 Count pools per process, replicas and rolling overlap. Separate direct, pooled and reserved connections. Measure peaks, CPU, RAM, I/O, locks,
      query latency, index growth, policy cost where applicable, vacuum, vector performance, backup and restore times.
- [ ] 23.4 Agree workload mix, duration, p50/p95/p99, error budget, backlog, saturation, recovery, spend and stop limits before running.
- [ ] 23.5 In approved staging run baseline, load, stress, spike, soak, recovery, growth and concurrent sync. Identify first bottleneck and measurement limits.
- [ ] 23.6 Date official prices and quotas. Model monthly total and per customer for compute, DB, auth, files, egress, Railway, Inngest, AI, email and monitoring.
- [ ] 23.7 Compare current and optimized Supabase, larger compute/replicas, Neon, RDS, other managed and self-hosted PostgreSQL on equal workloads.
      Include reliability, operations, portability, auth/storage replacement, migration cost, margins, upgrade triggers and one evidence-backed recommendation.

## 24 — End-to-end validation and verdict

- [ ] 24.1 Run isolated signup through login, Google link/import, sync, reviews, AI, report, simulated reply/post, quotas, plan change, unlink and deletion.
- [ ] 24.2 Repeat with failures, permission changes and larger datasets. Verify residual data/jobs. Reconcile all paths and hashes with the final target.
- [ ] 24.3 Deliver reports and separate current-release and growth verdicts with tested limits, open risks and next actions.

## Deliverables and proposed acceptance

Produce an executive summary, coverage ledger, architecture, findings, access, DB, performance, integrations, AI, provider decision,
capacity, cost, recovery, test coverage, remediation roadmap and verdict. Link underlying phase evidence instead of duplicating it.
GO requires complete scope, core journeys, isolation, billing, integrity, recovery, monitoring, production-equivalent build, required tests,
agreed workload and matching release evidence. NO-GO for critical issues, unaccepted highs, mandatory failures or unresolved essential proof.
CONDITIONAL GO only for explicitly accepted bounded residual risks with owner, deadline and controls. Never certify untested scale.
After separate approval prioritize isolation, integrity/billing, stability, races/leaks, integrations/jobs, database, scale/cost,
calculations, UI and debt. Reproduce, add regression coverage, fix root cause, verify original case and affected gates, review evidence.
