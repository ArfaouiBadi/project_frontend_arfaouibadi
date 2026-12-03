# TechShop — Plateforme e-commerce fullstack

Boutique en ligne de produits informatiques : catalogue, panier, paiement Stripe (mode test) et confirmation de commande.

📘 **Documentation technique complète** (cas d'utilisation, diagrammes de classes, de séquence et d'états, API, sécurité, tests) : [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md), aussi en PDF : [docs/TechShop-Documentation.pdf](docs/TechShop-Documentation.pdf). 🎬 Vidéo de présentation : [video/renders/techshop-presentation.mp4](video/renders/techshop-presentation.mp4).

**Stack :** React 19 + TypeScript (Vite) · GSAP + React Bits (animations) · Node.js 24 + Express 5 · MongoDB Atlas (Mongoose) · Stripe (PaymentIntents + Elements + webhooks) · Jest · Docker · GitHub Actions · Render / Vercel.

## Architecture

Monorepo (npm workspaces) en deux espaces :

```
.
├── backend/                 API REST Express
│   ├── src/
│   │   ├── models/          Product, Cart, Order (Mongoose)
│   │   ├── routes/          products, cart, checkout, orders, webhook
│   │   ├── app.js           Configuration Express (CORS, JSON, gestion d'erreurs)
│   │   ├── server.js        Connexion MongoDB + démarrage
│   │   ├── stripe.js        Client Stripe
│   │   ├── data/            Catalogue : 21 produits réels (products.json)
│   │   └── seed.js          Import du catalogue dans MongoDB
│   ├── tests/               Jest + Supertest + MongoDB en mémoire
│   └── Dockerfile
├── frontend/                Application React/TypeScript
│   ├── src/
│   │   ├── api.ts           Appels HTTP (Axios)
│   │   ├── context/         CartContext (état global du panier)
│   │   ├── components/      Header, Hero, cartes produit, composants React Bits
│   │   ├── lib/motion.ts    GSAP (plugins, animation « vol vers le panier »)
│   │   └── pages/           Accueil, Produit, Panier, Paiement, Commande
│   ├── test/                Jest + Testing Library
│   ├── Dockerfile           Build Vite servi par nginx
│   └── vercel.json
├── .github/workflows/ci.yml Pipeline CI/CD
├── docker-compose.yml       Stack locale complète (Mongo + API + front)
└── render.yaml              Blueprint de déploiement de l'API
```

### Parcours d'achat

```
Catalogue ──ajout──▶ Panier (MongoDB) ──▶ POST /api/checkout
                                              │ crée Order "pending"
                                              │ crée PaymentIntent Stripe
                                              ▼
                          Stripe Elements (carte) ── confirmPayment ──▶ Stripe
                                                                          │
              /orders/:id ◀── redirection (return_url)                    │ webhook
              (interroge le statut)                                       ▼
                                        POST /api/webhooks/stripe : Order "paid",
                                        décrément du stock, suppression du panier
```

### API

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/health` | Vérification de santé |
| GET | `/api/products?category=` | Liste des produits (filtre optionnel) |
| GET | `/api/products/:id` | Détail d'un produit |
| POST | `/api/cart` | Crée un panier vide |
| GET | `/api/cart/:id` | Consulte un panier |
| POST | `/api/cart/:id/items` | Ajoute un article `{ productId, quantity }` |
| PATCH | `/api/cart/:id/items/:productId` | Modifie la quantité `{ quantity }` |
| DELETE | `/api/cart/:id/items/:productId` | Supprime un article |
| POST | `/api/checkout` | Crée la commande et le PaymentIntent `{ cartId }` → `{ orderId, clientSecret }` |
| GET | `/api/orders/:id` | Statut et contenu d'une commande |
| POST | `/api/webhooks/stripe` | Webhook Stripe (signature vérifiée) |
| POST | `/api/auth/register` | Crée un compte client `{ name, email, password }` → `{ token, user }` |
| POST | `/api/auth/login` | Connexion `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | Utilisateur connecté *(connexion requise)* |
| GET | `/api/orders/mine` | Commandes du client connecté *(connexion requise)* |
| GET | `/api/admin/stats` | Chiffre d'affaires, CA par jour, meilleures ventes, stock faible *(admin)* |
| POST / PUT / DELETE | `/api/admin/products[/:id]` | Création, modification, suppression de produits *(admin)* |
| GET | `/api/admin/orders?status=` | Toutes les commandes avec le client *(admin)* |
| GET | `/api/admin/users` | Comptes, commandes payées et montant dépensé *(admin)* |

Les routes protégées attendent l'en-tête `Authorization: Bearer <token>`. Les erreurs sont renvoyées au format `{ "error": "message" }` avec le code HTTP adapté (400 validation, 401 non connecté, 403 réservé aux admins, 404 introuvable, 409 conflit, 502 Stripe indisponible, 500 erreur interne).

### Comptes et administration

