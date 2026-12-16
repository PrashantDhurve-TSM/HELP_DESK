# Phase 1 — Audit Report (read-only)

Project: `C:/Users/GRIM/Desktop/Helpdesk` (`helpdesk_be` NestJS + MongoDB, `helpdesk_fe` React/TS/Redux/SWR/Tailwind, `shared` = `@helpdesk/shared`)
Sources of truth: `IT_Helpdesk_Portal_Guide.pdf` (the Guide), `Helpdesk-workfow.docx` (the Workflow doc, "draft of 10 December 2026").
Conflict rule applied: Workflow doc wins on approval/assignment; Guide wins elsewhere. Decisions D1–D6 applied as specified.

## Assumptions

- A1. `Priority.URGENT` in code = "Critical" in the Guide; `Priority` values Low/Medium/High/Urgent kept.
- A2. Auth module is frozen exactly per the constraint: `modules/auth/*`, Redux auth slice, `axiosClient.ts`, `authRefresh.ts`, `LoginPage`, `AuthGate` are not touched; auth findings are deferred only.
- A3. D1–D6 are treated as final: TL approves **every** ticket (Guide's "manager approval for some categories" is superseded by D1).
- A4. Category "config file" = seeded `Category` docs (extraQuestions JSON) + `SettingsService`, per existing architecture (reuse-first rule), not a new JSON file.
- A5. SLA clock starts at approval (D2); `slaStartAt` set in `approve()` is the reference.
- A6. No live chat — only info-request, updates, public replies, private notes (Workflow doc §1).
- A7. No automated test framework exists yet (no `*.spec.ts` in be/fe, no jest/vitest config); Phase 5 tests will be added in a later phase.
- A8. Team routing: `Category.defaultTeam` → `Team`; "no team" means category has no active default team.

## A. Workflow coverage matrix

Legend: **OK** = implemented and matches docs · **Partial** = partially implemented / deviation noted · **Missing** = not implemented.

### A.1 Statuses & transitions (API)

| Item | Status | Where | Notes |
|---|---|---|---|
| All 11 statuses | OK | `shared/src/enums.ts` | NEW…REOPENED all defined |
| One shared transition table | OK | `shared/src/transitions.ts` | `TICKET_TRANSITIONS`, used by `canTransition` |
| Table validated server-side | OK | `ticket-workflow.service.ts` `transition()` | 409 + version guard, nothing saved on illegal move (X5) |
| New → Pending approval (system) | OK | `tickets.service.ts` `create()` | atomic counter + version bump |
| Pending → Open / Rejected | OK | `approve()` / `reject()` | approver = team TL (fallback Admin) |
| Cancel from 5 statuses (requester, pre-Resolved) | OK | `cancel()` + transition table | D6 honored |
| Open → In progress (assignee) | OK | `start()` | `assertAssignee` |
| In progress → Waiting / On hold / Resolved | OK | `infoRequest`/`answer`/`hold`/`resolve` | question and reason+note required |
| Waiting → In progress (employee answer) | **Partial** | `comments.service.ts` `resume()` | Bypasses `canTransition` table (direct `updateWithVersion`); transition table only lists AGENT/TL/ADMIN for this move — employee path works but is not in the single table |
| Reopened → In progress | **Partial** | `reopen()` | Second hop sets IN_PROGRESS with raw `$set`, bypassing table (table allows only SYSTEM/ADMIN) |
| Resolved/Closed → Reopened within 5 days | OK | `reopen()` | window check + reason required (D4, R2) |
| Anything else → 409 | OK | `transition()` | `canTransition` gate |

### A.2 Main flow steps (API + UI)

| Step | API | UI | Notes |
|---|---|---|---|
| Sign in | OK (frozen) | OK | local login; MS SSO deferred |
| Pick category, form, files | OK | OK | `ticketCreateSchema`; NewRequestPage with category cards + dynamic questions |
| Validate, number HD-xxxx | OK | — | atomic counter (`CounterRepository.next`) |
| Save answers + route to team | OK | — | category → defaultTeam |
| Set Pending approval, notify TL | OK | — | `APPROVAL_REQUIRED` in-app+email+Teams |
| TL approve (SLA starts) / reject (comment) | OK | OK | `slaStartAt` + due dates at approval (D2); ApprovalsPage has both actions |
| TL assign same-team agent / agent "Take it" | OK | OK | active + same-team check (S2); take/assign forms in TicketActions |
| Agent starts, sets priority/category | OK | OK | `update()` recalcs deadlines (W3) |
| One question (SLA pause) / answer (resume) | OK | OK | `pausedAt` shift of both due dates |
| Updates + private notes | OK | OK | separate tabs; notes staff-only |
| Resolve (3-day timer) | OK | OK | resolution block + auto-close job |
| Rate 1–5 and close / auto-close / reopen | OK | OK | StarRating inline on detail page |

### A.3 Edge cases

| ID | Status | Where | Notes |
|---|---|---|---|
| C1 | OK | zod + `errors.*` in NewRequestPage | field-level errors, nothing saved |
| C2 | OK | `common/utils/fileType.ts` | real content sniffing (`file-type`), 10 MB limit in controller + service |
| C3 | OK | `idempotencyKey` header + unique sparse index | second submit returns existing ticket |
| C4 | **Missing** | FE | form state lost on sign-in/expiry; no draft persistence |
| C5 | **Partial** | `tickets.service.ts` `create()` | falls back to first configured office, but **no Admin alert** to fix the profile |
| C6 | **Partial** | `create()` | no TL → Admin becomes approver (alert = approval notification, OK); **no active team → ticket creation fails 409** instead of routing to Admin |
| C7 | OK | `slaCalculator.ts` | acceptance not gated on office hours |
| C8 | OK | `resolveApprover()` | requester-is-TL → Admin fallback |
| C9 | **Partial** | `notification.service.ts` | ticket persists and can be resolved, but `notify()` does not check `isActive` — deactivated users still get emails |
| A1 | OK | `rejectionSchema` min-3 comment | |
| A2 | **Partial** | `approvals.service.ts` | list sorted by age, but scoped to `approver = user.id` — **Admin cannot see tickets they are not the approver of** |
| A3 | OK | Admin as approver can decide; event recorded | |
| A4 | **Partial** | version check wins first | loser message is generic "Ticket changed; refresh and retry", not "already decided" |
| A5 | OK | same version guard as A4 | |
| A6 | **Missing** | `email.adapter.ts` | emails carry **no signed/expiring/single-use approval link**; A6 handling not implemented |
| A7 | OK | REJECTED is terminal in transition table | |
| A8 | OK | category change sets OPEN, no re-approval | event recorded |
| S1 | **Missing** | `Team.defaultAssignee` unused | unassigned tickets just sit; no default-assignee behavior |
| S2 | OK | `assign()` | only active same-team members |
| S3 | OK | version guard | take-vs-assign race → 409 to loser |
| S4 | OK | `UserLifecycleService` → `releaseAgentTickets()` | tickets back to queue, TL notified |
| S5 | OK | `assign()` | status/SLA untouched, event + notify |
| S6 | OK | `update()` | team moves, assignee cleared |
| S7 | OK | permissions | AGENT lacks `TICKET_ASSIGN`; `take()` is self-only |
| W1 | **Partial** | `closeExpired()` | 7-day auto-close exists (D3) but **no warning notification** before close and waiting age not surfaced |
| W2 | OK | `reply()` | replies never change status |
| W3 | OK | `update()` | deadlines recalced; `calculateSlaState` can flip Late immediately |
| W4 | OK | `resolutionSchema` both required | |
| W5 | OK | TicketConversation tabs | note tab visually distinct, helper text "staff only", no conversion path |
| W6 | **Missing** | dashboard | on-hold age not shown anywhere |
| W7 | OK | upload endpoint | same checks apply |
| R1 | OK | `closeExpired()` 3 days | |
| R2 | OK | `reopen()` | |
| R3 | OK | `reopen()` | inactive assignee → unassigned queue |
| R4 | OK | `close()` rating check + version | |
| R5 | **Missing** | `reopenCount` stored | **not shown to TL** in any UI |
| R6 | OK | cancel blocked from RESOLVED | |
| X1 | OK | `scopeFilter` on get/list/export | 404, not 403 |
| X2 | OK | `comments.list()` filter + staff-only events | notes excluded from employee views/exports; not in notification messages |
| X3 | OK | team scope for AGENT/TL | |
| X4 | OK | JWT strategy re-loads user each request | role changes apply immediately |
| X5 | OK | transition gate | no event saved on rejection |
| X6 | OK | `override()` | valid transitions only, reason + audit event (staff-only) |
| T1 | OK | `sendWithRetry` 3 attempts, logged | flow never blocks |
| T2 | **Partial** | jobs | catch-up happens on next cron tick (hourly) — delayed after downtime; no uptime alert |
| T3 | OK | `updateWithVersion` everywhere | |
| T4 | OK | UTC storage, office TZ working-hours math, pause/resume shifts | |
| T5 | OK | office recorded at creation | |
| T6 | OK | mapping changes don't touch existing tickets | |
| T7 | OK | atomic upsert counter | |
| T8 | OK | no delete endpoints anywhere | |

### A.4 Guide cross-checks (non-approval items)

| Item | Status | Notes |
|---|---|---|
| SLA values (Critical 30m/4h, High 2h/1d, Medium 4h/3d, Low 1d/5d) | **Partial** | Defaults in `settings.service.ts`: URGENT solve=120 min (should be 240 working min), LOW solve=4320 (should be 7200). Admin-configurable, but shipped defaults contradict the Guide |
| SLA states On track / Due soon / Late | OK | job + `SlaBadge`-equivalent missing in lists (UI gap) |
| Notifications per Guide event table | **Partial** | Teams uses one global `TEAMS_WEBHOOK_URL` — no per-team channels; "status changed" email not sent for every status change |
| Admin dashboard (tickets/day, SLA met, backlog by age, avg rating, filters, CSV) | **Partial** | backend has no aggregation endpoint; CSV exists but only 7 columns, no filters; frontend Dashboard is counts-only |
| 8 categories + extra questions + default teams | OK | seeded in `all.seed.ts` |
| Help page (5 starter articles) | **Missing** | in Guide week 4 plan; not in Phase 4 page list — see Decisions |

## B. Vulnerability report

| # | Severity | Location | Exploit (one line) | Fix (one line) |
|---|---|---|---|---|
| B1 | **High** | `dashboard.service.ts` `csv()` | CSV formula injection: title/description values starting with `=`, `+`, `@`, `-` execute on open in Excel (data exfiltration) | escape cell values (prefix `'` or wrap per CSV spec) in a shared CSV-escaper |
| B2 | **Medium** | `tickets.service.ts` `list()` | ReDoS: `query.search` passed raw to `$regex` — a crafted search string (e.g. `(a+)+$`) hangs the query | escape regex metacharacters + cap length before building `$or` |
| B3 | **Medium** | `attachments.controller.ts` `download()` | Header injection: stored `fileName` (attacker-controlled at upload) is interpolated into `Content-Disposition` with CRLF | sanitize filename; use `filename*=` RFC 5981 form |
| B4 | **Medium** | `comments.service.ts` `create()` | `attachmentIds` are not validated to belong to the ticket / be visible — staff can reference other-team attachment ids in comments | validate each attachment id against ticket + scope before saving |
| B5 | **Low** | `teams.controller.ts` `list()`, `settings.controller.ts` `get()` | unguarded GETs expose team structure / office config to any authenticated role | add `@RequirePermissions` or intentionally mark public (decision) |
| B6 | **Low** | `tickets.controller.ts` `get()`, `approvals.service.ts` | raw Mongoose docs returned — leaks internal fields (`version`, `idempotencyKey`) in ticket views | whitelist fields via mapper |
| B7 | **Low** | write endpoints generally | only the global throttler (100/60s) — no dedicated rate limits on create/cancel/reopen | add route-level `@Throttle` on mutating endpoints |
| B8 | **Low** | FE `useApi` (no global SWR config) | user switch in same browser can serve the other user's cached tickets (no cache invalidation on auth change) | global SWR config + `cache` clear on `unauthenticated`/user change |
| B9 | Info | `notifications.repository.ts` | n/a | `markRead` already filters by recipient — verified safe |
| B10 | OK | files | real-type sniffing, 10 MB ×2, random storage keys, no static serving, authenticated re-check on download — verified safe | — |
| B11 | OK | injection | `sanitizeMongoInput` strips `$`/`.` keys; zod schemas whitelist fields; No operator injection found in bodies/params | keep |
| B12 | OK | XSS | no raw HTML rendering anywhere (`dangerouslySetInnerHTML` absent); comments render as text | keep |
| B13 | OK | config | helmet, hpp, CORS allow-list, 1 MB body cap, env validation, `.env.example` present, Swagger off in prod | keep |
| B14 | OK | race conditions | double-take / double-approve / double-rate / double-submit all use conditional version updates (first wins, loser 409) | keep |

## C. Code quality report

| # | Finding | Location | Note |
|---|---|---|---|
| C-Q1 | Duplicate pause/resume SLA math | `ticket-workflow.service.ts` `resume()` vs `comments.service.ts` `resume()` | same due-date shifting logic in two places — extract to one helper |
| C-Q2 | Transition logic in two layers | `comments.service.ts` `pause()/resume()` bypass the shared `canTransition` table | employee answer & reopen-complete moves not in the single table (A.1) |
| C-Q3 | Magic strings | `tickets.repository.ts` `releaseAssignee` hardcodes status strings; CSV headers inline in `dashboard.service.ts` | move to shared enums/constants |
| C-Q4 | Wrong layer | `notifications.controller.ts` injects the repository directly (no service) | introduce `NotificationsService` methods |
| C-Q5 | Unbounded fetch pattern | `dashboard.service.ts` ×3: `list(1, 10000)` then in-memory filter | aggregation pipelines |
| C-Q6 | Files > 200 lines | `ticket-workflow.service.ts` (322), `tickets.service.ts` (229), `TicketDetailPage/index.tsx` (~460), `TicketActions.tsx` (~330), `AppShell.tsx` | split in Phase 4 |
| C-Q7 | Dead/duplicated code | `shared/src/mapper.ts` `toTicketView` unused by backend (own `ticket.mapper.ts` exists); `messages.ts` mostly unused | remove or wire up |
| C-Q8 | Readability | `ticket-actions.controller.ts` `resolve`/`override` use `extends never ? never` type gymnastics | inline typed params |
| C-Q9 | No indexes for list filters | no index on `number`/`title` (regex search), no composite for team+priority+createdAt | add schema indexes |
| C-Q10 | No comments-above-functions convention | throughout | apply in Phases 2–3 |

## D. UI gap report

| Page / state | Gap |
|---|---|
| My tickets (`TicketsPage`) | no Open / Waiting-on-me / Closed tabs; no "waiting on me" filter state |
| Agent queue (`QueuePage`) | no "Mine" tab, no counts, late tickets not marked red |
| Team queue | no late-in-red, no SLA badge, no on-hold/aging display |
| Ticket detail | reopen count not shown (R5); waiting/on-hold age not shown; no SLA badge in header; cancel/reject/reopen use inline forms instead of confirm dialogs |
| Dashboard | counts only — missing tickets/day, SLA-met %, backlog by age, avg rating, filters |
| Reports | CSV only, 7 columns, no filters |
| Approvals | admin does not see non-approver pending tickets (A2) |
| New request | no draft persistence across sign-in (C4) |
| Global chrome | no breadcrumbs, no global search in top bar, no mobile bottom bar, notification bell exists (OK) |
| Missing pages | maintenance page; Help (5 articles) — decision |
| Design system | colors hardcoded as hex classes across pages instead of one constants/Tailwind-token source (status/priority/SLA colors duplicated: `statusStyles.ts`, `HomePage.tsx`, `WorkflowProgress.tsx`) |
| Global components | only Button-ish styles + a few exist; missing Modal/DataTable(sort+pagination)/FilterBar/FileUpload-with-progress/Timeline/StarRating/Stepper/Toasts as shared components |
| Error boundary | none |
| Empty states | present on lists (OK) but not "waiting on me" etc. |

## Deferred auth findings (frozen — listed, not fixed)

- D-A1. Local email/password login only; Microsoft SSO from the Guide (X7) not implemented — planned replacement phase.
- D-A2. No account lockout; login throttled 5/60s only; refresh/logout not throttled per-user.
- D-A3. `auth/me` returns full user profile to bearer holder (fine); password rules not defined anywhere (no passwords stored — local admin creds are seeded users).
- D-A4. Access token payload carries role+teamId (stale between requests is mitigated by per-request DB lookup — OK, no action).

## Decisions needed

| # | Question | Suggested answer |
|---|---|---|
| Q1 | C6: category with no active team — block creation (current) or route to Admin per Workflow doc? | route to Admin (add `adminRouting` fallback team or approver-only routing) |
| Q2 | S1: does "goes to the team's default assignee" mean auto-assignment or fallback display? | auto-assign `team.defaultAssignee` if active, else leave unassigned |
| Q3 | Build the Guide's Help page (5 starter articles) though it's absent from the Phase 4 page list? | include as a static page, exclude from redesign |
| Q4 | Fix the SLA defaults (URGENT 120→240, LOW 4320→7200) to match the Guide? | yes, update seed + defaults |
| Q5 | A6: signed expiring single-use approval links — build now (in checklist) or defer with email-button stub? | build: `GET /approvals/:id/link` (confirm page) + `POST /approvals/:id/link` (decide), HMAC-signed, 15-min TTL, single use |
| Q6 | W1 "warning" for 7-day waiting auto-close — notify how far ahead? | warning at day 5 (configurable) |
| Q7 | Admin dashboard aggregations (tickets/day, SLA-met %, backlog by age, avg rating) — build new `/dashboard/stats` aggregation endpoint? | yes |
| Q8 | Teams alerts: single global webhook (current) vs per-team webhooks (doc says team channel)? | per-team webhook field on `Team` doc |
| Q9 | Keep priority label "Urgent" (code) vs "Critical" (Guide) in UI? | UI label "Critical", enum stays `URGENT` |

---

**Files changed (Phase 1):** `PHASE-1-AUDIT.md` (this report) — no code changes, per read-only constraint.
**How to run/test:** none for Phase 1; next phase adds failing tests first.
**Ready for next.**
