# Verification results

## Countdown art direction (2026-12-05)

The four black tiles were replaced by a crimson poster timepiece with an enlarged day figure, three smaller time units, fine rules and ruler ticks. Browser captures: [desktop](../artifacts/v3/countdown-final/desktop.png), [mobile](../artifacts/v3/countdown-final/mobile.png), [320px](../artifacts/v3/countdown-final/small-320.png). The production build passed; [browser verification](../artifacts/v3/verify-countdown.txt) passed the existing invitation and RSVP flow without JavaScript errors or horizontal overflow. A separate live-browser check observed the seconds change from `34` to `33`.

## Cutout display fix (2026-12-05)

The alpha mask compositing error was corrected and verified in the running development server at `http://localhost:3000`. [Desktop](../artifacts/v3/display-fix/desktop/cover.png) and [mobile](../artifacts/v3/display-fix/mobile/cover.png) screenshots show the complete portrait. `node scripts/build-cutouts.mjs` now validates channel counts and alpha samples; `npm.cmd run build` and [browser verification](../artifacts/v3/verify-display-fix.txt) passed. The older production server on port 3001 was stopped because it shared `.next` with the development server; use port 3000 for the current preview.

## V3 production verification (2026-12-05)

The updated production build passed. The [V3 verification run](../artifacts/v3/verify-final.txt) passed the opening, final curtain, demo RSVP, keepsake ticket download, invalid invite response, admin API 401, reduced-motion keyboard use, Vietnamese font load, no browser errors, and no horizontal overflow at tested widths from 320px to 1920px. See [V3 art direction](CREATIVE_ART_DIRECTION_V3.md) for screenshot review and limitations.

## V2 production verification (2026-12-05)

The V2 build and `npm.cmd run verify` passed on a local production server. The run checked the envelope and final curtain opening, demo RSVP and PNG ticket download, invalid invite handling, unauthorized admin API (401), keyboard access under reduced motion, loaded Vietnamese Noto Serif, no browser errors, and no horizontal overflow from 320px through 1920px. The full output is [verify-final.txt](../artifacts/v2/verify-final.txt); screenshots and visual review are in [REDESIGN_V2.md](REDESIGN_V2.md).

Local headless Chrome observations in that run were 656ms LCP / 0.00002 CLS at 1440px, 96ms / 0.0012 at 390px, and 84ms / 0.1203 at 320px. These are unthrottled local measurements, not Lighthouse or real-user results. The 320px shift needs a real-device follow-up; a focused replay did not reproduce it in the major scenes.

The results below are the earlier V1 baseline and are retained for comparison.

Run on 2026-12-05 against a local production server at `http://localhost:3001`, headless Chrome, no network throttling. Commands: `npm.cmd run build`, `npm.cmd run verify`, and `npm.cmd install` audit output.

## Passed

- Production build and Next.js compile checks. There is no TypeScript type check or standalone lint script in this JavaScript repository.
- Intro, envelope opening, skip, six post-envelope sections and both original portraits.
- RSVP demo submit and success feedback, commemorative guest pass PNG download.
- Invalid invite without configured database shows an error and disables submit.
- Unauthorized admin API returns 401; admin login screen renders.
- Keyboard opening with reduced motion.
- No horizontal document overflow at 320, 375, 390, 430, 768, 1024, 1440 or 1920px.
- Zero browser JavaScript or resource request errors in the final 320/390/1440px run.
- npm dependency audit: 0 known vulnerabilities after the PostCSS override. Next.js 15.5.29 resolved to PostCSS 8.5.34.

## Local browser measurements

| Width | LCP | CLS | Resource transfer |
| --- | ---: | ---: | ---: |
| 1440px | 328ms | 0 | 558KB |
| 390px | 124ms | 0.003 | 544KB |
| 320px | 84ms | 0.021 | 521KB |

These are headless Chrome measurements on localhost without mobile CPU/network emulation. They are **not** Lighthouse scores or representative field performance. Recheck on a deployed site and real mobile network.

Vietnamese font regression check: `Gửi Nguyễn Ánh,` rendered with loaded Noto Serif at 390px; mobile screenshot captured at `artifacts/mobile/vietnamese-name.png` with no horizontal overflow.

## Not verified

- Supabase migration, real token reads, revocation, persistent RSVP, rate limit, authenticated admin CRUD and event saves: no credentials or project connection supplied.
- Firefox, WebKit, Zalo/Messenger in-app browsers and real devices: not available in this environment.
- Audio: no licensed track configured.
