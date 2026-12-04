# GlowRep Member Module (`MEMBER_MODULE.md`)

The gym member-facing portal is integrated into the GlowRep Master Panel under `/member/*` (frontend) and `/api/user/*` (NestJS backend).

---

## 1. Frontend Route Map (`/member/*`)

Mounted lazily in [frontend/src/App.tsx](frontend/src/App.tsx) via [frontend/src/modules/member/routes.tsx](frontend/src/modules/member/routes.tsx).

| Path | Access | Component | Purpose |
| :--- | :--- | :--- | :--- |
| `/member/login` | Public | `MemberLogin` | 10-digit mobile number OTP login |
| `/member/register` | Public | `MemberRegister` | New member registration + OTP trigger |
| `/member/verify-otp` | Public | `VerifyOtp` | 6-digit OTP verification & session creation |
| `/member` | Member JWT | `Home` | Welcome header, live gym/trainer status, weekly progress, BMI calculator, transformation stories, diet plan, water tracker |
| `/member/calendar` | Member JWT | `Calendar` | Day-by-day workout & meal schedule |
| `/member/scan` | Member JWT | `ScanQR` | Camera QR scanner, image upload decode, and manual Gym ID entry for check-in / check-out |
| `/member/success` | Member JWT | `AttendanceSuccess` | Check-in / check-out confirmation receipt & recent activity |
| `/member/attendance-history` | Member JWT | `AttendanceCalendar` | Monthly calendar & check-in/check-out timestamp logs |
| `/member/workouts` | Member JWT | `Workouts` | Assigned workout plans + searchable workout library |
| `/member/workout/:id` | Member JWT | `WorkoutDetails` | Library exercise details & instructions |
| `/member/workout-details/:id` | Member JWT | `AssignedWorkoutDetails` | Assigned weekly split tracker & session completion logger |
| `/member/profile` | Member JWT | `Profile` | Biometrics, BMI, membership expiry, active trainers, menu links, logout & account deletion |
| `/member/settings` | Member JWT | `Settings` | Units, dark mode toggle, stories shortcut, logout, delete account |
| `/member/feedback` | Member JWT | `Feedback` | Submit Suggestion / Complaint / Compliment with rating & view history |
| `/member/stories` | Member JWT | `UserSuccessStories` | Trainer transformation before/after stories |
| `/member/achievements` | Member JWT | `Achievements` | Achievement badges view |
| `/member/faq` | Member JWT | `FAQ` | Searchable member FAQ |
| `/member/about` | Member JWT | `AboutUs` | App & brand info |
| `/member/privacy` | Member JWT | `PrivacyPolicy` | Privacy policy |
| `/member/terms` | Member JWT | `TermsAndConditions` | Terms & conditions |

Entry link on staff login (`/login`): **"Gym Member? Open Member Portal →"** in [frontend/src/pages/auth/Login.tsx](frontend/src/pages/auth/Login.tsx).

---

## 2. Backend Endpoint Table (`/api/user/*`)

Implemented in [backend/src/member/member.module.ts](backend/src/member/member.module.ts). All protected routes require `MemberJwtGuard` (`role: 'MEMBER'`, `aud: 'glowrep-member'`). Staff tokens are rejected (`401`), and member tokens are rejected (`401`) on all staff routes via [backend/src/auth/jwt.strategy.ts](backend/src/auth/jwt.strategy.ts).

