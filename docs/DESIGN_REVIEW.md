# Design review

The current V2 visual review, two refinement passes, and final before/after screenshots are documented in [REDESIGN_V2.md](REDESIGN_V2.md). The notes below describe the earlier V1 review.

Reviewed screenshots of the intro, cover, letter, journey, event poster, RSVP, final curtain, guest pass and admin login at 1440px and 390px, plus 320px layout.

## Improvements made

- Replaced the original generic stacked sections with editorial compositions and deliberate transitions.
- Made the cover portrait dominant on desktop and portrait-first on mobile without placing type across the face.
- Preserved both original photographs without retouching or generated replacements.
- Self-hosted fonts after a real browser test showed blocked external Google Fonts.
- Replaced Cormorant Garamond in Vietnamese serif headings with Noto Serif and increased line height after finding cramped accents; checked `Gửi Nguyễn Ánh` and `Tấn Lực` in mobile screenshots.
- Corrected mobile horizontal overflow found by browser measurement.
- Kept event time and location pending rather than inventing them.

## Limits

The admin dashboard with real data cannot be visually reviewed before Supabase configuration. Audio behavior cannot be checked until a licensed track is supplied. Full Lighthouse scores and in-app browser rendering have not been measured.
