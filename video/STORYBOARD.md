# Storyboard: « Une commande, de bout en bout »

72.4 s, 1920 x 1080, 60 fps, French on-screen text, no voice, sound effects only (bundled HyperFrames library).

| Time (s) | Scene | On-screen text | Picture | Sound |
|---|---|---|---|---|
| 0 – 6.5 | Showroom | Le bon matériel, sans détour. | Navy hero, light beams, AirPods Max rising into the light; headline types in letter by letter | bass impact as the product lands |
| 6.0 – 16.0 | Catalogue | 21 produits, de vraies marques / Un clic, c'est dans le panier | Cursor clicks "Audio", the grid re-sorts; "Ajouter au panier" sends the photo flying into the cart, badge pops to 1 | clicks, whoosh, pop |
| 15.5 – 21.6 | Cart | Votre panier, gardé en base | Iris from the cart; "+" to 2, totals count to 1 158,00 €; "Passer au paiement" | click, pop, click |
| 21.1 – 30.3 | Stripe | Paiement sécurisé par Stripe | The button grows into the payment panel; test card 4242 typed; "Payer 1 158,00 €", spinner | whoosh, typing, keys, click; riser starts |
| 29.8 – 36.8 | Payoff | Confirmé par le webhook Stripe | Pending order; payment_intent.succeeded flies in; the checkmark draws itself | whoosh, impact on the checkmark |
| 36.3 – 46.8 | Admin | De l'autre côté, l'admin / Commandes, produits, clients | KPIs count up, today's bar grows, tooltip; click "Commandes", the paid order lands on top | pop, click, pop |
| 46.3 – 64.3 | Under the hood | React, Express, MongoDB, Stripe / 91 tests automatisés / Docker et GitHub Actions | The order travels React → API → MongoDB, Stripe calls back by webhook; 46 + 45 tests; 4 CI steps turn white | pops and soft clicks on each arrival, whooshes between beats |
| 63.8 – 72.4 | End card | TechShop / Boutique e-commerce fullstack / github.com/ArfaouiBadi/project_frontend_arfaouibadi | Back in the lit showroom; wordmark wiped in, then the repository | impact, pop |

Facts on screen come from the repository: 21 products, 46 backend + 45 frontend tests, the CI steps in `.github/workflows/ci.yml`, real labels and prices. The customer, order numbers, dates and dashboard revenue are fictional demo data. The site is not deployed, so nothing claims it is live.
