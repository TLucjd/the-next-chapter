# Motion storyboard V2

V3 adds separate cover surface/type/portrait depth, a portrait mask entrance, and an original-photo stage with opening curtains. See [CREATIVE_ART_DIRECTION_V3.md](CREATIVE_ART_DIRECTION_V3.md) for the current cover and finale review. The other scene treatments below remain in use.

| Scene | Trigger | Treatment | Reduced motion |
| --- | --- | --- | --- |
| 01 Envelope | Entry; click or keyboard | Slow envelope float; wax seal releases, 3D flap opens, paper rises | Opens immediately |
| 02 Cover | Envelope completion or skip | Portrait uncovers vertically; title and details enter in short stagger; optional desktop view-timeline portrait drift | Static portrait and type |
| 03 Letter | Scroll intersection | Paper turns subtly into place; reading copy stays still | Static paper |
| 04 Journey | Scroll intersection | Student/Engineer typography resolves; vertical milestones enter in sequence | All typography and milestones visible |
| 05 Event | Scroll; time change | Poster is stable; the enlarged day count anchors an editorial time ruler and seconds change with a restrained digit flip | Same clock, no decorative movement |
| 06 RSVP | Selection; submit | Selected response changes state; restrained celebration on Yes; guest pass is available after success | Celebration omitted |
| 07 Curtain | Scroll intersection | Two curtains move aside to reveal the original orange portrait | Portrait shown immediately |

The shared IntersectionObserver, opening and countdown timers, audio fade timer, and visibility listener are cleaned up by the experience component. Motion is intentionally different for each scene, so reading passages do not repeatedly fade upward.
