# The Next Chapter — redesign V2

## Audit of the running V1 site

Captured the complete page and each section in a real local Chrome session at 1440px and 390px before editing: [desktop](../artifacts/v2/before/desktop/full-page.png), [mobile](../artifacts/v2/before/mobile/full-page.png). The cover and ending relied on predictable splits. The many ivory sections flattened the story's rhythm, the light serif weakened title hierarchy, and small labels/body copy competed with large empty areas. The event date and countdown lacked a poster-like focal point. The RSVP looked like an administrative form, and scrolling navigation covered content. The two original photos had good emotional value but needed to drive the composition. This audit informed the alternatives below.

## Typography exploration

All three candidates were rendered with actual hero, letter, and event copy, including Vietnamese, at desktop and mobile sizes. Be Vietnam Pro remained the body face in each comparison.

| Pairing | Rendered comparison | Finding |
| --- | --- | --- |
| Playfair Display + Be Vietnam Pro | [Desktop letter](../artifacts/v2/exploration/typography/playfair/desktop/letter.png), [mobile cover](../artifacts/v2/exploration/typography/playfair/mobile/cover.png) | Sturdy heading but conventional tone; the rough mobile exploration needed more width control. |
| Cormorant Garamond + Be Vietnam Pro | [Desktop cover](../artifacts/v2/exploration/typography/cormorant/desktop/cover.png), [mobile letter](../artifacts/v2/exploration/typography/cormorant/mobile/letter.png) | Elegant thin strokes became too faint beside the photographs and Vietnamese accents. |
| Fraunces + Be Vietnam Pro | [Desktop cover](../artifacts/v2/exploration/typography/fraunces/desktop/cover.png), [mobile event](../artifacts/v2/exploration/typography/fraunces/mobile/day.png) | Stronger, distinctive display weight and a clearer event date. Selected for English display. |

The final system uses Fraunces at 600/700 for English display, Noto Serif for Vietnamese headings and guest names, and Be Vietnam Pro for paragraphs, labels, countdown captions, buttons, and fields. Noto Serif keeps Vietnamese diacritics legible at the larger heading line heights. Font files are local; the regression check confirmed `Gửi Nguyễn Ánh,` uses loaded Noto Serif.

## Three art directions

Each direction has high-fidelity previews of the cover, letter, and event on desktop and mobile. These were exploration overlays on the running website, before the final responsive implementation.

| Direction | Preview | Evaluation |
| --- | --- | --- |
| Modern Editorial | [Desktop cover](../artifacts/v2/exploration/directions/modern/desktop/cover.png), [mobile letter](../artifacts/v2/exploration/directions/modern/mobile/letter.png), [event](../artifacts/v2/exploration/directions/modern/desktop/day.png) | Bold magazine hierarchy, but less emotional depth for the portraits. |
| Cinematic Premiere | [Desktop cover](../artifacts/v2/exploration/directions/cinematic/desktop/cover.png), [mobile cover](../artifacts/v2/exploration/directions/cinematic/mobile/cover.png), [event](../artifacts/v2/exploration/directions/cinematic/desktop/day.png) | Strongest hero and event drama; needed a calmer reading scene. |
| Personal Luxury Invitation | [Desktop letter](../artifacts/v2/exploration/directions/personal/desktop/letter.png), [mobile letter](../artifacts/v2/exploration/directions/personal/mobile/letter.png), [event](../artifacts/v2/exploration/directions/personal/desktop/day.png) | Best intimate letter and stationery language; alone it understated the celebration. |

Selected a coherent hybrid: cinematic cover/event/finale with the personal stationery and letter. A single palette, type system, sharp rules, and restrained shadows connect all seven scenes.

## Seven scenes and visual review

1. Envelope: deeper paper layers, wax seal, lighting, shadow, and tactile 3D opening.
2. Cover: full-bleed original gray portrait, oversized title and date in negative space, clear invitation cue.
3. Letter: personalized Vietnamese salutation and concise copy on sand paper in a dark reading room.
4. Journey: Student-to-Engineer type reveal and a vertical, sequential milestone line.
5. Event: crimson poster led by `20`, with the month/year and dark countdown strip. Unknown time and venue remain unfilled.
6. RSVP: personalized guest name, larger response controls and form text, confirmation and commemorative PNG ticket.
7. Finale: original orange-curtain photograph fills the stage, with opening curtains and closing message.

Pass 1 was captured at [desktop](../artifacts/v2/pass1/desktop/full-page.png) and [mobile](../artifacts/v2/pass1/mobile/full-page.png). Review found navigation overlapping the scroll story, margins around the final photo, and RSVP needing a more personal lead. Pass 2 removed sticky navigation, made the finale full width, added the guest-name strip, and refined the cover entrance. See [desktop pass 2](../artifacts/v2/pass2/desktop/full-page.png) and [mobile pass 2](../artifacts/v2/pass2/mobile/full-page.png). Final production screenshots: [desktop](../artifacts/v2/after/desktop/full-page.png), [mobile](../artifacts/v2/after/mobile/full-page.png). Individual scene screenshots live beside each full-page image.

## Verification and limits

`npm.cmd run build` passed. `npm.cmd run verify` against local production port 3001 passed the envelope and curtain reveal, demo RSVP and ticket download, invalid invitation response, admin API 401, keyboard use with reduced motion, Vietnamese font loading, and no browser errors. Document overflow was false at 320, 375, 390, 430, 768, 1024, 1440, and 1920px. See [final verification output](../artifacts/v2/verify-final.txt).

The local headless browser measurements are diagnostic only; they are not Lighthouse or field scores. A 320px automated run recorded CLS about 0.12 after the full interaction sequence; a focused capture did not reproduce a shift in the intro, cover, RSVP, or ticket. Recheck this on real devices. Supabase credentials are not configured, so database-backed invitations and RSVP persistence cannot be verified here. Real mobile devices, in-app browsers, and a licensed audio track were unavailable. No deployment was performed.
