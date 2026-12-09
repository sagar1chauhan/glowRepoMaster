# GlowRep Public Website — Master Prompt: S1, S2, S3, S4

*As of 2026-12-09 · Freebuff*

> [!IMPORTANT]
> This tab is the build prompt for the public website. It has four slices: **S1** public read side, **S2** enquiry funnel, **S3** content control (CMS), **S4** gym self-serve and measurement. Your decision is locked: **the visitor fills the form and the enquiry is created. No OTP, no account, no verification code.**

## How to use this

1. Open Code mode with `E:\Rasynk\GLowRepMasterpanel` as the workspace.
2. Paste **only** the section called "The master prompt" below, from its first line to the end of this tab.
3. The agent runs **S1 Phase 0** (read-only, zero edits) and stops with a report.
4. You approve. It builds S1 and stops. Then S2, S3 and S4, the same way.
5. Keep your rule: no changes without your approval, one slice equals one reviewable diff.

---

# The master prompt

You are working in a TypeScript workspace:

- **Target (the only project you edit):** `E:\Rasynk\GLowRepMasterpanel` — Vite + React/TS frontend, NestJS backend, PostgreSQL. It has live Master, Admin and Nodal panels.
- **Reference (read-only):** `E:\Rasynk\GlowRep` — an older React + Tailwind v4 app. Use it for visual language and component ideas only. Do not copy its folder structure.

## Mission

Add a public marketing website and a lead funnel to the existing product, in three slices. A stranger finds the site, browses gyms by city, opens one gym, and sends an enquiry. The enquiry lands in that gym's admin panel in seconds. A gym admin can also edit its own public card. Nothing in the existing panels may change.

## Locked decisions — do not reopen these

1. **One frontend, one build, one domain, one deploy.** `/` becomes the public website. `/gyms`, `/gyms/:slug`, `/policies/:slug` are public. `/login` and `/member/login` stay exactly as they are.
2. **Instant enquiry. No OTP, no signup, no email or SMS check, no CAPTCHA.** The visitor fills the form and the enquiry row is created. Any verification step on the public form is a defect. OTP stays only in the member-portal login.
3. **Images are URLs**, behind one `StorageService` interface, so uploads can be added later without touching the CMS API or DTOs.
4. **Route layouts, not path-prefix booleans.** Public layout, member layout, staff layout. The router picks the shell.
5. **All four slices are in scope, in this order: S1, S2, S3, S4.** S3 adds the CMS and policy screens. Until S3 ships, content comes from an idempotent seed script and is edited by SQL — that is expected, not a gap.
6. **Visual language:** dark charcoal surfaces, neon-lime accent, athletic and calm. Tailwind CSS v4 (already installed). `framer-motion` only where layout animation is genuinely needed, never for simple reveals.

## Non-negotiables

1. **No edits before approval.** Every Phase 0 is read-only. Stop after each slice and wait.
2. **Do not break Master / Admin / Nodal.** They must look and behave exactly as today. Screenshot before and after.
3. **Do not touch `index.css`** or any existing global stylesheet. The public site gets its own stylesheet, loaded only on public routes.
4. **No dependency upgrades.** Preserve the lockfile. Report any new package and why before installing it.
5. **Surgical diffs.** No reformatting, no drive-by cleanup, no unrelated fixes inside a slice.
6. **No commits, pushes or deploys** unless I ask.
7. **No secrets in source.** Placeholder names in `.env.example` only.
8. **Migrations are reversible** (`up` and `down`). No manual SQL on a live database.
9. **If recon contradicts this prompt, stop and report.** Do not invent a different architecture.

## Phase 0 — recon (read-only, zero edits)

Run this now. Run a short repeat of items 5, 7, 9 and 14 before S2, S3 and S4. Quote file paths and line numbers. Do not guess.

