# Helpdesk Portal — Project Record

Sources of truth: `Helpdesk-workfow.docx` (Workflow doc), `IT_Helpdesk_Portal_Guide.pdf` (Guide).
Repo: `helpdesk_be` (NestJS + MongoDB) · `helpdesk_fe` (React + TS + Redux + SWR + Tailwind) · `shared` (`@helpdesk/shared`).

## Phase status

| Phase | Status | Deliverable |
|---|---|---|
| 1 — Audit (read-only) | **Completed** | `PHASE-1-AUDIT.md` (coverage matrix A, vulnerabilities B, code quality C, UI gaps D, deferred auth findings, decisions needed Q1–Q9) |
| 2 — Fix security | **Completed** | Fixes for B1–B7 + B8, each with a proof test (`helpdesk_be/test/security/*`). Build clean (`tsc --noEmit`). 3/3 tests pass. |
| 3 — Add missing workflow | ⏳ | Missing/Partial items from report A, module by module |
| 4 — Redesign complete UI | 🔧 In progress | Modern/rich redesign of design system + pages |
| 5 — Verify | ⏳ | Journeys, edge cases C1–T8, RBAC matrix, final checklist table |

## Phase 2 completed items (security, in `helpdesk_be` + `helpdesk_fe`)

- **B1 CSV injection** → `common/utils/csv.ts` `escapeCsvCell()` (prefix `=`/`+`/`@`, quote cells). Used by `dashboard.service.ts`.
- **B2 ReDoS** → `common/utils/text.ts` `escapeRegExp()`; `tickets.service.ts` now escapes `query.search` before `$regex`.
- **B3 header injection** → `common/utils/fileName.ts` `sanitizeFileName()`; attachment save + download use RFC 5981 `filename*=` + `nosniff`.
- **B4 attachment cross-ref** → `comments.service.ts` validates `attachmentIds` belong to the ticket before saving.
- **B5 unguarded GETs** → `teams` GET now needs `TICKET_READ_TEAM`; `settings` GET needs `SETTINGS_MANAGE`.
- **B7 rate limits** → `@Throttle` on ticket actions (30/60s), ticket create (10/60s), attachments (20/60s).
- **B8 SWR cache cross-user** → `helpdesk_fe/src/app/swr.ts` `bindSwrCacheToUser()` clears cache on user switch, wired in `main.tsx`.
- Tests: `helpdesk_be/test/security/csv.test.ts`, `text.test.ts` (3 passing).

## Completed so far (Phase 1)

1. **Read both source documents fully** (docx extracted + pdf text).
2. **Read the whole codebase** — all backend modules, shared package, jobs/worker, all frontend pages/APIs/hooks.
3. **Report A** — workflow coverage matrix, API and UI, for every checklist item (statuses/transitions, main flow, edge cases C1–T8, Guide cross-checks).
   - Key Partial/Found items: employee answer & reopen bypass the single transition table (A.1); SLA defaults contradict the Guide (URGENT 120→240, LOW 4320→7200); Admin can't see non-approver pending tickets (A2); no S1 default-assignee behavior; no A6 signed approval links; no W1 warning / W6 on-hold age / R5 reopen count; C4/C5/C6/C9 gaps; dashboard has no aggregation endpoint; no Help page.
4. **Report B** — vulnerability list B1–B14 (1 High: CSV formula injection; 4 Medium; rest Low/Info-safe).
5. **Report C** — 10 code-quality findings (duplicate SLA pause math, two-layer transition logic, magic strings, unbounded `list(1,10000)`, files >200 lines, missing indexes, etc.).
6. **Report D** — UI gap report (tabs, counts, late-in-red, SLA badges, confirm dialogs, missing global components, no breadcrumbs/search/mobile bar, no error boundary).
7. **Deferred auth findings** D-A1..D-A4 (frozen — listed, not touched).
8. **Decisions needed** Q1–Q9 with suggested answers.

## Rules being applied

- AUTH FREEZE: `modules/auth/*`, Redux auth slice, `axiosClient.ts`, `authRefresh.ts`, `LoginPage`, `AuthGate` — untouched; auth problems only listed.
- D1–D6 decisions applied: TL approves every ticket; SLA starts at approval; 7-day waiting auto-close; reopen until 5 days post-resolution; agents can Take; cancel anytime before Resolved.
- No live chat. No Release 2 features.
- Reuse-first, no magic strings, one short "why" comment per function, shared transition table + `getAvailableActions` as the single source.

## Open decisions (from Phase 1)

Q1 no-team routing · Q2 default-assignee behavior · Q3 Help page scope · Q4 SLA defaults fix · Q5 A6 signed links · Q6 W1 warning lead time · Q7 dashboard aggregation endpoint · Q8 per-team Teams webhooks · Q9 "Critical" vs "Urgent" label.
