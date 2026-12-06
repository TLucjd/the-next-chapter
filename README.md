# The Next Chapter

Personalized graduation invitation for Huỳnh Tấn Lực, FPT University, 20 December 2026. Built with Next.js 15 and React 19. Node 22 recommended.

The current V3 cover uses an original-photo portrait cutout and layered editorial type. The finale retains the original full-bleed curtain photograph after a cutout review. See the [V3 art direction and review](docs/CREATIVE_ART_DIRECTION_V3.md), [desktop preview](artifacts/v3/after/desktop/full-page.png), and [mobile preview](artifacts/v3/after/mobile/full-page.png). The [V2 redesign record](docs/REDESIGN_V2.md) remains available.

## Local demo

```bash
npm install
npm run dev
```

Open `http://localhost:3000/?guest=Minh`. The generic invitation is at `/`. In demo mode, RSVP and wishes stay in the visitor's local browser storage. They are **not sent to the graduate**. `/admin` requires Supabase configuration.

On Windows PowerShell with script execution disabled, use `npm.cmd` instead of `npm`.

## Supabase setup (Free plan)

1. **Run the database migration in Supabase SQL Editor:**
   - For a new database (or to safely upgrade an existing database without losing data), copy and run [`schema.sql`](schema.sql) in **Supabase Dashboard → SQL Editor → New query**.
   - Versioned migrations are also stored in [`supabase/migrations/`](supabase/migrations):
     1. [`20261205000001_initial_schema.sql`](supabase/migrations/20261205000001_initial_schema.sql) (baseline schema)
     2. [`20261205000002_production_hardening.sql`](supabase/migrations/20261205000002_production_hardening.sql) (constraints, `ON UPDATE CASCADE` foreign keys for token regeneration, indexes, `updated_at` triggers, and explicit RLS deny policies for `anon`/`authenticated`)
2. **Create your admin user & disable public signups:**
   - In **Supabase Dashboard → Authentication → Sign In / Providers → Email**, disable **Allow new users to sign up** (or disable new user signups under **Authentication → Settings**) so public registration is disabled.
   - In **Authentication → Users → Add user → Create new user**, create your admin user with email and password (with Auto Confirm User enabled).
3. **Configure `.env.local`:**
   - Copy `.env.example` to `.env.local` and fill in:
     - `SUPABASE_URL` (Project Settings → Data API → Project URL)
     - `SUPABASE_ANON_KEY` (Project Settings → API Keys → `anon` / publishable key)
     - `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API Keys → `service_role` secret key — server-side only, never prefix with `NEXT_PUBLIC_`)
     - `ADMIN_EMAILS` (comma-separated allowlist of authorized admin emails)
4. **Verify connection and start the app:**
   ```bash
   npm run verify:supabase
   npm run build
   npm run start
   ```
   Sign in at `/admin`, set verified event details, then create guests and copy their `/invite/[token]` links.

Admin sessions use server-side verified Supabase JWTs stored in `HttpOnly`, `SameSite=Lax` cookies (`Secure` on HTTPS) and checked against `ADMIN_EMAILS` on every admin page render and API request. Guest tokens use cryptographic UUIDs. All tables (`guests`, `event_settings`, `invitation_events`, `invite_limits`) have Row Level Security enabled with `anon` and `authenticated` privileges revoked and explicit deny-all policies, so guests can never query another guest's data directly. RSVP writes are limited to six attempts per token per hour using `public.consume_invite_limit`.

## Event, audio, and guest workflow

Ceremony details default to 20 December 2026 at 08:00 (Vietnam time), Trung tâm Hội nghị tỉnh Gia Lai, 01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai. The event scene includes an illustrative location diagram, a Google Maps directions link for the actual route, and a calendar download. Admin event settings can override these defaults. Countdown uses Vietnam time.

To enable optional sound, upload a properly licensed audio file to a public HTTPS location or the app's `public` directory and set its URL in admin event settings. Sound starts only after a visitor presses the toggle. The preference is stored locally; browsers may require another tap on a later visit.

Admin supports guest categories, personalized salutations and messages, editing, revocation, token regeneration, CSV import of names, CSV export, status filters, and event settings. Guest wishes are private by default. The downloadable guest pass is commemorative and is not an official admission ticket.

## Build and verification

```bash
npm run build
npm run start -- -p 3001
node scripts/verify.mjs
```

To run live end-to-end Supabase + HTTP checks (after configuring `.env.local` and running the SQL migration):

```bash
BASE_URL=http://localhost:3001 ADMIN_TEST_EMAIL=you@example.com ADMIN_TEST_PASSWORD=your-password npm run verify:supabase
```

The Playwright script expects a production server at `http://localhost:3001` and a local Chrome installation at the path in the script. It captures screenshots in `artifacts/` and checks the local demo, invalid invitation handling, and mobile overflow. The screenshot artifacts contain no real guest database data.

## Vercel deployment

Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_EMAILS` in **Vercel → Project → Settings → Environment Variables**, with the **Production** environment selected. `.env.local` is read only by the local Next.js server and is not uploaded to Vercel. Redeploy after changing the variables. Before signing in, `GET /api/admin/session` should return **401** (configured, no session); **503** means the deployment still lacks configuration. Run the Supabase schema first, then verify the invitation flow. Keep the service role key server-side only. Add the production domain to Supabase Auth URL settings as needed. Use HTTPS and keep guest URLs private. No deployment is performed by this repository.

See `docs/` for the V3 portrait exploration, earlier V2 audit, typography and art-direction comparisons, motion storyboard, implementation progress, and test results.
