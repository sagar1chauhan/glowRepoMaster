# GlowRep → Master Panel: Master Prompt

## How to use this

1. Open Code mode, open `E:\Rasynk\GLowRepMasterpanel` as the workspace.
2. Paste the **Master Prompt** section (everything under the horizontal rule below) as your first message.
3. The agent runs **Phase 0 (recon only, zero edits)** and stops. You read the report, approve or correct it, and only then does it start Phase 1.
4. After each phase it stops and reports. You say "approved, continue" to unlock the next phase.

The decision below is already made. Don't reopen it unless the agent finds hard evidence that contradicts it during recon.

---

## The locked decision

**Option A — the member app lives inside the existing Master Panel frontend, mounted at `/member/*`, as one build, one domain, one deploy. Full-stack (frontend + NestJS backend), not UI-only.**

Why:

- One product, one domain, one login surface, one deploy pipeline. A gym member and a gym staff member should not be two URLs you maintain separately.
- The member UI is already a React app; the Master Panel is already a Vite + React/TS app. Vite consumes JSX directly — the language split is cosmetic, not architectural.
- The real risk is **styling**, not code compatibility: Tailwind v4's preflight resets base HTML elements globally and can silently restyle your Master/Admin/Nodal screens. That is a solvable, well-understood problem (see Phase 2), not a reason to split the product in two.

**Fallback trigger to Option B (separate `member-frontend` app)** — only if, after Phase 2's styling containment, the existing Master/Admin/Nodal screens cannot be kept pixel-identical without invasive edits to their CSS. If that happens: stop, report, and ask before switching. Do not switch on your own.

---

# MASTER PROMPT

You are working in a TypeScript monorepo-ish workspace:

- **Source project (read-only donor):** `E:\Rasynk\GlowRep` — a React member-facing app (JSX + Tailwind v4). It contains the complete set of member screens and features to be extracted.
- **Target project (the one you edit):** `E:\Rasynk\GLowRepMasterpanel` — a Vite + React/TS frontend plus a NestJS backend, with existing Master / Admin / Nodal panels that must keep working exactly as they do today.

## Mission

Port every member-facing feature from GlowRep into the Master Panel product so that a gym member can register, log in, and actually use the app end-to-end against the Master Panel's NestJS backend. "Extract the frontend" alone is not the goal — screens that render and then 404 are a failure.

## Non-negotiables

1. **No edits before approval.** Phase 0 is read-only. After Phase 0 you stop and wait for explicit approval. Same rule at the end of every phase.
2. **Never break existing screens.** Master Panel, Admin, and Nodal panels must look and behave exactly as before. If a change would alter them, stop and ask.
3. **Do not touch `index.css`** (or whatever the existing global stylesheet is). Member styling goes in its own stylesheet, loaded only with the member routes.
4. **No dependency upgrades.** Preserve the lockfile. Add only packages the member app genuinely needs and that are not already present; report each one before installing.
5. **Do not reformat or "clean up" existing files.** Diffs must be surgical and reviewable.
6. **No commits, no pushes, no deploys** unless I explicitly ask.
7. **Never put secrets in source.** Use `.env` / `.env.example` with placeholder names only.
8. **If recon contradicts an assumption in this prompt, report it and stop.** Do not silently improvise a different architecture.

## Phase 0 — Recon and gap report (READ-ONLY, ZERO EDITS)

Read both projects. Produce a written report with these seven sections. Do not create, modify, or delete any file in this phase.

**0.1 — Target frontend inventory**
- Router library and route table (exact file + line).
- Styling approach: global CSS files, CSS modules, CSS-in-JS, any existing Tailwind (version, config, whether preflight is on).
- Path aliases (`@/` etc.), `tsconfig` strictness, whether the build typechecks (`tsc -b` in the build script?).
- State management, data fetching library, HTTP client, auth token storage.
- Vite config: `base`, proxy rules, plugins, env vars.
- Package manager and lockfile.

**0.2 — Target backend inventory**
- NestJS module list and how they're registered.
- Global prefix / API base path, versioning, CORS config.
- Auth: strategy, guard implementation, JWT payload shape, role values, how the token is issued and refreshed.
- Database layer: ORM/driver, migration tool and how migrations are run, naming conventions.
- Existing tables — list every one, and for `attendance` list every column.