- **Clients** : inscription et connexion (`/register`, `/login`), page « Mon compte » avec l'historique des commandes. La commande sans compte reste possible ; une commande passée connecté est liée au client.
- **Administrateur** : le compte admin n'est jamais créé par le formulaire public (qui crée toujours un client). Il est créé par `npm run create-admin` à partir de `ADMIN_EMAIL` / `ADMIN_PASSWORD` dans `backend/.env`.
- **Tableau de bord** (`/admin`) : vue d'ensemble (indicateurs, graphique du chiffre d'affaires sur 14 jours, meilleures ventes, alertes de stock), gestion des produits (ajout, modification, suppression, recherche), commandes filtrables par statut, liste des clients.

## Choix techniques

- **Prix en centimes (entiers)** : évite les erreurs d'arrondi des flottants et correspond directement au format attendu par Stripe.
- **Montant calculé côté serveur** : le total du paiement est recalculé à partir des prix en base au moment du checkout ; le client ne transmet que l'identifiant du panier.
- **Panier persisté en base** : le navigateur ne conserve que l'identifiant (`localStorage`). Un index TTL MongoDB supprime automatiquement les paniers abandonnés après 7 jours d'inactivité. Le stock est vérifié à chaque ajout et au checkout.
- **Commande = instantané** : nom et prix sont copiés dans la commande pour qu'elle reste exacte si le produit change ensuite.
- **Webhook comme source de vérité** : la redirection Stripe ne prouve pas le paiement ; seul le webhook signé passe la commande en `paid`. La page de confirmation interroge l'API jusqu'à ce que le statut change. Le traitement est idempotent (un événement rejoué ne décrémente pas le stock deux fois).
- **Signature vérifiée sur le corps brut** : la route webhook est montée avec `express.raw()` *avant* `express.json()`.
- **React Context plutôt que Redux** : l'état global se limite au panier ; un Context suffit et reste simple à maintenir.
- **Express 5** : les erreurs des handlers `async` remontent automatiquement au middleware d'erreurs, sans `try/catch` répétés.
- **Données réelles** : noms, marques et photos détourées des produits proviennent du jeu de données public [DummyJSON](https://dummyjson.com) ; les fiches techniques, descriptions en français et prix en euros ont été rédigés à la main (les poids et garanties du jeu de données sont aléatoires). Le tout est figé dans `backend/src/data/products.json` pour un seed reproductible.
- **Animations (GSAP + [React Bits](https://reactbits.dev))** : une seule séquence d'ouverture (titre lettre par lettre avec `SplitText`, produit éclairé par `LightRays`), puis des animations qui répondent aux actions : filtres du catalogue réarrangés avec GSAP Flip, photo qui « vole » vers le panier, ligne du panier qui se replie à la suppression, coche dessinée à la confirmation du paiement. Composants React Bits utilisés : SplitText, LightRays, LogoLoop, SpotlightCard, Magnet, AnimatedContent (licence MIT + Commons Clause, mention conservée dans chaque fichier). Toutes les animations sont désactivées si le système demande de réduire les animations (`prefers-reduced-motion`).
- **Typographie** : une seule famille, Archivo, dont l'axe de largeur est exploité (titres très étendus, texte courant normal, prix en chiffres tabulaires).
- **Authentification JWT** : mots de passe hachés avec `scrypt` (module `crypto` de Node, sel aléatoire, comparaison en temps constant) ; jeton signé valable 7 jours. Le rôle est relu en base à chaque requête : retirer les droits d'un admin prend effet immédiatement. Le même message d'erreur est renvoyé pour un e-mail inconnu ou un mauvais mot de passe. Les protections côté front (routes `/admin`, `/account`) sont un confort : l'API vérifie les droits à chaque appel.
- **Tests sans dépendances externes** : MongoDB en mémoire (`mongodb-memory-server`) ; Stripe : vrai SDK avec appel réseau mocké, et signatures de webhook générées comme le fait Stripe (la vérification est donc réellement testée).

Bonus réalisés : décrémentation du stock après paiement, page de suivi de commande (`/orders/:id`), fiche produit avec galerie et caractéristiques (`/products/:id`), authentification JWT avec commandes liées au client, tableau de bord d'administration.

## Installation locale

Prérequis : Node.js 24+, un cluster MongoDB Atlas (ou MongoDB local), un compte Stripe en mode test, [Stripe CLI](https://docs.stripe.com/stripe-cli).

```bash
npm install
```

Créer `backend/.env` à partir de `backend/.env.example` :

```
PORT=5000
MONGODB_URI=mongodb+srv://...           # chaîne de connexion Atlas
STRIPE_SECRET_KEY=sk_test_...           # Dashboard Stripe > Développeurs > Clés API
STRIPE_WEBHOOK_SECRET=whsec_...         # affiché par `stripe listen` (voir ci-dessous)
CLIENT_URL=http://localhost:5173
JWT_SECRET=...                          # longue chaîne aléatoire (voir .env.example)
ADMIN_EMAIL=...                         # compte admin créé par `npm run create-admin`
ADMIN_PASSWORD=...                      # 8 caractères minimum
```

Créer `frontend/.env` à partir de `frontend/.env.example` :

```
VITE_API_URL=http://localhost:5000/api
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

Insérer le catalogue, créer le compte administrateur, puis lancer l'API et le front ensemble :

```bash
npm run seed
npm run create-admin -w backend
npm run dev
```

Front : http://localhost:5173 — API : http://localhost:5000/api

### Tester les webhooks en local

Dans un second terminal :

```bash
stripe listen --forward-to localhost:5000/api/webhooks/stripe
```

Copier le secret `whsec_...` affiché dans `STRIPE_WEBHOOK_SECRET`, puis redémarrer l'API. Carte de test : `4242 4242 4242 4242`, date future, CVC quelconque (carte refusée : `4000 0000 0000 0002`).

### Avec Docker

Créer `.env` à la racine à partir de `.env.example`, puis :

```bash
docker compose up --build
docker compose exec backend node src/seed.js
```

Front : http://localhost:8080 — API : http://localhost:5000/api

## Scripts

| Commande | Effet |
|---|---|
| `npm install` | Installe les dépendances des deux espaces |
| `npm run dev` | Lance l'API et le front simultanément |
| `npm run seed` | Réinitialise les produits de démonstration |
| `npm test` | Tests backend puis frontend |
| `npm run build` | Vérification TypeScript + build de production du front |
| `npm start` | Démarre l'API en production |

## Tests

```bash
npm test -w backend    # 46 tests : produits, données du seed, panier, checkout, webhook, commandes, comptes, administration
npm test -w frontend   # 45 tests : appels API, catalogue, fiche produit, panier, paiement, confirmation, connexion, administration
```

## CI/CD

`.github/workflows/ci.yml`, à chaque push et pull request :

1. **test** : installation, tests backend, tests frontend, vérification des types et build ;
2. **docker** : construction des deux images ;
3. **deploy** (push sur `main` uniquement, si les étapes précédentes passent) : déclenche les déploiements Render et Vercel via leurs *deploy hooks*.

Secrets GitHub à créer (Settings > Secrets and variables > Actions) : `RENDER_DEPLOY_HOOK_URL`, `VERCEL_DEPLOY_HOOK_URL`. Sans ces secrets, l'étape de déploiement est simplement ignorée.

## Déploiement

### 1. MongoDB Atlas
Créer un cluster gratuit, un utilisateur, et autoriser l'accès réseau (`0.0.0.0/0` pour Render). Récupérer la chaîne de connexion.

### 2. Backend sur Render
- New > Blueprint, sélectionner le dépôt (`render.yaml` est détecté), ou New > Web Service avec *Root Directory* `backend`, build `npm install --omit=dev`, start `npm start`.
- Variables : `MONGODB_URI`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CLIENT_URL` (URL Vercel du front), `JWT_SECRET` (longue chaîne aléatoire ; générée automatiquement avec le Blueprint).
- Créer le compte admin une fois, depuis votre poste : `ADMIN_EMAIL`, `ADMIN_PASSWORD` et le `MONGODB_URI` d'Atlas dans `backend/.env`, puis `npm run create-admin -w backend`.
- Settings > Deploy Hook : copier l'URL dans le secret GitHub `RENDER_DEPLOY_HOOK_URL`.
- Lancer le seed une fois depuis le Shell Render : `node src/seed.js`.

### 3. Webhook Stripe de production
Dashboard Stripe (mode test) > Développeurs > Webhooks > Ajouter un endpoint :
`https://<api>.onrender.com/api/webhooks/stripe`, événements `payment_intent.succeeded` et `payment_intent.payment_failed`. Copier le secret de signature dans `STRIPE_WEBHOOK_SECRET` sur Render.

### 4. Frontend sur Vercel
- Importer le dépôt, *Root Directory* `frontend` (preset Vite détecté).
- Variables : `VITE_API_URL=https://<api>.onrender.com/api`, `VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...`.
- Settings > Git > Deploy Hooks : copier l'URL dans le secret GitHub `VERCEL_DEPLOY_HOOK_URL`.
- Alternative Netlify : base `frontend`, commande `npm run build`, dossier `dist` (`public/_redirects` gère le routage SPA).

### 5. Vérification de bout en bout
Catalogue → ajout au panier → paiement avec `4242 4242 4242 4242` → page de commande « paiement confirmé » → stock décrémenté dans le catalogue.

## Limites connues

- Les photos produits sont servies par le CDN de DummyJSON : si ce service est indisponible, les images ne s'affichent plus.
- Le stock est vérifié au checkout mais pas réservé : deux paiements simultanés sur la dernière unité peuvent le rendre négatif.
- Pas d'authentification : le panier et la commande sont identifiés par leur id (non devinable). Piste d'amélioration : JWT pour lier panier et commandes à un utilisateur.