1. **Router:** which library, and the exact route table file. Does it support nested layouts?
2. **Styling:** global CSS files, any existing Tailwind and its version, path aliases, whether the build script typechecks.
3. **`App.tsx`:** how the shell is chosen today (the `.status-bar` / `isMemberRoute` logic). List every deep link to `/` (`redirect("/")`, `navigate("/")`, QR links) that must move to `/login`.
4. **Backend:** global prefix, versioning, CORS, auth strategy, JWT payload, and the real role values. Is it `MASTER_ADMIN` or `SUPER_ADMIN`? `GYM_ADMIN`? `NODAL_MANAGER`?
5. **DB:** driver, migration tool and command, naming conventions. Which role does the app connect as, and **does that role own the tables?** If it owns them, RLS does nothing until a second role exists — that is a deploy task, so flag it.
6. **DB helper:** does it use a bare `SET`, or `set_config(..., true)` inside a transaction?
7. **`gyms`:** full column list. Does it already have `slug`, `phone`, `description`, `is_published`, `cover_image_url`, `city_id`?
8. **`cities`:** columns. Is there an active or published flag?
9. **Duplicates:** is there already `leads`, `follow_ups`, `enquiries`, `website_cms_sections` or `platform_policies`? A second CRM table would split the data.
10. **`members.phone`:** is it unique? One member row per gym, or one member across gyms?
11. **`admin_users`:** does it carry `gym_id` and `city_id`?
12. **Notifications:** is there any channel today (email, SMS, WhatsApp, push)? If none, say so. That is my decision to make, not yours to fake with a `console.log`.
13. **`member.css`:** exactly which containment mechanism does it use — prefix, `@custom-variant`, or a plain import? Follow it. Do not add a second strategy.
14. **Admin enquiries screen:** which mock rows are used elsewhere, for example dashboard counters?
15. **`pg_trgm`:** is the extension available, and can the app role create it?

**Deliverable:** one short report, then `PHASE 0 COMPLETE — awaiting approval` and a list of decisions you need from me.

## Slice S1 — public read side (the shop window)

**Goal:** a stranger can find and browse gyms, and can share a gym link on WhatsApp.

### Database (additive, nullable, reversible)

- `gyms`: `slug` (unique), `tagline`, `description`, `phone`, `email`, `operating_hours`, `starting_price`, `cover_image_url`, `gallery_urls jsonb`, `resources jsonb`, `highlights jsonb`, `is_published default true`, `is_featured default false`, `verified_at`, `deleted_at`. Skip any column that already exists.
- `website_cms_sections(id, section_key unique, title, subtitle, content jsonb, schema_version, is_published, updated_at)` — enough for hero, value props, stats and CTA. The editor for it comes in S3.
- `platform_policies(id, slug unique, title, body_markdown, version, is_published, published_at, updated_at)`.
- `set_updated_at()` trigger on every new table. `DEFAULT NOW()` on `updated_at` alone never changes.
- `gyms.slug` is set once. Add `gym_slug_redirects(old_slug, new_slug)` now, and follow one hop on read — renaming a gym must not break a printed QR code.
- Seed in a **separate idempotent script** (`ON CONFLICT DO NOTHING`), never inside the migration. Demo copy must not reach production.
- Indexes: `CREATE EXTENSION IF NOT EXISTS pg_trgm`; `gyms (city_id, is_published)`; GIN trigram on `name` and `address`; `GIN (resources jsonb_path_ops)` so `resources @> $1` is not a sequential scan.

### API — `PublicWebsiteModule`, unauthenticated, public fields only

- `GET /public/home` — CMS sections, featured gyms, city list, real stats.
- `GET /public/cities` — cities with at least one published gym, plus a count.
- `GET /public/gyms?city=&resource=&q=&page=&limit=` — **paginated, default 24**, card payload only. No `gallery_urls` and no long description in the list response.
- `GET /public/gyms/:idOrSlug` — detail payload.
- `GET /public/policies/:slug`.
- `GET /public/sitemap.xml` and `GET /public/robots.txt` — generated from published gyms and policies, not hand-written files.
- `GymPublicDto` and an explicit mapper per endpoint. Never `SELECT *` on a public route: one added column becomes a leak.
- `is_published = false` or `deleted_at IS NOT NULL` returns `404`, not an empty page.
- `Cache-Control: public, max-age=60, stale-while-revalidate=300` plus `ETag` on `/public/*`.
- Never server-fetch an admin-supplied image URL (SSRF). Validate `https` and an image-host allowlist; let the browser load it.
- Policy markdown renders through a sanitising renderer (`rehype-sanitize` or `DOMPurify`). A stored `<script>` must show as text.