**0.3 — Donor app inventory**
- Every route and the component that serves it.
- Every API call the app makes: method, path, request body, expected response shape, and which component makes it. Put this in one table — this is the contract.
- Every screen's dependencies: charts, animation libraries, icon sets, confetti, date/format helpers.
- Its Tailwind setup: version, whether `preflight` is imported, any custom theme tokens, fonts, and which classes carry the visual identity.

**0.4 — Feature matrix**
One table: feature | donor route | donor components | backend endpoints needed | backend exists? (yes / partial / no) | DB support exists? (yes / no). Group by: auth/OTP, attendance/check-in-out, workouts, diet plan, water intake, feedback, trainer stories, profile, plus anything else you find.

**0.5 — Collision analysis**
- Component names that already exist in the target (e.g. a `Button`, `Modal`, `Card`) and would clash.
- CSS class name overlaps between donor Tailwind utilities and existing hand-written classes.
- Route paths that collide with existing Master/Admin/Nodal routes.
- Font/global-var conflicts.

**0.6 — Risk list**
Ranked, each with: what breaks, how you'd detect it, and the containment plan. Specifically answer: *will importing Tailwind v4 here affect existing screens, and if so where exactly?*

**0.7 — Proposed file layout and phase plan confirmation**
Proposed target tree (see Phase 2 for the intended shape) and any adjustments you'd make based on what you actually found.

**Then stop.** End your message with `PHASE 0 COMPLETE — awaiting approval` and a short list of anything you need me to decide.

## Phase 1 — Backend contract first (so the UI port isn't guesswork)

Build the `/api/user/*` surface the donor app expects, plus the missing schema. Use the donor's real calls from the Phase 0.3 table as the source of truth — not this prompt's list. Where the donor is inconsistent, normalize it and say what you normalized.

**Endpoints (verify against 0.3, then implement):**

| Area | Endpoints |
|---|---|
| Auth (phone + OTP) | `POST /api/user/auth/send-otp`, `POST /api/user/auth/verify-otp`, `POST /api/user/auth/refresh`, `GET /api/user/auth/me` |
| Profile | `GET /api/user/profile`, `PATCH /api/user/profile` |
| Attendance | `POST /api/user/attendance/check-in`, `POST /api/user/attendance/check-out`, `GET /api/user/attendance/today`, `GET /api/user/attendance/history` |
| Workouts | `GET /api/user/workouts`, `GET /api/user/workouts/:id`, `GET /api/user/workouts/assigned` |
| Diet | `GET /api/user/diet-plan`, `GET /api/user/diet-plan/today` |
| Water | `GET /api/user/water-intake`, `POST /api/user/water-intake` |
| Feedback | `POST /api/user/feedback`, `GET /api/user/feedback` |
| Trainer stories | `GET /api/user/trainer/stories` |

