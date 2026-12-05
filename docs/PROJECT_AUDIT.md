# Project audit

Date: 2026-12-05 (Asia/Ho_Chi_Minh)

## Starting point

- Next.js 15 and React 19, one large client page, two original WebP portraits, simple CSS motion.
- Six post-envelope sections existed. RSVP had yes/no only, local demo storage, a single `guests` table, and an admin password sent as a bearer value.
- Event time and venue were hardcoded pending values. The query `?guest=` changed displayed text and was not an authenticated invitation.
- Initial production build passed with a CSS autoprefixer warning. No lint or test script existed.

## Findings and disposition

| Finding | Work |
| --- | --- |
| No distinct mobile composition | Reworked cover, editorial sections and responsive layouts |
| RSVP lacked tentative option and save feedback | Added three states, status message, update flow and demo notice |
| Static admin password | Replaced with Supabase Auth email/password and server token verification |
| No revocation or expiry | Added database fields and server checks |
| No persistent rate limit | Added PostgreSQL token-based RSVP limit function |
| Missing guest pass and audio plumbing | Added downloadable commemorative pass and optional audio control |
| External font availability | Self-hosted Vietnamese-compatible fonts |
| Missing time and location | Kept pending; admin can configure verified details |

## Original assets

- `public/portrait.webp`: gray studio portrait, used unmodified in the cover.
- `public/curtain.webp`: orange curtain portrait, used unmodified in the final scene.

No additional photographic assets or design references were provided.

## Remaining audit limitations

Supabase credentials, real guest accounts, and verified ceremony time/location were unavailable. Database migrations, auth, admin data operations, and persistent RSVP could not be exercised against a real project.