### Frontend

- Public layout and routes: `/`, `/gyms`, `/gyms/:slug`, `/policies/:slug`, lazy-loaded. Signed-in users get a `Dashboard` button, not a redirect.
- `styles/tokens.css` shared by website and member module (`--gr-lime`, `--gr-bg`, `--gr-surface`, `--gr-border`). Two hard-coded palettes will drift.
- `modules/website/styles/website.css`: theme + utilities only, **no preflight**, `prefix(site)`, and `source("./../")` relative to the stylesheet. Verify class detection really works — an unstyled site still builds.
- One gym detail component, two shells: modal for browsing, page for sharing. Not two copies of 200 lines.
- Gym card image: fixed aspect ratio, `loading="lazy"` below the fold, `srcset` at 480/960/1440, `onError` fallback. No layout shift, no grey hole.
- Mobile: sticky bottom bar on the gym page with `Call` and `Enquire`, tap targets at least 44 px, no horizontal scroll at 360 px.
- **SEO in this slice, not later:** per-route `<title>`, description, canonical, OG and Twitter tags; per-gym OG image; JSON-LD `HealthClub` with name, address, phone, hours and price range. If the router cannot prerender, say so and accept SPA-level SEO — but then do not promise organic traffic.
- Empty, loading and error states designed: no gyms in this city, no search results, API down, broken image. The empty-city state captures "tell me when you launch here" — a phone or email field, no OTP.
- Budget: LCP under 2.5 s on throttled 4G, first-load JS for `/` under 200 KB gzipped, CLS under 0.1. Respect `prefers-reduced-motion`.
- Accessibility on dark neon: lime for fills, large display text and focus rings only. Body copy stays near-white/grey (about 7:1). Never lime alone for state. Errors need text, not only a red border. Modal needs `role="dialog"`, `aria-modal`, Esc, focus trap and focus return.

**Exit:** `/gyms/<slug>` opens on a phone in under 2.5 s, the WhatsApp preview shows a title and an image, `sitemap.xml` lists the published gyms, and the existing panels are pixel-identical. No enquiry yet — hide the CTA or show "enquiries open soon".

## Slice S2 — the funnel (the money slice)

**Goal:** form → lead in the right gym's admin → phone call → conversion.

**The enquiry is instant. Repeat this in code review: no OTP, no verification, no signup.** The form is name, phone, optional email, what they are interested in, optional preferred visit date, optional note. Submit creates the row. The visitor sees a success message and the gym's phone number. That is the whole flow. Do not add a code screen, a "verify your number" step, or a login wall "to protect the gym".

### Database

```sql
CREATE TABLE enquiries (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id               UUID NOT NULL REFERENCES gyms(id)   ON DELETE RESTRICT,
  city_id              UUID NOT NULL REFERENCES cities(id) ON DELETE RESTRICT,
  name                 TEXT NOT NULL,                    -- stripped, max 80
  phone                TEXT NOT NULL,                    -- stored E.164
  email                TEXT,
  source               TEXT NOT NULL DEFAULT 'Website'
                       CHECK (source IN ('Website','Walk-in','Instagram Ad','Referral','Google Maps','Phone')),
  source_detail        TEXT,                             -- pathname of the page
  attribution          JSONB DEFAULT '{}'::jsonb,        -- utm_*
  status               TEXT NOT NULL DEFAULT 'NEW'
                       CHECK (status IN ('NEW','HOT','WARM','COLD','CONVERTED','LOST')),
  interested_in        TEXT,
  preferred_visit_date DATE,
  follow_up_date       DATE,
  notes                TEXT,                             -- max 500
  assigned_to_user_id  UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  converted_member_id  UUID REFERENCES members(id)     ON DELETE SET NULL,
  first_contacted_at   TIMESTAMPTZ,
  status_changed_at    TIMESTAMPTZ DEFAULT NOW(),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX enquiries_gym_status_created ON enquiries (gym_id, status, created_at DESC);
CREATE INDEX enquiries_city_created       ON enquiries (city_id, created_at DESC);
CREATE INDEX enquiries_phone_gym          ON enquiries (phone, gym_id);

CREATE TABLE enquiry_status_history (
  id           BIGSERIAL PRIMARY KEY,
  enquiry_id   UUID NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  from_status  TEXT, to_status TEXT NOT NULL,
  by_user_id   UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiries FORCE ROW LEVEL SECURITY;  -- the owner must not bypass it
```