**Schema work (adapt names to the project's conventions; migrations, not manual SQL):**
- `attendance`: add `check_out_time` (and whatever duration/status field the donor UI expects). Verify current columns in 0.2 first.
- New: `workouts`, `workout_exercises`, `member_workout_assignments`, `diet_plans`, `diet_meals`, `water_intake_logs`, `member_feedback`, `trainer_stories`, `member_otp` (or `otp_requests`).
- Every member-owned table gets `member_id` with a foreign key and an index.
- Migrations must be reversible (`up` and `down`) and must not drop or alter unrelated columns.

**Rules:**
- One Nest module (e.g. `MemberModule`) with feature sub-modules; don't scatter controllers into existing modules.
- DTOs with validation on every body and query param.
- Controllers return the exact shapes the donor UI consumes; map in the service layer, never leak ORM entities straight to the response.
- Consistent error envelope matching what the rest of the backend already returns.
- `member` is a distinct role — never accept a staff token on a `/api/user/*` route and vice versa.

**Stop and report:** endpoint list with sample request/response for each, migration names, and the command to run them. `PHASE 1 COMPLETE — awaiting approval`.

## Phase 2 — Frontend port with styling containment

Target tree (adjust only if Phase 0.7 justified it):

```
frontend/src/modules/member/
  index.ts                 # barrel: exports the router
  routes.tsx               # member route table, lazy-loaded
  api/                     # typed client for /api/user/*
  auth/                    # OTP flow, token handling, MemberGuard
  components/              # donor components, renamed/namespaced where they collide
  pages/                   # one folder per feature
  styles/member.css        # the ONLY Tailwind entry point
  types/
```

**Styling containment — this is the crux, do it exactly like this:**

1. Member's Tailwind entry imports **theme + utilities only, never preflight**, so no base-element resets leak into the rest of the app:

```css
/* styles/member.css */
@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/utilities.css" layer(utilities);
```

2. Add a **prefix** so member utility classes cannot collide with existing hand-written classes: `@import "tailwindcss" prefix(tw);` (or the theme/utilities equivalent), and rewrite donor class names to the prefixed form. If prefixing is too invasive for the whole donor app, scope by wrapping member routes in a container and use `@custom-variant` / descendant selectors instead — decide in Phase 0.6 and state the choice.

3. The stylesheet is imported **inside the member route module**, not in `main.tsx`, so Vite emits it as its own chunk and non-member users never fetch it.

4. Verify: load a Master screen **before** any member route, inspect computed styles on headings, buttons, inputs, tables — compare against a screenshot taken before the change. Any drift = stop and fix.

**Porting rules:**
- Copy donor components; do not rewrite them from scratch. Fix only what's needed to compile and to hit the real API shapes.
- Rename on collision with an existing target component; keep the donor's visual output.
- Convert JSX freely; add types where the API boundary is, don't over-type internal props.
- No `any` at API boundaries; use the DTOs from Phase 1.
- Donor asset/font references: vendor them into the member module, don't hotlink.
- Mount at `/member/*` behind the existing router, lazy-loaded, and add the entry point that links to it from wherever members are meant to land — ask me if that placement isn't obvious.

**Stop and report:** files added, files modified (with a one-line reason each), the Tailwind containment approach actually used, and the before/after note on existing screens. `PHASE 2 COMPLETE — awaiting approval`.

## Phase 3 — Auth wiring

- `POST /api/user/auth/send-otp` → rate-limited, no user enumeration in responses, OTP stored hashed with short TTL, single-use.
- `POST /api/user/auth/verify-otp` → issues a member-scoped JWT (`role: member`, subject = member id). Distinct secret/audience or distinct claim from staff tokens.
- Frontend: token in the project's existing storage convention (match how staff auth already stores it — don't invent a second pattern). Silent refresh, logout clears everything, expired token redirects to member login.
- Guard both directions: staff routes reject member tokens, member routes reject staff tokens.
- Dev-only OTP bypass (fixed code or logged OTP) behind an explicit env flag, off by default, and clearly named as dev-only.

**Stop and report:** the auth flow end-to-end with the actual requests/responses you observed, plus the guard matrix (staff token → member route = rejected, etc.). `PHASE 3 COMPLETE — awaiting approval`.

## Phase 4 — Verification and handover

Run, in this order, and report real output (exit codes, not summaries):

1. Target frontend typecheck and production build.
2. Target backend build.
3. Migrations up, then down, then up again.
4. Dev servers started; hit every `/api/user/*` endpoint with a real OTP flow and paste the responses.
5. Load `/member/*` in the browser and walk: login → check-in → today's attendance → workouts → diet → water → feedback. Note anything that errors.
6. Load an existing Master screen and confirm it is unchanged.

**Acceptance criteria — the work is done only when all are true:**

- [ ] A member can complete OTP login and reach a member screen with real data.
- [ ] Check-in and check-out both work and persist (`check_out_time` populated).
- [ ] Workouts, diet plan, water intake, feedback, and trainer stories all read/write against real endpoints.
- [ ] Every `/api/user/*` route rejects unauthenticated calls and staff tokens.
- [ ] Master / Admin / Nodal screens are visually and functionally identical to before.
- [ ] No Preflight reset reaches non-member routes.
- [ ] No changes outside `modules/member/`, the router, the Nest module registration, and migrations — unless individually justified in the report.
- [ ] Lockfile unchanged except for explicitly approved additions.

Finally: write a `MEMBER_MODULE.md` in the target repo covering the route map, endpoint table, env vars, migration commands, and known gaps.

## Reporting format (every phase)

```
PHASE N — <name>
Added:      <files>
Modified:   <files + one-line reason each>
Verified:   <commands run, exit codes, what you actually observed>
Not verified: <what you could not check and why>
Deviations: <anything that differs from this prompt, and why>
Blocked on: <decisions I need to make>
```

Never claim a phase is done from a successful compile alone. If you didn't run it, say so.

## Things that will get this rejected

- Editing files during Phase 0.
- Importing full Tailwind (with preflight) globally to "save time".
- Reusing the staff JWT guard for member routes.
- Building member screens against mock data and calling it done.
- Silently renaming or restyling existing Master/Admin/Nodal components.
- Upgrading dependencies, reformatting untouched files, or bundling unrelated fixes into a phase.
- Switching to a separate frontend app without asking.
