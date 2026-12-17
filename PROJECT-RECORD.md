# Helpdesk Portal — Project Record

Sources of truth: `Helpdesk-workfow.docx` (Workflow doc), `IT_Helpdesk_Portal_Guide.pdf` (Guide).
Repo: `helpdesk_be` (NestJS + MongoDB) · `helpdesk_fe` (React + TS + Redux + SWR + Tailwind) · `shared` (`@helpdesk/shared`).

## Phase status

| Phase | Status | Deliverable |
|---|---|---|
| 1 — Audit (read-only) | **Completed** | `PHASE-1-AUDIT.md` (coverage matrix A, vulnerabilities B, code quality C, UI gaps D, deferred auth findings, decisions needed Q1–Q9) |
| 2 — Fix security | **Completed** | Fixes for B1–B7 + B8, each with a proof test (`helpdesk_be/test/security/*`). Build clean (`tsc --noEmit`). 3/3 tests pass. |
| 3 — Add missing workflow | ⏳ In progress | Missing/Partial items from report A, module by module (A2, Q4, C9, S1, C-Q1, W6 done) |
| 4 — Redesign complete UI | 🔧 In progress | Modern/rich redesign of design system + pages (admin SLA editor, pinned 240px gradient sidebar + breadcrumb top bar, Teams/Categories full CRUD, Approvals card grid) |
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

## Phase 3 session log (workflow completion)

- **A2 Admin approvals** → `approvals.service.ts`: Admin lists **all** pending tickets by status; TLs still scoped to `approver = user.id`. (Closes audit A2.)
- **Q4 SLA defaults** → `settings.service.ts` defaults + `all.seed.ts` now match Guide §6.4: URGENT 30m/4h, HIGH 2h/1d, MEDIUM 4h/3d, LOW 1d/5d (working minutes).
- **C9 deactivated recipients** → `notification.service.ts` skips email/Teams when recipient is inactive (in-app record still created).
- **S1 default assignee** → `ticket-workflow.service.ts` `approve()` now auto-assigns the team's active `defaultAssignee` (only when the ticket is unassigned); assignee gets an ASSIGNED notification, requester still gets APPROVED. New `defaultAssigneeFor()` helper.
- **C-Q1 duplicate pause/resume math** → extracted `pauseResumeUpdate()` in `common/utils/slaCalculator.ts`; used by both `ticket-workflow.service.ts` `resume()` and `comments.service.ts` resume path. Proof test: `helpdesk_be/test/sla-resume.test.ts` (2 passing).
- **W6 on-hold age** → ticket detail "Details" rail shows "Waiting since" (relative age) for paused tickets; `pausedAt` added to FE `TicketView`.

## Phase 4 session log (UI redesign)