- `status` defaults to **`NEW`**. `HOT` is a human judgement after the first call, never automatic — an unverified form submit is not the same lead as a walk-in ready to pay.
- `gym_id` and `city_id` are `ON DELETE RESTRICT`. Never `CASCADE` on a business record. Remove a gym with `deleted_at` + `is_published = false` instead of a hard delete.
- The app role must not own the tables and must not have `BYPASSRLS`. If it does, RLS is decoration, and Gym A reads Gym B's leads.
- Set context with `SELECT set_config('app.current_gym_id', $1, true)` **inside a transaction**. A bare `SET` is session-scoped and leaks to the next request that borrows that pooled client.
- Tenant scope lives in the query: one `scopedQuery()` helper adds `WHERE gym_id = $1` from the JWT claim, always. RLS is the second lock, not the only one. A failed policy returns zero rows, not an error — that is why the explicit filter stays.

### API

- `POST /public/enquiries` — unauthenticated. Throttle per IP (20 / 10 min) and per phone (3 / 10 min); `429` with a friendly retry hint. Honeypot field plus a minimum fill time. Normalise the phone to E.164 and store it normalised; reject invalid Indian mobile numbers. Reject a `preferred_visit_date` in the past or more than 90 days ahead. Take `city_id` from the gym row, never from the body. Unpublished or deleted gym → `404`. A body with a forged `city_id` is ignored.
- Duplicate (same phone + gym within 10 min) → **`200` with the existing enquiry id**, never `409`. A double tap must not show an error.
- The response contains the enquiry id and the gym's public phone number. Nothing else.
- `GET /admin/enquiries` — paginated, filter by status, date and assignee, gym-scoped by the helper. A Gym A token asking for a Gym B id gets `404`, not `403` and not a row.
- `PATCH /admin/enquiries/:id` — status, follow-up date, assignment, notes. The first move out of `NEW` sets `first_contacted_at` and writes the history row.
- `POST /admin/enquiries/:id/convert` — one transaction, `SELECT ... FOR UPDATE` on the enquiry. Already `CONVERTED` → return the existing `converted_member_id` (idempotent). Look up `members` by normalised phone first: if found, link it and add the membership at the new gym; do not create a duplicate. Record plan, amount and join date. No password is issued — the member logs in with phone + OTP in the member portal.
- On insert: live unread badge in the admin sidebar, plus one outbound message to the gym's contact. Use the channel the repo already has. If there is none, stop and ask — do not fake it with a `console.log`.
- Escalation: `first_contacted_at` still null after 24 h → notify the NODAL_MANAGER; after 48 h → MASTER_ADMIN. This also gives the homepage response-rate stat a real number.

### Frontend

- Real `Enquiries.tsx`, replacing the mock rows: table and mobile card list, status filter, unread count, detail drawer, status change, convert dialog with plan, amount and join date.
- Enquiry form on the gym page: inline validation, disabled button while submitting, one clear success state, one clear failure state that shows the gym phone number. Double tap must create one row.
- Record `source = 'Website'`, `source_detail = pathname`, and `attribution` from the URL `utm_*` parameters.

