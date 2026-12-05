# Design direction V2

The current cutout-led V3 cover and final-curtain decision are documented in [CREATIVE_ART_DIRECTION_V3.md](CREATIVE_ART_DIRECTION_V3.md). The direction below describes the V2 base retained in the other scenes.

**Modern Cinematic Editorial** combines a theatrical opening and closing with a quiet, personal letter. The visual sequence is: dark stationery → photographic magazine cover → sand paper in a dark reading room → charcoal journey → crimson event poster → light personalized RSVP → orange curtain stage.

Palette: charcoal `#151412`, ivory `#FAF7F0`, sand `#E4D9C8`, amber `#D69A50`, crimson `#922D35`. The colors mark changes in the story; amber is reserved for focus and the date, while crimson carries the event poster and stationery details.

Type: self-hosted **Fraunces 600/700** for English display, **Noto Serif** for Vietnamese serif headings and guest names, **Be Vietnam Pro** for body, labels, controls, and metadata. This follows rendered comparisons of Playfair Display, Cormorant Garamond, and Fraunces on actual site copy. Body copy is approximately 17–20px; fluid display sizes are set with `clamp()`. Vietnamese headings get enough line height for accents.

The gray portrait is the full-bleed cover image with text in its negative space. The orange-curtain photograph fills the final stage. Both original photographs remain intact. The letter uses a paper plane, inset rule, and offset crimson shadow; the event is a poster dominated by `20`, with a separate dark countdown strip. RSVP names the guest before requesting a response.

Motion follows the action: tactile envelope opening, cover image and type entrance, slight paper rotation, journey type and timeline reveal, response selection, and curtain opening. Optional desktop portrait drift uses a view timeline where supported. `prefers-reduced-motion` removes decorative movement. Full exploration and review evidence is in [REDESIGN_V2.md](REDESIGN_V2.md).
