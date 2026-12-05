# Implementation plan and acceptance criteria

1. **Audit and direction:** inspect source and assets; record gaps and visual principles.
2. **Experience:** seven scenes from envelope through final curtain; original portraits preserved; responsive at 320–1920px.
3. **Interaction:** intro skip, reduced motion, scroll reveals, countdown, RSVP feedback, guest pass, optional audio.
4. **Invitations:** secure random token at `/invite/[token]`, personalized copy, expiry/revocation handling, private responses.
5. **Backend:** Supabase schema, server-side data access, authenticated admin routes, persistent RSVP rate limit.
6. **Admin:** stats, create/edit/revoke guests, search/filter, CSV, event settings.
7. **Verification:** production build, browser interaction tests, screenshots, layout review, limitations documented.

Acceptance for each item means the implementation exists and passes a relevant check. Supabase-dependent checks require owner configuration before they can be marked verified.
