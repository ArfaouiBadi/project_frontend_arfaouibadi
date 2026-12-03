# TechShop: une commande, de bout en bout

GOAL:    the jury follows one purchase from the shop window to the database and leaves knowing the project is a complete, tested full-stack product.
OUTPUT:  HyperFrames, 1920 x 1080, rendered at 60 fps.
TIME:    74 s. No music: the cursor, the cuts and the payoff carry the sound (bundled SFX only).

LOOK
- Worlds, each taken from the real app:
  - Showroom (hero, end card): navy #0E1633 -> #1B2550 radial, soft top light beams (the site's LightRays), product photo lit from above with a light pool under it.
  - Shop (catalogue, cart, payment, confirmation): ground #DDE1E8, the app on #E8EBF0 with its navy header, white cards #FFFFFF radius 30, shadow 0 30px 60px -30px rgba(14,22,51,.35).
  - Admin: same app, sidebar + white panels, cobalt bars.
  - Under the hood: flat cobalt #3246FF field, white 3px line diagrams, no gradient.
- Ink #0E1633; muted #566078; accent cobalt #3246FF only on buttons, the active state and the stack world; coral #E5482B only on low stock; green #12804A only on paid/confirmed.
- Display: Archivo Black (bundled; the site's own Archivo at heavy weight), titles 84 px, line-height 0.98, tracking -2%. Body/UI: Inter 400-800, UI text >= 20 px, read text >= 26 px.
- The UI is rebuilt at 1.4x its real size from the app's own CSS and labels, bleeding off the right and bottom edges. Demo data is fictional (customer, order number, revenue).

OBJECTS: AirPods Max Argent (the thread), the cart badge, the Stripe card form, the order checkmark, the revenue chart bar for today, the order row, the architecture nodes, the test counters, the CI steps, the TechShop wordmark.

MOTION
- Enter: expo.out 0.13-0.5 s. Exit/whip: power3.in 0.35-0.5 s with blur 10-14 px. Camera/drift: sine.inOut.
- Cursor: 62 px tall, power3.inOut travel 0.6-0.9 s, press = scale 0.86 for 0.08 s + ripple 0.4 s; its click causes the next thing on the same frame.
- Titles arrive whole on the action that causes them (mask wipe 0.25 s), then hold still.
- Every scene enters through a spatial move: rise, iris from the clicked object, button-to-panel morph, whip push, iris from the card, cobalt wipe, drop.

SHOTS (global seconds)
- 0.0-6.5   Showroom: AirPods Max rises into the light; headline types in. Exit: tilt down.
- 6.0-16.0  Catalogue: click "Audio", the grid re-sorts; click "Ajouter au panier", the photo flies into the cart, badge pops. Exit: iris from the cart pill.
- 15.5-21.6 Cart: "+" to 2, total counts to 1 158,00 €; click "Passer au paiement". Exit: the button becomes the payment panel.
- 21.1-30.3 Stripe: test card 4242 typed, "Payer 1 158,00 €", spinner. Exit: whip left.
- 29.8-36.8 Payoff: pending -> payment_intent.succeeded arrives -> checkmark draws. Riser crests here. Exit: iris.
- 36.3-46.8 Admin: KPIs count, today's bar grows; click "Commandes", the paid order row lands on top. Exit: cobalt wipe.
- 46.3-65.9 Under the hood: the order travels React -> API Express -> MongoDB, Stripe calls back by webhook; 46 + 45 tests; CI steps turn green. Exit: drop.
- 65.4-74.0 End card: wordmark wiped in on an impact, tagline, GitHub URL held 4 s.

BANNED: floating particles, glass cards, purple gradients, three-card feature rows, text drifting after it lands, fade-only transitions, a docked logo, invented stats (every number shown on a title is from the repo: 21 products, 46 + 45 tests), chime/sparkle/ping sounds, a "live" claim (the site is not deployed).

QA: frame 0 shows the lit product (not black); each click frame shows the ripple and its effect; no text under 20 px; title-safe 192-1728 x 108-972 for titles; jump scan clean.