- **Admin SLA editor** → `SlaSettingsPage`: SLA rules table is now editable per-priority (Critical/High/Medium/Low lines: first-reply + solve minutes, 15-min steps, day-target hint), due-soon % kept, one Save button persists via existing `PATCH /settings/sla` (no backend change needed).
- **Layout (sidebar + top)** → `AppShell`: pinned full-height (`inset-y-0 h-full`) dark gradient sidebar, 240px wide / 80px collapsed, active items get gradient pill + icon tile, user card at bottom. Top bar: glass, brand mark + live breadcrumb (`Helpdesk › <page>`), avatar pill on the right, violet accent hairline. Mobile drawer/bottom bar synced. (Earlier float-inset variant caused the sidebar to stack above content; reverted to fixed/pinned.)
- **Teams full CRUD + redesign** → `TeamsPage` card grid: create, manage modal (rename, lead, default assignee, roster add/remove), park/reactivate, delete. Backend: `POST /teams` (exists), `PATCH /teams/:id` extended, new `PATCH /teams/:id/status` (park/reactivate), `DELETE /teams/:id` (409 if any ticket references it), `GET /teams/all` (admin view incl. parked). `teamsApi` extended with `listAll/update/setStatus/remove/removeMember`.
- **Categories full CRUD + redesign** → `CategoriesPage` card grid: create (name/description/default team), manage modal (rename, routing team, intake questions add/remove, park/reactivate), delete. Backend: new `POST /categories`, `PATCH /categories/:id` extended, new `PATCH /categories/:id/status`, `DELETE /categories/:id` (409 if tickets reference it), `GET /categories/all`.
- **Approvals page card grid + `/tickets/:id` fix** → root cause of "page couldn't load": `ApprovalsService.list` returned raw Mongoose docs without the string `id` field, so `Review details` linked to `/tickets/undefined` → 400 → error boundary. Now rows carry `id` + resolved `requesterName`/`teamName`. Redesign: per-card waiting-age chip, priority badge, requester/team names, longest-wait banner.
- **Users page modern redesign + full CRUD** → admin "New user" button opens a **create popup modal** (name/email/role/team/department/office); **filter bar** (debounced search over name/email/department + role + status, all server-side via new `userListQuerySchema`); modern table: gradient avatar chips, role badge swatches (new `roleSwatches` in design system), team name resolution, status pills, per-row Edit (same modal, no email edit) + Deactivate/Reactivate with ConfirmDialog; pagination footer. Backend: `GET /users` now accepts `search/role/isActive` (regex-escaped, C1 rule); rows expose `id`; `usersApi` gained `update`.
- **Q7 dashboard aggregation endpoint** → new `GET /dashboard/stats` (scoped, `DASHBOARD_TEAM`): MongoDB aggregation pipelines for tickets-per-day (14d), backlog by age (0-1d/1-3d/3-7d/7+), SLA met/missed % + avg rating, headline totals. Replaces the C-Q5 unbounded `list(1,10000)` in-memory math on this path; `TicketsRepository.aggregate()` exposes the engine.
- **Dashboard redesign** → KPI strip + 14-day created-tickets bar chart, SLA-performance panel (met % with split bar + rating with stars), backlog-by-age bars, CSV export.
- **KPI strip on top of All Tickets + Reports** → new `components/dashboard/Kpis.tsx` (`DashboardKpis` fetch wrapper + `KpiRow`); Reports page rebuilt as report cards + KPI strip; All Tickets gained the strip and kept its filters.
- **Offices full CRUD + redesign** → card grid (working-day toggles, hours chip, holiday chips), add/edit modal, **new `DELETE /settings/offices/:name`** (T6-safe: tickets keep their recorded office), `settingsApi.removeOffice`.
- **AppShell layout (again)** → screenshot showed the sidebar stacking above content (grid+sticky combo broke). Shell root is now `md:flex` with a `sticky top-0 h-dvh` sidebar and a `flex-1 min-w-0` content column — no grid, no `ml-*` margins.
- Earlier in-session groundwork kept: `RouteErrorPage` + router `errorElement`, FE ticket list rows now expose `id`, TicketDetail error boundary, `formatTicketValue` for enum/array detail rows.

## Phase 4 session log — admin batch (this session)

All open admin decisions implemented with their suggested defaults:

