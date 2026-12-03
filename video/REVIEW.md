# Review

## Checks
- `npx hyperframes check`: 0 errors, 50/50 contrast samples pass.
- Remaining warnings, accepted:
  - Product UI text under the 28 px phone floor (buttons, table cells, axis labels). The UI is rebuilt at 1.4x its real size and the film is made for a projector at 1080p; the story is carried by the 76–104 px titles.
  - `line_unread` on the cart badge digits, the "Payée" badge and a node subtitle: they flag the pop animation on UI chrome, not text meant to be read.

## Fixed after the first review
- Cart badge overlapped the "Panier" label: pill widened.
- Revenue bars floated above the baseline (scaling SVG rects from 0 leaves an offset): bars now grow by animating their own height.
- Admin KPIs showed their final totals before counting (a second `fromTo` rendered at build time): later counts use `immediateRender: false`.
- The architecture diagram's "Stripe" node stayed visible, blurred, during the tests beat: pushed fully off-screen.
- `payment_intent.succeeded` was on screen 0.4 s: it now arrives earlier and holds about 1.2 s.
- The chart tooltip held 1.4 s: now about 2.2 s.
- A 3.75 s still stretch after the test counters: the pipeline beat starts 1.6 s earlier (film 72.4 s).

## Defaults avoided (SPEC BANNED list)
No particles, glass, purple gradients, docked logo, fade-only transitions or invented stats. The navy hero uses the site's own LightRays look, and the product fills about 65% of the frame height.

## Sound
Measured, not heard: every effect is placed so its measured peak lands one frame after its picture. Riser and impact files peak near 0 dBFS, so they play at 0.28–0.55 volume.