**Exit:** on a phone, submit an enquiry → the lead appears in that gym's admin within seconds → convert it → that person can log in to the member portal with their phone. Gym A cannot see Gym B's lead: `404` and no row.

## Slice S3 — content control (the CMS)

**Goal:** MASTER_ADMIN edits marketing content and policies without SQL and without a deploy.

- `MasterWebsiteCms.tsx`: list the sections from `website_cms_sections`, edit one at a time, preview, publish or unpublish. Section types: hero, value props, stats, CTA, city intro, empty-city copy.
- `MasterPolicies.tsx`: create, edit, version and unpublish `platform_policies`. Keep `version` and `published_at`. Never hard-delete a published policy, so a past version can still be shown.
- **Typed section schemas:** one Zod or class-validator schema per section on write, a `schema_version` column, and defaults for every missing key on read. An editor typo must not blank `/`.
- **Guard:** MASTER_ADMIN only. `GYM_ADMIN` and `NODAL_MANAGER` get `403` on both modules, and on every write route.
- **Save and publish are separate.** A saved draft is not live. Show both states in the list.
- **Policy body:** markdown editor with a live sanitised preview. No raw HTML input. Sanitise again on the public render.
- **After publish:** revalidate or purge the `/public/*` cache, or wait one `max-age` and say so in the UI.
- **Image fields:** URL input with a forced-aspect preview, host allowlist, and a size warning. No upload path in this slice.
- **Audit:** who changed which section, when, and the previous value. Use the repo's existing audit pattern if it has one; otherwise one small `website_cms_audit` table.
- Do not put section-specific columns on `website_cms_sections`. Content stays in `content jsonb`; `title` and `subtitle` exist only for the list screen.

**Exit:** MASTER_ADMIN changes the hero headline and a policy, refreshes `/`, and sees both. A `GYM_ADMIN` gets `403` on both. A section payload with keys deleted still renders `/` from defaults.

## Slice S4 — gym self-serve and measurement

**Goal:** a gym admin maintains its own public card, and MASTER_ADMIN can answer "which city converts?" from real data.

- `GymsProfileModule` and `GymSettings.tsx`: a gym admin edits its own public card — tagline, description, phone, hours, starting price, resources, highlights, cover and gallery URLs. `GYM_ADMIN` for its own gym only; `NODAL_MANAGER` read-only for its city; `MASTER_ADMIN` for all.
- `is_featured` and `verified_at` are MASTER-only. Featured decides homepage order, so it must not be self-serve.
- Write validation: `slug` is immutable (a change writes `gym_slug_redirects`); URLs must be `https` and allowlisted; JSON fields follow a documented per-field schema with defaults for missing keys. An editor typo must not blank a card or the homepage.
- Measurement screen: lead volume and conversion rate per city and per gym, average first-response time from `first_contacted_at`, and the homepage "average response rate" stat computed from real rows — not a hardcoded number.
- Public pages pick up a change within 60 s (the cache `max-age`). Say that in the UI so nobody reports a bug.

**Exit:** a gym admin updates its own card without a support ticket and sees it live on `/gyms/<slug>`; MASTER_ADMIN can name the best-converting city from real data; `GYM_ADMIN` gets `403` on `is_featured` and on another gym's profile.

## Verification — run these and report real output