- **Q5 signed approval links** → `GET /approvals/link` (public link-info) + `POST /approvals/link` (single-use decision). `ApprovalLinkService` signs a 15-min TTL JWT; the token is stored on the approval notification and burned on first use. The email/Teams message carries the link. Public `ApprovalLinkPage` at `/approvals/link` renders the approve/reject UI.
- **Q6/W1 auto-close warning** → new `autoCloseWarnDays` setting (default 5); `AutoCloseJob` sends a one-time `AUTO_CLOSE_WARNING` to the requester ahead of the 7-day waiting auto-close; `ticket.autoCloseWarnAt` prevents repeats. Field surfaced on the SLA settings page.
- **Q1/C5/C6 admin routing + alerts** → ticket creation no longer hard-blocks when a category has no active team: it routes to an active admin and fires an `ADMIN_ALERT` to all active admins; a missing office profile also alerts admins instead of silently falling back.
- **Q8 per-team Teams webhooks** → `Team.webhookUrl` (create/update/status), `TeamsAdapter.send(msg, teamWebhookUrl)` falls back to the global `TEAMS_WEBHOOK_URL`; `NotificationService` routes each notification to the team channel. Editable in the Teams manage modal.
- **Q3 Help page** → static 5-article `HelpPage` (How it works / Statuses / SLA / Reopening / Getting help), `/help` in nav for all roles.
- **R5 reopen count in lists** → `TicketTable` gained a Reopens column (×N badge) for staff queues.
- **A4 clearer race-loser message** → version-guard losers now say "Already decided or the ticket changed; refresh and retry".
- **C-Q5** → dashboard `metrics`/`home` converted from in-memory 10k scans to aggregation pipelines / targeted counts (`csv` still streams rows, by design).
- **C-Q9** → ticket schema indexes: `number`, `title`, composite `team+priority+createdAt`.
- **Global top-bar search** → `GlobalSearch` in `AppShell` (debounced, server-side, scoped dropdown → ticket).
- **AppShell layout (final)** → root is a locked `h-dvh overflow-hidden md:flex` frame: `h-full` sidebar + `overflow-y-auto` content column, so the sidebar can never stack above the content again.

- **Approval workflow popup + appoint-on-approve** → ApprovalsPage "Review & approve" opens a modal showing the full request detail (title/description/requester/category/affected) plus an **appoint-to picker** (active agents/leads of the team; default = team auto-assignment). `POST /tickets/:id/approve` now accepts `agentId` (shared `approvalSchema`) — `workflow.approve(user, id, comment, agentId)` validates the agent is active + same-team (409 otherwise), sets `assignee`, SLA start, and team-routed notifications in one atomic transition. Reject keeps its required-comment dialog.
- **Role-aware ticket detail** → backend `get()` now resolves `requesterName/assigneeName/approverName/teamName`; new `WhatHappensNext` banner on the detail page explains "what happens next" per role × status (employee sees "answer to resume" / "rate & close"; agent sees "take + start"; lead sees "assign"; admin sees "override/assign"). **Detail errors are inline with a Reload button** instead of throwing into the route fallback (the "fall back page on refresh" bug).

## Home = Dashboard merge + grouped sidebar (latest session)

- **Dashboard folded into Home** → the Home page keeps its UI as the reference and now renders the trends panel (created-per-day chart, SLA-met %, avg rating, backlog by age) from `GET /dashboard/stats` via a new `TrendsPanel`. The old `DashboardPage` is deleted; `/dashboard` redirects to `/home` so bookmarks still work. Admin shortcut + Reports copy updated accordingly.
- **Grouped sidenavbar** → `navigation.ts` items carry a `group` (`Workspace` / `Insights` / `Manage` / `Support`); `AppShell` renders section headers (hidden when collapsed) so the menu reads top-to-bottom: do work → read numbers → configure → help. Reports + All tickets moved under Insights; Dashboard removed.

## Build status after this session

- `helpdesk_be` `tsc --noEmit` + `nest build`: clean · `helpdesk_fe` `tsc -b` + `vite build`: clean
- Tests: 5/5 passing (`test/security/*` + `test/sla-resume.test.ts`)
- Live smoke-tested on the dev API: `/dashboard` + `/dashboard/stats` aggregations, public `/approvals/link` (401/400 on bad token), office delete/restore, users list filters.

## Still open (next session)

- Phase 3 remaining: C4 draft persistence, C-Q2 (employee answer/reopen bypass the transition table), C-Q3 magic strings, team-scoped SLA badge gaps in lists.
- Phase 4 remaining: global search is role-scoped only (no team-filter param), `FileUpload-with-progress` + `Timeline` components still missing, My-tickets/queue tabs from audit D untouched.
- Decisions answered by the user this batch: Q1 (route to Admin), Q3 (static Help page), Q5 (build), Q6 (warn day 5), Q8 (per-team webhook).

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