| Method | Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/user/auth/register` | Public | Register member (if new phone) & send OTP |
| `POST` | `/api/user/auth/send-otp` | Public | Rate-limited (5 / 10 min), non-enumerating OTP generation |
| `POST` | `/api/user/auth/verify-otp` | Public | Single-use OTP verification; issues access JWT + refresh token |
| `POST` | `/api/user/auth/refresh` | Public | Rotates refresh token & returns fresh access JWT |
| `POST` | `/api/user/auth/logout` | Member JWT | Revokes active refresh tokens |
| `GET` | `/api/user/auth/me` | Member JWT | Current member profile |
| `GET` | `/api/user/profile` | Member JWT | Member profile & metrics |
| `PUT` / `PATCH` | `/api/user/profile` | Member JWT | Update `weight`, `height`, `age`, `name`, or multipart `photo` (max 2 MB) |
| `DELETE` | `/api/user/account` | Member JWT | Soft-delete member account & revoke refresh tokens |
| `POST` | `/api/user/attendance/scan` | Member JWT | Smart QR scan: checks membership expiry, checks in if no open session today, or checks out if checked in |
| `POST` | `/api/user/attendance/check-in` | Member JWT | Explicit check-in |
| `POST` | `/api/user/attendance/check-out` | Member JWT | Explicit check-out (populates `check_out_time` & `duration_minutes`) |
| `GET` | `/api/user/attendance` / `/history` | Member JWT | Member attendance history logs |
| `GET` | `/api/user/attendance/today` | Member JWT | Today's attendance session status |
| `GET` | `/api/user/stats` | Member JWT | Gym live stats & member session state |
| `GET` | `/api/user/workouts` / `/assigned` | Member JWT | Assigned weekly workout plans |
| `GET` | `/api/user/workouts/status` | Member JWT | Completed days this week (`?workoutId=...`) |
| `GET` | `/api/user/workouts/stats` | Member JWT | Weekly workout goal completion stats |
| `POST` | `/api/user/workouts/log` | Member JWT | Log completed exercises for a day |
| `GET` | `/api/user/workout-library` | Member JWT | Exercise library catalog |
| `GET` | `/api/user/workout-library/:id` / `workouts/:id` | Member JWT | Exercise library detail |
| `GET` | `/api/user/diet-plan` | Member JWT | 7-day assigned diet plan (`404` when none assigned) |
| `GET` | `/api/user/diet-plan/today` | Member JWT | Today's diet meals |
| `GET` | `/api/user/water-intake` | Member JWT | Today's water intake (`glasses`, `target`) |
| `POST` | `/api/user/water-intake` | Member JWT | Upsert today's water intake |
| `GET` | `/api/user/feedback` | Member JWT | Member feedback history |
| `POST` | `/api/user/feedback` | Member JWT | Submit feedback ticket |
| `GET` | `/api/user/trainer/stories` | Member JWT | Gym trainer transformation stories |
| `GET` | `/api/user/trainers/present` | Member JWT | Trainers currently marked present |

---

## 3. Environment Variables

See [backend/.env.example](backend/.env.example).

| Variable | Side | Default / Notes |
| :--- | :--- | :--- |
| `DATABASE_URL` | Backend | PostgreSQL connection string (port `5433` in local Docker) |
| `JWT_SECRET` | Backend | Staff JWT signing secret |
| `MEMBER_JWT_SECRET` | Backend | Distinct member JWT secret (falls back to `${JWT_SECRET}:member-scope`) |
| `MEMBER_DEV_OTP_BYPASS` | Backend | **Off by default (`false`).** Set to `'true'` only in non-production local development to accept `MEMBER_DEV_OTP_CODE` |
| `MEMBER_DEV_OTP_CODE` | Backend | Optional fixed 6-digit dev OTP when `MEMBER_DEV_OTP_BYPASS=true` (defaults to `123456`) |
| `VITE_API_URL` | Frontend | Backend base URL (defaults to `http://localhost:3001`) |

---

## 4. Database Migrations & Demo Seed

Reversible SQL migrations live in [database/migrations/](database/migrations/):

```powershell
# Apply pending migrations
node database/migrations/migrate.mjs up

# Check migration status
node database/migrations/migrate.mjs status

# Roll back latest migration
node database/migrations/migrate.mjs down

# Seed sample workouts, diet plans, trainers, stories, and active expiry dates for demo members
node database/migrations/seed-member-demo.mjs
```

Demo test member (from `backend/seed.js` + `seed-member-demo.mjs`):
- **Mobile:** `9876543211`
- **Dev OTP (when `MEMBER_DEV_OTP_BYPASS=true`):** `123456`

---

## 5. Styling Containment

* Existing [frontend/src/index.css](frontend/src/index.css) and [frontend/src/App.css](frontend/src/App.css) are untouched.
* [frontend/src/modules/member/styles/member.css](frontend/src/modules/member/styles/member.css) imports Tailwind v4 **theme + utilities only (`tailwindcss/theme.css` + `tailwindcss/utilities.css source("../")`)** — **no Preflight**.
* Element normalizations (`h1`, `h2`, `button`, `input`, `16px` base size) are scoped strictly inside `.member-portal`, and `member.css` is lazy-loaded only on `/member/*`.

---

## 6. Known Gaps & Pre-existing Issues

1. **Production SMS Delivery:** `MemberAuthService.sendOtp` logs queued OTPs when `MEMBER_DEV_OTP_BYPASS` is disabled; wire `NotificationsService` (MSG91) into `sendOtp` before enabling live SMS OTPs in production.
2. **Offline / Unmounted Donor Pages:** Donor's unmounted `WorkoutPlayer.jsx` and `ClearStorage.jsx` were not mounted (matching donor `App.jsx`).
3. **Browser E2E Walkthrough:** Automated Chrome DevTools browser walkthrough could not connect because Chrome remote debugging (`DevToolsActivePort`) was not active on the host during verification; all `/api/user/*` endpoints and guard isolation were verified directly via HTTP against `localhost:3001`.
4. **Pre-existing Repo Issues (untouched):**
   * `frontend/src/lib/syncManager.ts` (lines 84, 88, 93) has 3 pre-existing `tsc -b` errors (`gym_id?: string | undefined` vs `string`).
   * `backend/src/auth/auth.service.spec.ts` and `auth.controller.spec.ts` fail Jest DI setup because their Nest CLI boilerplate specs do not provide `JwtService` / `DatabaseService`.
