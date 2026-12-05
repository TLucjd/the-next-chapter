# Portrait cutout art direction V3

## Source and extraction

The untouched source photographs remain [portrait.webp](../public/portrait.webp) and [curtain.webp](../public/curtain.webp). The built-in image editing tool was asked to remove only the background, keep the person's face, glasses, hair, gown, hands, and certificate unchanged, and return transparent PNGs. Since generative edits can redraw small details, **none of their generated RGB pixels are used in the site**. Only their alpha segmentation was retained in [portrait-alpha.png](../assets/cutout-masks/portrait-alpha.png) and [curtain-alpha.png](../assets/cutout-masks/curtain-alpha.png). [build-cutouts.mjs](../scripts/build-cutouts.mjs) applies those masks to decoded original photograph pixels and exports 1024×1536 transparent WebP assets: [portrait-cutout-v2.webp](../public/portrait-cutout-v2.webp) and [curtain-cutout-v2.webp](../public/curtain-cutout-v2.webp). The versioned hero URL bypasses the older optimized-image cache.

The hero uses the first cutout. The second cutout was evaluated on a layered stage, but a fine orange fringe from the source curtain remained visible around the gown. The final composition therefore uses the **original full-bleed curtain photograph**, with staged curtains and spotlight layers. The alternate cutout is retained as an exploration asset. No generated face or certificate is shipped in the rendered experience.

Image editing prompts used with the built-in tool:

- Portrait: “Remove only the gray background and export a genuinely transparent high-resolution PNG. Preserve the exact photographed person: face, expression, glasses, hair, skin, gown, orange stole, green trim, both hands, and red graduation certificate, including its existing lettering. No regenerated anatomy, retouching, or new backdrop.”
- Curtain: “Remove only the orange curtain background and export a genuinely transparent high-resolution PNG. Preserve the exact photographed person, pose, proportions, lighting, facial features, gown, hands, and original certificate lettering. No regenerated anatomy, retouching, or new backdrop.”

## Three rendered hero compositions

Each uses the actual portrait cutout, source photograph pixels, website type, date, and colors. The concepts were rendered in Chrome at 1440px and 390px before selecting the implementation.

| Direction | Desktop | Mobile | Evaluation |
| --- | --- | --- | --- |
| Layered Editorial | [Preview](../artifacts/v3/concepts/editorial/desktop.png) | [Preview](../artifacts/v3/concepts/editorial/mobile.png) | Strong magazine hierarchy, paper warmth, face clearly visible. Selected for the hero. |
| Cinematic Spotlight | [Preview](../artifacts/v3/concepts/spotlight/desktop.png) | [Preview](../artifacts/v3/concepts/spotlight/mobile.png) | Dramatic depth, but the black gown and dark setting merge too much. |
| Creative Graduation Poster | [Preview](../artifacts/v3/concepts/poster/desktop.png) | [Preview](../artifacts/v3/concepts/poster/mobile.png) | Memorable red poster, but it repeats the crimson event section and reduces scene contrast. |

The implemented cover uses a paper texture, large `THE NEXT` behind the subject, `CHAPTER.` in front of the gown, vertical `2026`, a full-width date/guest strip, and an invitation CTA. The face stays unobscured. Mobile moves the portrait, title, and CTA independently rather than stacking desktop columns.

## Typography comparison with Vietnamese copy

The actual personalized letter and event section were rendered with [Playfair Display](../artifacts/v3/typography/playfair/mobile/letter.png), [Fraunces](../artifacts/v3/typography/fraunces/mobile/letter.png), and [Be Vietnam Pro](../artifacts/v3/typography/be-vietnam-pro/mobile/letter.png), each with loaded Vietnamese glyphs. [Desktop event previews](../artifacts/v3/typography/fraunces/desktop/day.png) are also available beside the letter screenshots. Fraunces has the strongest editorial title character; Be Vietnam Pro reads best for paragraphs and controls. The production letter retains Noto Serif for Vietnamese headings because its accents remain most balanced at the chosen size and line height. The self-hosted fonts require no external font request.

## Motion and visual refinement

The cover has separate surface, rear type, portrait, foreground type, and metadata layers. Its portrait reveals through a mask and small camera-scale transition, while the foreground title enters later. In browsers with view timelines, the paper surface, rear title, and year scroll at separate depths. The closing image scales subtly while the curtain layers open. Reduced-motion visitors receive the completed static composition.

Browser review captures: [pass 1 desktop](../artifacts/v3/pass1/desktop/cover.png), [pass 1 mobile](../artifacts/v3/pass1/mobile/cover.png); [pass 2 desktop](../artifacts/v3/pass2/desktop/cover.png), [pass 2 mobile](../artifacts/v3/pass2/mobile/cover.png); [pass 3 finale](../artifacts/v3/pass3/desktop/final.png); [pass 4 finale](../artifacts/v3/pass4/desktop/final.png). Pass 1 exposed weak date contrast over the gown and a final image that loaded too late. Pass 2 gave the date a dedicated strip and eagerly loaded the final image. Pass 3 revealed a visible edge fringe in the second cutout and an overly close desktop crop of the original photo. Pass 4 uses the original image with a narrower feathered stage crop, restoring the whole face. Final production [desktop page](../artifacts/v3/after/desktop/full-page.png) and [mobile page](../artifacts/v3/after/mobile/full-page.png) include all scenes.

## Verification and limits

`npm.cmd run build` passed. `npm.cmd run verify` against the local production server passed demo RSVP, ticket download, invalid invitation handling, unauthorized admin API, keyboard opening with reduced motion, curtain reveal, Vietnamese font load, and no document overflow at 320, 375, 390, 430, 768, 1024, 1440, or 1920px. Browser JavaScript/request error arrays were empty. See [verification output](../artifacts/v3/verify-final.txt).

The visual review used headless Chrome and local server screenshots. Real-device rendering, in-app browsers, and Supabase-backed RSVP were not available for this review. A 320px scripted interaction recorded CLS about 0.12, while wider runs were near zero; this needs a real-device check. No deployment was performed.

## Cutout rendering regression fixed

A later rebuild of the alpha-only masks exposed a display bug: Sharp returned the grayscale PNG as three raw channels, while the compositing script indexed it as one channel. This produced horizontal stripes and removed much of the face in the hero. [build-cutouts.mjs](../scripts/build-cutouts.mjs) now explicitly extracts channel 0, checks buffer lengths and channel counts, and checks opaque face/body and transparent background sample pixels after export. The fixed hero uses a versioned, direct WebP URL so Next's older optimized-image cache cannot serve the broken asset. [Desktop](../artifacts/v3/display-fix/desktop/cover.png) and [mobile](../artifacts/v3/display-fix/mobile/cover.png) browser captures show the restored portrait. The [new browser verification](../artifacts/v3/verify-display-fix.txt) passed without browser errors or horizontal overflow. Development indicators were also disabled in `next.config.js` so the Next badge does not repeat in full-page captures.