- [ ] Frontend typecheck and production build; backend build; migrations up, down, up.
- [ ] S1: `/gyms/<slug>` on a 360 px viewport — no horizontal scroll, tap targets at least 44 px, sticky CTA reachable, LCP under 2.5 s on throttled 4G.
- [ ] S1: share the gym link — the preview shows the gym title and image. `sitemap.xml` lists only published gyms.
- [ ] S1: an unpublished gym returns `404` on both the page and the API.
- [ ] S1: a policy body containing `<script>alert(1)</script>` renders as text.
- [ ] S1: a broken `cover_image_url` shows the fallback, not a grey box.
- [ ] S1: a CMS section with keys deleted still renders `/` from defaults, no crash.
- [ ] S1: a Master screen load before any public route is pixel-identical; the public stylesheet is not fetched on staff routes.
- [ ] S2: submit the form on a phone → one row, `status = NEW`, correct `gym_id` and `city_id` — with **no OTP prompt at any point**.
- [ ] S2: the same phone submits twice in 2 minutes → one row, two `200` responses.
- [ ] S2: 21 enquiries from one IP in 10 minutes → the 21st is `429`, the first 20 are valid.
- [ ] S2: a body with a forged `city_id` → the stored `city_id` comes from `gyms`.
- [ ] S2: `POST /public/enquiries` for an unpublished gym → `404`.
- [ ] S2: a raw `SELECT` as the app role with `app.current_gym_id` unset returns zero rows, not all rows.
- [ ] S2: Gym A token requests a Gym B enquiry id → `404`, no row.
- [ ] S2: convert the same enquiry twice → one member, one `CONVERTED` status.
- [ ] S2: convert a phone that already exists as a member → linked, not duplicated.
- [ ] S2: a new row shows in that gym's admin within seconds, and the unread badge moves.
- [ ] S4: `GYM_ADMIN` edits its own card → visible on the public page. Another gym's profile → `403`. `is_featured` → `403`.
- [ ] Keyboard only: open the gym modal, tab through the form, Esc closes it, focus returns to the card.

- [ ] S3: MASTER_ADMIN edits the hero headline and a policy → both live on `/`. A `GYM_ADMIN` and a `NODAL_MANAGER` get `403` on every CMS route.
- [ ] S3: a section payload with keys deleted still renders `/` from defaults, no crash.
- [ ] S3: an unpublished policy returns `404`; the older published version is still stored.
- [ ] S3: a saved draft does not appear on the public site until it is published.
- [ ] S3: a policy with a `<script>` tag renders as text in the CMS preview and on the public page.

## Reporting format (every slice)

```
SLICE Sn — <name>
Added:        <files>
Modified:     <files + one-line reason each>
Verified:     <commands run, exit codes, what you actually observed>
Not verified: <what you could not check, and why>
Deviations:   <anything that differs from this prompt, and why>
Blocked on:   <decisions I need to make>
```

Never call a slice done from a successful compile alone. If you did not run it, say so.

## Things that will get this rejected

- Editing files during any Phase 0.
- Adding an OTP, magic link, CAPTCHA or login wall to the public enquiry form. The form must submit in one step.
- Tagging a website lead `HOT` automatically, or overwriting a gym admin's status on edit.
- `ON DELETE CASCADE` from `enquiries` to `gyms`, `cities` or `members`.
- RLS without `FORCE ROW LEVEL SECURITY`, or a bare `SET app.current_gym_id` outside a transaction.
- Trusting `city_id`, `gym_id` or `status` from the request body on a public route.
- A public endpoint that returns `SELECT *`, an ORM entity, or another visitor's row.
- Importing full Tailwind with preflight globally, or importing the public stylesheet in `main.tsx`.
- Building against mock data and calling the slice done.
- An untyped CMS payload, or a CMS write that a `GYM_ADMIN` can reach.
- Uploads, payments or a second frontend app in this work.
- Upgrading dependencies, reformatting untouched files, or bundling unrelated fixes into a slice.

## Out of scope — do not add without asking

Password-based member login; payments; real file uploads (the `StorageService` interface only); a new hosting vendor; a second frontend app; a notification provider choice. Content is seeded by SQL in S1 and gets its screens in S3 — the tables above are already shaped for it, so S3 is UI work only.

---

## Quick reference — what changed from the review tab

| Topic | Review tab | This prompt |
|---|---|---|
| Slices | S1, S2, S3, S4 | **S1, S2, S3, S4** — all four included |
| Content | Seeded, then CMS | Seeded by SQL in S1; CMS screens in S3 |
| Enquiry | Instant, no OTP (answered in Q2) | **Locked: no OTP, no signup, no code** |
| CTA in S1 | Hidden or "coming soon" | Same |
| Order | S1 → S2 → S3 → S4 | Same, each with its own Phase 0 and stop |

*Nothing is built yet. No file changed in either project.*