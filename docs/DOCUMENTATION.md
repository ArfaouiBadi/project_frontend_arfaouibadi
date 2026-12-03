# TechShop — Documentation technique

Plateforme e-commerce fullstack de vente de produits informatiques : catalogue, panier, paiement Stripe, comptes clients et tableau de bord d'administration.

| | |
|---|---|
| Dépôt | https://github.com/ArfaouiBadi/project_frontend_arfaouibadi |
| Frontend | React 19, TypeScript, Vite, GSAP, React Bits |
| Backend | Node.js 24, Express 5, Mongoose 9, Stripe, JSON Web Token |
| Base de données | MongoDB (Atlas en production, en mémoire pour les tests) |
| Qualité | 46 tests backend + 45 tests frontend (Jest), GitHub Actions, Docker |

Les diagrammes sont écrits en [Mermaid](https://mermaid.js.org) : GitHub les affiche directement.

## Sommaire

1. [Contexte et objectifs](#1-contexte-et-objectifs)
2. [Acteurs et fonctionnalités](#2-acteurs-et-fonctionnalités)
3. [Diagramme de cas d'utilisation](#3-diagramme-de-cas-dutilisation)
4. [Fiches des cas d'utilisation principaux](#4-fiches-des-cas-dutilisation-principaux)
5. [Architecture](#5-architecture)
6. [Modèle de données](#6-modèle-de-données)
7. [Diagrammes de classes](#7-diagrammes-de-classes)
8. [Diagrammes de séquence](#8-diagrammes-de-séquence)
9. [Diagrammes d'états](#9-diagrammes-détats)
10. [Diagramme d'activité : parcours d'achat](#10-diagramme-dactivité--parcours-dachat)
11. [Référence de l'API](#11-référence-de-lapi)
12. [Sécurité](#12-sécurité)
13. [Interface utilisateur et animations](#13-interface-utilisateur-et-animations)
14. [Tests](#14-tests)
15. [Intégration et déploiement continus](#15-intégration-et-déploiement-continus)
16. [Configuration](#16-configuration)
17. [Structure du dépôt](#17-structure-du-dépôt)
18. [Limites connues et évolutions](#18-limites-connues-et-évolutions)
19. [Glossaire](#19-glossaire)

---

## 1. Contexte et objectifs

Le projet répond au workshop « Plateforme e-commerce fullstack avec React, Node.js, MongoDB et Stripe ». L'objectif est de livrer une boutique complète et déployable : modélisation des données, API REST sécurisée, paiement en ligne réel (en mode test Stripe), interface React, tests automatisés, conteneurisation et pipeline CI/CD.

**Périmètre fonctionnel**

- Consulter un catalogue de 21 produits réels (ordinateurs, smartphones, tablettes, audio, accessoires), le filtrer par catégorie et ouvrir la fiche d'un produit.
- Gérer un panier persistant (ajout, quantité, suppression) avec contrôle du stock.
- Payer par carte avec Stripe et recevoir une confirmation fiable, envoyée par webhook.
- Créer un compte, se connecter et consulter l'historique de ses commandes.
- Administrer la boutique : indicateurs de vente, gestion des produits, commandes et clients.

**Exigences non fonctionnelles**

| Exigence | Mise en œuvre |
|---|---|
| Fiabilité du paiement | Montant recalculé côté serveur, statut « payé » uniquement sur webhook signé, traitement idempotent |
| Sécurité | Mots de passe hachés (scrypt), JWT, rôles vérifiés en base à chaque requête, validation des entrées |
| Qualité | 91 tests automatisés exécutés à chaque push |
| Portabilité | Images Docker pour l'API et le front, `docker compose` pour la stack locale |
| Accessibilité | Navigation clavier, libellés ARIA, focus visible, animations désactivées si `prefers-reduced-motion` |

---

## 2. Acteurs et fonctionnalités

| Acteur | Description | Peut |
|---|---|---|
| **Visiteur** | Toute personne sur le site, sans compte | Parcourir, filtrer, voir une fiche, gérer son panier, payer, suivre sa commande, créer un compte |
| **Client** | Visiteur connecté (rôle `customer`) | Tout ce que fait le visiteur, plus : voir son historique de commandes ; ses commandes sont liées à son compte |
| **Administrateur** | Compte de rôle `admin`, créé par script | Voir les statistiques, gérer les produits, consulter toutes les commandes et la liste des clients |
| **Stripe** | Système externe de paiement | Encaisser le paiement et notifier l'API par webhook |

---

## 3. Diagramme de cas d'utilisation

Mermaid n'a pas de type « cas d'utilisation » : le diagramme suit la notation UML avec un graphe (acteurs à gauche, cas d'utilisation en ellipses dans la frontière du système, relations `<<include>>` et `<<extend>>` en pointillés).

```mermaid
flowchart LR
    visiteur["👤 Visiteur"]
    client["👤 Client"]
    admin["👤 Administrateur"]
    stripe["🏦 Stripe<br/>(système externe)"]

    subgraph systeme["Système TechShop"]
        uc1(["Consulter le catalogue"])
        uc2(["Filtrer par catégorie"])
        uc3(["Consulter une fiche produit"])
        uc4(["Gérer le panier"])
        uc5(["Passer commande"])
        uc6(["Payer par carte"])
        uc7(["Suivre sa commande"])
        uc8(["Créer un compte"])
        uc9(["Se connecter"])
        uc10(["Consulter l'historique<br/>de ses commandes"])
        uc11(["Consulter les statistiques"])
        uc12(["Gérer les produits"])
        uc13(["Consulter les commandes"])
        uc14(["Consulter les clients"])
        uc15(["Confirmer le paiement<br/>(webhook)"])
    end

    client -. "hérite de" .-> visiteur
    admin -. "hérite de" .-> client

    visiteur --- uc1
    visiteur --- uc3
    visiteur --- uc4
    visiteur --- uc5
    visiteur --- uc7
    visiteur --- uc8
    visiteur --- uc9
    client --- uc10
    admin --- uc11
    admin --- uc12
    admin --- uc13
    admin --- uc14

    uc2 -. "&lt;&lt;extend&gt;&gt;" .-> uc1
    uc5 -. "&lt;&lt;include&gt;&gt;" .-> uc6
    uc10 -. "&lt;&lt;include&gt;&gt;" .-> uc9
    uc11 -. "&lt;&lt;include&gt;&gt;" .-> uc9
    uc12 -. "&lt;&lt;include&gt;&gt;" .-> uc9

    uc6 --- stripe
    stripe --- uc15
```

---

## 4. Fiches des cas d'utilisation principaux

### UC4 — Gérer le panier

| | |
|---|---|
| Acteur principal | Visiteur |
| Préconditions | Le produit existe et a du stock |
| Déclencheur | Clic sur « Ajouter au panier » (catalogue ou fiche produit) |
| Scénario nominal | 1. Le système crée un panier s'il n'en existe pas et mémorise son identifiant dans le navigateur. 2. Le système vérifie que la quantité demandée ne dépasse pas le stock. 3. L'article est ajouté (ou sa quantité augmentée). 4. Le compteur du panier est mis à jour. |
| Variantes | Modifier la quantité (− / +), supprimer un article |
| Exceptions | Stock insuffisant → message « Only N "X" left in stock » ; panier expiré → un nouveau panier est créé au prochain ajout |
| Postcondition | Le panier est enregistré en base ; il expire après 7 jours d'inactivité |

### UC5 + UC6 — Passer commande et payer

| | |
|---|---|
| Acteur principal | Visiteur ou client ; Stripe en acteur secondaire |
| Préconditions | Panier non vide, stock suffisant |
| Scénario nominal | 1. Le client ouvre la page de paiement. 2. Le système recalcule le total depuis les prix en base et crée une commande `pending`. 3. Le système crée un PaymentIntent Stripe et renvoie son `clientSecret`. 4. Le client saisit sa carte dans le formulaire Stripe et valide. 5. Stripe redirige vers la page de la commande. 6. Stripe envoie le webhook `payment_intent.succeeded` ; la commande passe à `paid`, le stock est décrémenté, le panier supprimé. 7. La page de commande affiche la confirmation. |
| Exceptions | Carte refusée → message Stripe sur le formulaire, commande `failed` via `payment_intent.payment_failed` ; Stripe indisponible → erreur 502 « Le service de paiement est indisponible » et commande `failed` ; stock épuisé entre-temps → 409 |
| Postcondition | Commande `paid` liée au client s'il était connecté |

### UC9 — Se connecter

| | |
|---|---|
| Acteur principal | Visiteur |
| Scénario nominal | 1. Saisie de l'e-mail et du mot de passe. 2. Le système vérifie le mot de passe (scrypt, comparaison en temps constant). 3. Le système renvoie un jeton JWT valable 7 jours. 4. Le jeton est stocké et envoyé dans l'en-tête `Authorization` des requêtes suivantes. 5. Redirection vers « Mon compte » (client) ou `/admin` (administrateur). |
| Exceptions | Identifiants faux → « E-mail ou mot de passe incorrect » (même message que l'e-mail existe ou non) |

### UC12 — Gérer les produits

| | |
|---|---|
| Acteur principal | Administrateur |
| Préconditions | Connecté avec le rôle `admin` |
| Scénario nominal | 1. L'administrateur ouvre « Produits ». 2. Il ajoute un produit ou en modifie un (nom, marque, catégorie, prix en euros, stock, photos, description, caractéristiques). 3. Le système valide (prix et stock entiers positifs) et enregistre. |
| Variante | Suppression après confirmation : le produit disparaît du catalogue et des paniers |
| Exceptions | Valeur invalide → 400 ; produit inconnu → 404 ; non-admin → 403 |

---

## 5. Architecture

### 5.1 Vue d'ensemble et déploiement

```mermaid
flowchart LR
    user(["Navigateur"])

    subgraph vercel["Vercel"]
        spa["Application React<br/>(SPA Vite)"]
    end

    subgraph render["Render"]
        api["API Express<br/>Node.js 24"]
    end

    subgraph atlas["MongoDB Atlas"]
        db[("Base techshop<br/>products, carts,<br/>orders, users")]
    end

    stripeapi["Stripe<br/>(mode test)"]
    gh["GitHub<br/>+ Actions"]

    user -- "HTTPS" --> spa
    spa -- "REST JSON<br/>Authorization: Bearer" --> api
    user -- "Stripe Elements<br/>(données carte)" --> stripeapi
    api -- "Mongoose" --> db
    api -- "PaymentIntents API" --> stripeapi
    stripeapi -- "Webhook signé" --> api
    gh -- "deploy hooks" --> render
    gh -. "Git" .-> vercel
```

Les données de carte vont directement du navigateur à Stripe (Stripe Elements) : elles ne passent jamais par l'API TechShop.

### 5.2 Architecture logicielle

Monorepo npm (workspaces) en deux espaces :

```mermaid
flowchart TB
    subgraph front["frontend/ — React + TypeScript"]
        direction TB
        main["main.tsx<br/>BrowserRouter, AuthProvider, CartProvider"]
        app["App.tsx<br/>Header, routes, pied de page"]
        pages["pages/<br/>Accueil, Produit, Panier, Paiement,<br/>Commande, Connexion, Mon compte, admin/*"]
        comps["components/<br/>Hero, ProductCard, RequireAuth,<br/>reactbits/*"]
        ctx["context/<br/>AuthContext, CartContext"]
        apimod["api.ts (Axios)"]
        main --> app --> pages --> comps
        pages --> ctx --> apimod
        pages --> apimod
    end

    subgraph back["backend/ — Express 5"]
        direction TB
        server["server.js<br/>connexion MongoDB + écoute"]
        appjs["app.js<br/>CORS, parseurs, routes, erreurs"]
        mw["auth.js<br/>optionalAuth, requireAuth, requireAdmin"]
        routes["routes/<br/>products, cart, checkout, orders,<br/>webhook, auth, admin"]
        models["models/<br/>Product, Cart, Order, User"]
        stripejs["stripe.js"]
        server --> appjs --> routes
        routes --> mw
        routes --> models
        routes --> stripejs
    end

    apimod -- "HTTP /api/*" --> appjs
```

### 5.3 Choix techniques

| Choix | Raison |
|---|---|
| Prix en centimes (entiers) | Pas d'erreur d'arrondi ; format attendu par Stripe |
| Total recalculé côté serveur | Le client n'envoie que l'identifiant du panier : il ne peut pas modifier le prix |
| Panier en base, identifiant dans `localStorage` | Panier conservé entre les visites ; index TTL MongoDB pour supprimer les paniers abandonnés après 7 jours |
| Commande = instantané | Nom et prix copiés dans la commande : elle reste exacte si le produit change |
| Webhook = source de vérité | La redirection Stripe ne prouve pas le paiement ; seul le webhook signé fait passer la commande à `paid` |
| `express.raw()` avant `express.json()` sur le webhook | La signature Stripe est calculée sur le corps brut |
| React Context plutôt que Redux | L'état global se limite au panier et à la session ; un contexte suffit |
| Express 5 | Les erreurs des handlers `async` remontent seules au middleware d'erreurs |
| `scrypt` du module `crypto` | Hachage robuste sans dépendance supplémentaire |
| Rôle relu en base à chaque requête | Retirer les droits d'un administrateur prend effet immédiatement |

---

## 6. Modèle de données

### 6.1 Diagramme entité-association

```mermaid
erDiagram
    USER ||--o{ ORDER : "passe"
    CART ||--o{ CART_ITEM : "contient"
    PRODUCT ||--o{ CART_ITEM : "est ajouté dans"
    ORDER ||--|{ ORDER_ITEM : "contient"
    PRODUCT ||--o{ ORDER_ITEM : "est commandé dans"
    CART |o--o{ ORDER : "est payé par"
    PRODUCT ||--o{ SPEC : "a"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string role "customer | admin"
        date createdAt
    }
    PRODUCT {
        ObjectId _id PK
        string name
        string brand
        string description
        int price "centimes"
        string category
        int stock
        string image
        string[] images
    }
    SPEC {
        string label
        string value
    }
    CART {
        ObjectId _id PK
        date expiresAt "index TTL"
    }
    CART_ITEM {
        ObjectId product FK
        int quantity
    }
    ORDER {
        ObjectId _id PK
        int total "centimes"
        string currency "eur"
        ObjectId cart FK
        ObjectId user FK "optionnel"
        string paymentIntentId
        string status "pending | paid | failed"
        date createdAt
    }
    ORDER_ITEM {
        ObjectId product FK
        string name "copie"
        int price "copie, centimes"
        int quantity
    }
```

`CART_ITEM`, `ORDER_ITEM` et `SPEC` sont des sous-documents MongoDB (tableaux intégrés au document parent), pas des collections séparées.

### 6.2 Collections et règles de validation

| Collection | Champ | Type | Règles |
|---|---|---|---|
| `products` | `name` | String | obligatoire |
| | `brand`, `description`, `image` | String | optionnels |
| | `price` | Number | obligatoire, entier ≥ 0 (centimes) |
| | `category` | String | obligatoire |
| | `stock` | Number | obligatoire, entier ≥ 0 |
| | `images` | [String] | galerie |
| | `specs` | [{label, value}] | caractéristiques techniques |
| `carts` | `items[].product` | ObjectId → Product | obligatoire |
| | `items[].quantity` | Number | entier ≥ 1, ≤ stock (vérifié par l'API) |
| | `expiresAt` | Date | index TTL, repoussé de 7 jours à chaque modification |
| `orders` | `items[]` | {product, name, price, quantity} | instantané au moment de la commande |
| | `total` | Number | somme recalculée côté serveur |
| | `paymentIntentId` | String | indexé (recherche par le webhook) |
| | `status` | String | `pending` (défaut), `paid`, `failed` |
| | `user` | ObjectId → User | indexé, absent pour une commande invité |
| `users` | `email` | String | obligatoire, unique, minuscules, format vérifié |
| | `passwordHash` | String | obligatoire, jamais renvoyé (`select: false` + `toJSON`) |
| | `role` | String | `customer` (défaut) ou `admin` |

---

## 7. Diagrammes de classes

### 7.1 Modèle du domaine

```mermaid
classDiagram
    direction LR

    class User {
        +ObjectId id
        +String name
        +String email
        -String passwordHash
        +Role role
        +Date createdAt
    }
    class Role {
        <<enumeration>>
        customer
        admin
    }
    class Product {
        +ObjectId id
        +String name
        +String brand
        +String description
        +int price
        +String category
        +int stock
        +String image
        +String[] images
    }
    class Spec {
        +String label
        +String value
    }
    class Cart {
        +ObjectId id
        +Date expiresAt
        +pre save() repousse expiresAt
    }
    class CartItem {
        +int quantity
    }
    class Order {
        +ObjectId id
        +int total
        +String currency
        +String paymentIntentId
        +OrderStatus status
        +Date createdAt
    }
    class OrderItem {
        +String name
        +int price
        +int quantity
    }
    class OrderStatus {
        <<enumeration>>
        pending
        paid
        failed
    }

    User --> Role
    Order --> OrderStatus
    Product "1" *-- "0..*" Spec : specs
    Cart "1" *-- "0..*" CartItem : items
    CartItem "0..*" --> "1" Product : product
    Order "1" *-- "1..*" OrderItem : items
    OrderItem "0..*" --> "1" Product : product
    Order "0..*" --> "0..1" User : user
    Order "0..*" --> "0..1" Cart : cart
```

### 7.2 Backend : modules et middlewares

```mermaid
classDiagram
    direction TB

    class App {
        <<module app.js>>
        +cors(CLIENT_URL)
        +express.raw() webhook
        +express.json()
        +errorHandler(err, req, res)
    }
    class Auth {
        <<module auth.js>>
        +hashPassword(password) Promise~string~
        +verifyPassword(password, stored) Promise~bool~
        +signToken(user) string
        +publicUser(user) object
        +optionalAuth(req, res, next)
        +requireAuth : Middleware[]
        +requireAdmin : Middleware[]
    }
    class StripeClient {
        <<module stripe.js>>
        +getStripe() Stripe
    }
    class HttpError {
        <<module httpError.js>>
        +httpError(status, message) Error
    }
    class ProductsRouter {
        +GET /
        +GET /:id
    }
    class CartRouter {
        +POST /
        +GET /:id
        +POST /:id/items
        +PATCH /:id/items/:productId
        +DELETE /:id/items/:productId
        -loadCart(id)
        -checkQuantity(productId, quantity)
    }
    class CheckoutRouter {
        +POST / [optionalAuth]
    }
    class WebhookRouter {
        +POST / [signature Stripe]
        -markPaid(paymentIntentId)
    }
    class OrdersRouter {
        +GET /mine [requireAuth]
        +GET /:id
    }
    class AuthRouter {
        +POST /register
        +POST /login
        +GET /me [requireAuth]
    }
    class AdminRouter {
        <<requireAdmin>>
        +GET /stats
        +POST /products
        +PUT /products/:id
        +DELETE /products/:id
        +GET /orders
        +GET /users
    }

    App --> ProductsRouter
    App --> CartRouter
    App --> CheckoutRouter
    App --> WebhookRouter
    App --> OrdersRouter
    App --> AuthRouter
    App --> AdminRouter
    CheckoutRouter ..> Auth
    OrdersRouter ..> Auth
    AuthRouter ..> Auth
    AdminRouter ..> Auth
    CheckoutRouter ..> StripeClient
    WebhookRouter ..> StripeClient
    CartRouter ..> HttpError
    AdminRouter ..> HttpError
```

### 7.3 Frontend : état global et accès à l'API

```mermaid
classDiagram
    direction LR

    class AuthContextValue {
        <<interface>>
        +User user
        +boolean ready
        +login(email, password) Promise~User~
        +register(name, email, password) Promise~User~
        +logout() void
    }
    class CartContextValue {
        <<interface>>
        +Cart cart
        +number count
        +number total
        +string error
        +add(productId, quantity) Promise
        +update(productId, quantity) Promise
        +remove(productId) Promise
        +clear() void
    }
    class AuthProvider {
        -token : localStorage
        +start(session)
        +forget()
    }
    class CartProvider {
        -cartId : localStorage
        -creating : Promise~string~
        -cartId() Promise~string~
        -run(action)
    }
    class ApiModule {
        <<module api.ts>>
        +http : AxiosInstance
        +setAuthToken(token)
        +getProducts() / getProduct(id)
        +createCart() / getCart(id)
        +addToCart() / updateCartItem() / removeCartItem()
        +createCheckout(cartId)
        +getOrder(id) / getMyOrders()
        +login() / register() / getMe()
        +getAdminStats() / getAdminOrders() / getAdminUsers()
        +createProduct() / updateProduct() / deleteProduct()
        +errorMessage(err) string
    }
    class RequireAuth {
        <<component>>
        +admin : boolean
    }

    AuthProvider ..|> AuthContextValue
    CartProvider ..|> CartContextValue
    AuthProvider --> ApiModule
    CartProvider --> ApiModule
    RequireAuth ..> AuthContextValue
```

---

## 8. Diagrammes de séquence

### 8.1 Ajouter un produit au panier

Le panier est créé au premier ajout. La création est partagée : deux clics rapides ne créent pas deux paniers.

```mermaid
sequenceDiagram
    autonumber
    actor V as Visiteur
    participant UI as React (CartContext)
    participant LS as localStorage
    participant API as API Express
    participant DB as MongoDB

    V->>UI: Clic « Ajouter au panier »
    UI->>LS: lire cartId
    alt aucun panier
        UI->>API: POST /api/cart
        API->>DB: Cart.create()
        DB-->>API: panier vide
        API-->>UI: 201 { _id }
        UI->>LS: enregistrer cartId
    end
    UI->>API: POST /api/cart/:id/items { productId, quantity: 1 }
    API->>DB: Product.findById(productId)
    alt quantité > stock
        API-->>UI: 400 « Only N left in stock »
        UI-->>V: message d'erreur
    else stock suffisant
        API->>DB: cart.save() (expiresAt + 7 j)
        API-->>UI: 200 panier avec produits
        UI-->>V: badge du panier mis à jour, photo animée vers le panier
    end
```

### 8.2 Passer commande et payer

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant UI as React (CheckoutPage)
    participant API as API Express
    participant DB as MongoDB
    participant S as Stripe

    C->>UI: ouvre /checkout
    UI->>API: POST /api/checkout { cartId } (+ jeton si connecté)
    API->>DB: Cart.findById(cartId).populate(products)
    API->>API: vérifie le stock, recalcule le total
    API->>DB: Order.create({ items, total, status: pending, user? })
    API->>S: paymentIntents.create({ amount, currency: eur, metadata.orderId })
    alt Stripe indisponible
        S-->>API: erreur
        API->>DB: order.status = failed
        API-->>UI: 502 « service de paiement indisponible »
    else
        S-->>API: { id, client_secret }
        API->>DB: order.paymentIntentId = id
        API-->>UI: 201 { orderId, clientSecret }
        UI-->>C: formulaire Stripe Elements
        C->>S: carte saisie dans l'iframe Stripe, confirmPayment()
        alt carte refusée
            S-->>UI: erreur
            UI-->>C: message sous le formulaire
        else paiement accepté
            S-->>C: redirection vers /orders/:orderId
        end
    end
```

### 8.3 Confirmation par webhook et page de commande

Le webhook et la redirection du client sont indépendants : la page de commande interroge l'API jusqu'à ce que le webhook ait mis à jour le statut.

```mermaid
sequenceDiagram
    autonumber
    participant S as Stripe
    participant W as API /api/webhooks/stripe
    participant DB as MongoDB
    participant UI as React (OrderPage)
    participant API as API /api/orders

    S->>W: POST payment_intent.succeeded + Stripe-Signature
    W->>W: constructEvent(corps brut, signature, secret)
    alt signature invalide
        W-->>S: 400
    else signature valide
        W->>DB: findOneAndUpdate({ paymentIntentId, status ≠ paid }, { status: paid })
        alt déjà payée (webhook rejoué)
            DB-->>W: null, rien à faire
        else
            DB-->>W: commande
            W->>DB: bulkWrite stock -= quantité
            W->>DB: Cart.deleteOne(order.cart)
        end
        W-->>S: 200 { received: true }
    end

    loop toutes les 2 s, 10 fois au plus, tant que pending
        UI->>API: GET /api/orders/:id
        API->>DB: Order.findById
        API-->>UI: { status }
    end
    UI->>UI: status = paid : coche de confirmation, panier local vidé
```

### 8.4 Inscription, connexion et requête protégée

```mermaid
sequenceDiagram
    autonumber
    actor U as Utilisateur
    participant UI as React (AuthContext)
    participant API as API Express
    participant DB as MongoDB

    U->>UI: formulaire de connexion
    UI->>API: POST /api/auth/login { email, password }
    API->>DB: User.findOne({ email }).select(+passwordHash)
    API->>API: scrypt(password, sel) puis timingSafeEqual
    alt identifiants invalides
        API-->>UI: 401 « E-mail ou mot de passe incorrect »
    else
        API->>API: jwt.sign({ sub: user.id }, JWT_SECRET, 7 jours)
        API-->>UI: 200 { token, user }
        UI->>UI: localStorage.token, en-tête Authorization par défaut
        UI-->>U: redirection /account ou /admin
    end

    Note over UI,API: Requêtes suivantes
    UI->>API: GET /api/orders/mine (Authorization: Bearer jeton)
    API->>API: jwt.verify (signature, expiration)
    API->>DB: User.findById(sub) (rôle relu en base)
    API->>DB: Order.find({ user })
    API-->>UI: 200 commandes du client
```

### 8.5 Administration : modifier un produit

```mermaid
sequenceDiagram
    autonumber
    actor A as Administrateur
    participant UI as React (AdminProducts)
    participant MW as requireAdmin
    participant R as routes/admin.js
    participant DB as MongoDB

    A->>UI: « Modifier », change le prix et le stock
    UI->>UI: prix en euros converti en centimes
    UI->>MW: PUT /api/admin/products/:id (Bearer jeton)
    MW->>DB: User.findById(sub)
    alt pas de jeton
        MW-->>UI: 401
    else rôle ≠ admin
        MW-->>UI: 403 « Accès réservé aux administrateurs »
    else administrateur
        MW->>R: next()
        R->>R: ne garde que les champs modifiables
        R->>DB: findByIdAndUpdate(id, champs, runValidators)
        alt validation échouée
            R-->>UI: 400
        else
            R-->>UI: 200 produit mis à jour
            UI-->>A: « Produit enregistré »
        end
    end
```

---

## 9. Diagrammes d'états

### 9.1 Cycle de vie d'une commande

```mermaid
stateDiagram-v2
    [*] --> pending : POST /api/checkout<br/>(commande créée)
    pending --> failed : création du PaymentIntent impossible
    pending --> failed : webhook payment_intent.payment_failed
    pending --> paid : webhook payment_intent.succeeded
    failed --> paid : nouvel essai réussi<br/>sur le même PaymentIntent
    paid --> paid : webhook rejoué (ignoré)
    paid --> [*]
```

À l'entrée dans `paid` : stock décrémenté et panier supprimé, une seule fois.

### 9.2 Cycle de vie d'un panier

```mermaid
stateDiagram-v2
    [*] --> Vide : premier « Ajouter au panier »
    Vide --> Rempli : ajout d'un article
    Rempli --> Rempli : ajout, quantité, suppression<br/>(expiration repoussée de 7 jours)
    Rempli --> Vide : dernier article supprimé
    Rempli --> Supprimé : paiement confirmé (webhook)
    Vide --> Expiré : 7 jours sans modification (index TTL)
    Rempli --> Expiré : 7 jours sans modification (index TTL)
    Supprimé --> [*]
    Expiré --> [*]
```

---

## 10. Diagramme d'activité : parcours d'achat

```mermaid
flowchart TD
    start([Début]) --> cat[Parcourir le catalogue]
    cat --> filtre{Filtrer ?}
    filtre -- oui --> choix[Choisir une catégorie] --> cat
    filtre -- non --> fiche[Ouvrir une fiche produit<br/>ou rester sur la grille]
    fiche --> stock{En stock ?}
    stock -- non --> cat
    stock -- oui --> add[Ajouter au panier]
    add --> encore{Continuer les achats ?}
    encore -- oui --> cat
    encore -- non --> panier[Ouvrir le panier<br/>ajuster les quantités]
    panier --> checkout[Passer au paiement]
    checkout --> dispo{Stock toujours suffisant ?}
    dispo -- non --> panier
    dispo -- oui --> carte[Saisir la carte dans Stripe]
    carte --> ok{Paiement accepté ?}
    ok -- non --> carte
    ok -- oui --> attente[Page de commande :<br/>paiement en cours de confirmation]
    attente --> webhook{Webhook reçu ?}
    webhook -- pas encore --> attente
    webhook -- oui --> confirme[Commande confirmée,<br/>panier vidé]
    confirme --> fin([Fin])
```

---

## 11. Référence de l'API

Base : `/api`. Corps et réponses en JSON. Erreurs au format `{ "error": "message" }`.

### 11.1 Catalogue

| Méthode | Route | Accès | Corps / paramètres | Réponse |
|---|---|---|---|---|
| GET | `/health` | public | — | `{ status: "ok" }` |
| GET | `/products` | public | `?category=` (optionnel) | 200 liste triée par nom |
| GET | `/products/:id` | public | — | 200 produit · 400 id mal formé · 404 |

### 11.2 Panier

| Méthode | Route | Accès | Corps | Réponse |
|---|---|---|---|---|
| POST | `/cart` | public | — | 201 panier vide |
| GET | `/cart/:id` | public | — | 200 panier (produits inclus) · 404 |
| POST | `/cart/:id/items` | public | `{ productId, quantity = 1 }` | 200 panier · 400 quantité invalide ou stock dépassé · 404 |
| PATCH | `/cart/:id/items/:productId` | public | `{ quantity }` | 200 · 400 · 404 article absent |
| DELETE | `/cart/:id/items/:productId` | public | — | 200 panier |

### 11.3 Commande et paiement

| Méthode | Route | Accès | Corps | Réponse |
|---|---|---|---|---|
| POST | `/checkout` | public (jeton optionnel) | `{ cartId }` | 201 `{ orderId, clientSecret }` · 400 panier vide · 409 stock insuffisant · 502 Stripe indisponible |
| GET | `/orders/:id` | public (id non devinable) | — | 200 commande · 404 |
| GET | `/orders/mine` | client connecté | — | 200 commandes du client · 401 |
| POST | `/webhooks/stripe` | Stripe (signature) | événement Stripe, corps brut | 200 `{ received: true }` · 400 signature invalide |

### 11.4 Comptes

| Méthode | Route | Accès | Corps | Réponse |
|---|---|---|---|---|
| POST | `/auth/register` | public | `{ name, email, password }` (8 caractères min.) | 201 `{ token, user }` · 400 · 409 e-mail déjà utilisé |
| POST | `/auth/login` | public | `{ email, password }` | 200 `{ token, user }` · 401 |
| GET | `/auth/me` | connecté | — | 200 `{ id, name, email, role }` · 401 |

### 11.5 Administration (rôle `admin`)

| Méthode | Route | Corps / paramètres | Réponse |
|---|---|---|---|
| GET | `/admin/stats` | — | `{ revenue, paidOrders, pendingOrders, customers, revenueByDay[14], bestSellers[5], lowStock[] }` |
| POST | `/admin/products` | champs du produit | 201 produit · 400 |
| PUT | `/admin/products/:id` | champs à modifier | 200 · 400 · 404 |
| DELETE | `/admin/products/:id` | — | 204 · 404 |
| GET | `/admin/orders` | `?status=pending\|paid\|failed` | 200 (200 plus récentes, client inclus) |
| GET | `/admin/users` | — | 200 comptes avec nombre de commandes payées et montant dépensé |

Codes d'accès : 401 sans jeton ou jeton invalide, 403 si le compte n'est pas administrateur.

---

## 12. Sécurité

| Risque | Mesure |
|---|---|
| Vol de mots de passe | Hachage `scrypt` avec sel aléatoire de 16 octets ; hash jamais renvoyé par l'API |
| Attaque temporelle sur le mot de passe | Comparaison `crypto.timingSafeEqual` |
| Énumération des comptes | Même message pour un e-mail inconnu et un mauvais mot de passe |
| Élévation de privilèges | L'inscription publique crée toujours un `customer`, même si la requête envoie `role: "admin"` ; le compte admin est créé par `npm run create-admin` |
| Jeton volé ou périmé | JWT signé (`JWT_SECRET`), expiration 7 jours ; rôle relu en base à chaque requête |
| Manipulation du prix | Total recalculé côté serveur à partir des prix en base |
| Faux webhook | Vérification de la signature Stripe sur le corps brut |
| Double traitement d'un webhook | Mise à jour conditionnelle (`status ≠ paid`) : stock décrémenté une seule fois |
| Données de carte | Jamais vues par TechShop : saisies dans l'iframe Stripe Elements |
| Injection de champs | L'API d'administration ne garde que les champs modifiables (`_id`, dates ignorés) ; validateurs Mongoose (`runValidators`) |
| Appels depuis un autre site | CORS limité à `CLIENT_URL` |
| Fuite d'erreurs internes | Erreurs inattendues remplacées par « Internal server error » et journalisées côté serveur |
| Secrets | Variables d'environnement, `.env` exclus de Git |

Les protections côté front (`RequireAuth` sur `/account` et `/admin`) sont un confort d'affichage : l'API vérifie les droits à chaque appel.

---

## 13. Interface utilisateur et animations

**Pages**

| Route | Page | Contenu |
|---|---|---|
| `/` | Accueil | Hero éclairé, défilé des marques, catalogue filtrable |
| `/products/:id` | Fiche produit | Galerie, prix, stock, description, caractéristiques |
| `/cart` | Panier | Articles, quantités, récapitulatif |
| `/checkout` | Paiement | Formulaire Stripe Elements, récapitulatif |
| `/orders/:id` | Commande | Statut en direct (en attente, payée, échouée) |
| `/login`, `/register` | Connexion, inscription | Formulaires |
| `/account` | Mon compte | Profil et historique des commandes |
| `/admin` | Vue d'ensemble | Indicateurs, CA sur 14 jours, meilleures ventes, stock faible |
| `/admin/products` | Produits | Recherche, ajout, modification, suppression |
| `/admin/orders` | Commandes | Filtre par statut, détail des articles |
| `/admin/users` | Clients | Comptes, commandes payées, montant dépensé |

**Système visuel** : une seule famille de caractères (Archivo, avec son axe de largeur pour les titres), bleu nuit `#0E1633`, gris laboratoire `#E8EBF0`, accent cobalt `#3246FF` réservé aux actions.

**Animations** (GSAP et composants [React Bits](https://reactbits.dev)) : séquence d'ouverture (titre lettre par lettre, produit éclairé par des rayons lumineux), filtres réarrangés avec GSAP Flip, photo qui « vole » vers le panier, ligne du panier qui se replie à la suppression, coche dessinée à la confirmation, compteurs du tableau de bord. Toutes sont désactivées si le système demande de réduire les animations.

**Données produits** : noms, marques et photos détourées issus du jeu de données public DummyJSON ; descriptions en français, caractéristiques et prix en euros rédigés à la main ; figés dans `backend/src/data/products.json`.

---

## 14. Tests

Exécution : `npm test` à la racine (backend puis frontend). Aucun service externe n'est nécessaire.

- **Backend** : Jest + Supertest. MongoDB tourne en mémoire (`mongodb-memory-server`, démarré une fois par `globalSetup`). Stripe : vrai SDK avec l'appel réseau simulé ; les webhooks sont signés comme le fait Stripe, la vérification de signature est donc réellement testée.
- **Frontend** : Jest + Testing Library (jsdom). L'API est simulée module par module.

| Suite | Tests | Ce qui est vérifié |
|---|---|---|
| `backend/tests/products.test.js` | 7 | Liste triée, filtre par catégorie, 404, id mal formé, validation du prix, validité des données du seed |
| `backend/tests/cart.test.js` | 10 | Création, ajout, incrément, stock dépassé, quantité invalide, modification, suppression, 404 |
| `backend/tests/stripe.test.js` | 10 | Total calculé côté serveur, commande liée au client, panier vide, stock épuisé, Stripe indisponible (502), signature invalide, paiement réussi (stock, panier), idempotence, échec de paiement |
| `backend/tests/auth.test.js` | 10 | Inscription sans fuite du hash, rôle ignoré, doublon d'e-mail, validations, connexion, message d'erreur identique, jetons absent/falsifié/expiré, « mes commandes » |
| `backend/tests/admin.test.js` | 9 | 401/403, changement de rôle immédiat, CRUD produits, validation, champs ignorés, produit supprimé retiré des paniers, commandes, clients, statistiques |
| `frontend/test/api.test.ts` | 8 | URL de base, routes appelées, extraction des messages d'erreur |
| `frontend/test/ProductsPage.test.tsx` | 6 | Chargement, rupture de stock, création du panier, un seul panier sur clics rapides, erreur réseau, catalogue vide |
| `frontend/test/ProductPage.test.tsx` | 5 | Fiche, galerie, ajout au panier, rupture, produit inconnu |
| `frontend/test/CartPage.test.tsx` | 6 | Panier vide, total, quantité, bornes stock/1, suppression, panier expiré |
| `frontend/test/CheckoutPage.test.tsx` | 3 | Commande créée une seule fois, erreur API, panier vide |
| `frontend/test/OrderPage.test.tsx` | 4 | Commande payée, échec, attente du webhook (interrogation), commande inconnue |
| `frontend/test/AuthPage.test.tsx` | 4 | Connexion client, redirection admin, erreur, inscription |
| `frontend/test/Admin.test.tsx` | 9 | Garde d'accès (invité, client, admin, session expirée), création et suppression de produit, filtre des commandes, historique client |
| **Total** | **91** | 46 backend + 45 frontend |

---

## 15. Intégration et déploiement continus

### 15.1 Pipeline GitHub Actions (`.github/workflows/ci.yml`)

```mermaid
flowchart LR
    push(["push sur main<br/>ou pull request"]) --> test

    subgraph test["Job test"]
        direction TB
        t1[npm ci] --> t2[Tests backend] --> t3[Tests frontend] --> t4[Vérification TypeScript<br/>et build Vite]
    end

    subgraph docker["Job docker"]
        direction TB
        d1[Image API] --> d2[Image front]
    end

    subgraph deploy["Job deploy"]
        direction TB
        p1[Deploy hook Render] --> p2[Deploy hook Vercel]
    end

    test -- "réussi" --> docker
    docker -- "réussi, push sur main" --> deploy
```

Sans les secrets `RENDER_DEPLOY_HOOK_URL` et `VERCEL_DEPLOY_HOOK_URL`, l'étape de déploiement est ignorée sans faire échouer le pipeline.

### 15.2 Conteneurs

| Image | Fichier | Contenu |
|---|---|---|
| API | `backend/Dockerfile` | Node 24 Alpine, dépendances de production seulement (`npm ci --omit=dev`), utilisateur non root |
| Front | `frontend/Dockerfile` | Build Vite (variables `VITE_*` passées en arguments de build), servi par nginx avec repli SPA vers `index.html` |
| Stack locale | `docker-compose.yml` | MongoDB 8 + API (port 5000) + front (port 8080) |

### 15.3 Déploiement cible

| Partie | Plateforme | Configuration |
|---|---|---|
| API | Render (`render.yaml`) | Dossier `backend`, contrôle de santé `/api/health`, `JWT_SECRET` généré, autres secrets saisis dans le tableau de bord |
| Front | Vercel (`frontend/vercel.json`) ou Netlify (`public/_redirects`) | Dossier `frontend`, réécriture SPA |
| Base | MongoDB Atlas | Chaîne de connexion dans `MONGODB_URI` |
| Paiement | Stripe (mode test) | Endpoint webhook `https://<api>/api/webhooks/stripe`, événements `payment_intent.succeeded` et `payment_intent.payment_failed` |

Les étapes détaillées sont dans le [README](../README.md#déploiement).

---

## 16. Configuration

**`backend/.env`**

| Variable | Rôle |
|---|---|
| `PORT` | Port de l'API (5000 par défaut) |
| `MONGODB_URI` | Chaîne de connexion MongoDB |
| `STRIPE_SECRET_KEY` | Clé secrète Stripe (`sk_test_…`) |
| `STRIPE_WEBHOOK_SECRET` | Secret de signature du webhook (`whsec_…`) |
| `CLIENT_URL` | Origine(s) autorisée(s) par CORS, séparées par des virgules |
| `JWT_SECRET` | Clé de signature des jetons de connexion |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Utilisés une fois par `npm run create-admin` |

**`frontend/.env`**

| Variable | Rôle |
|---|---|
| `VITE_API_URL` | URL de l'API (`http://localhost:5000/api` en local) |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Clé publique Stripe (`pk_test_…`) |

**Scripts npm (racine)**

| Commande | Effet |
|---|---|
| `npm install` | Installe les deux espaces |
| `npm run dev` | Lance l'API et le front en parallèle |
| `npm run seed` | Charge les 21 produits |
| `npm run create-admin -w backend` | Crée ou promeut le compte administrateur |
| `npm test` | Tests backend puis frontend |
| `npm run build` | Vérification TypeScript et build de production du front |
| `npm start` | Démarre l'API |

---

## 17. Structure du dépôt

```
.
├── backend/
│   ├── src/
│   │   ├── app.js              configuration Express, routes, gestion d'erreurs
│   │   ├── server.js           connexion MongoDB et démarrage
│   │   ├── auth.js             hachage, JWT, middlewares d'accès
│   │   ├── stripe.js           client Stripe
│   │   ├── httpError.js        erreurs HTTP typées
│   │   ├── models/             Product, Cart, Order, User
│   │   ├── routes/             products, cart, checkout, orders, webhook, auth, admin
│   │   ├── data/products.json  catalogue de 21 produits
│   │   ├── seed.js             import du catalogue
│   │   └── createAdmin.js      création du compte administrateur
│   ├── tests/                  Jest + Supertest + MongoDB en mémoire
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── main.tsx, App.tsx   point d'entrée, routes
│   │   ├── api.ts              appels HTTP (Axios)
│   │   ├── context/            AuthContext, CartContext
│   │   ├── pages/              pages publiques, compte, admin/
│   │   ├── components/         Header, Hero, ProductCard, RequireAuth, reactbits/
│   │   ├── lib/motion.ts       GSAP et animation « vol vers le panier »
│   │   ├── format.ts, types.ts, viteEnv.ts
│   │   └── index.css           système visuel
│   ├── test/                   Jest + Testing Library
│   ├── Dockerfile, nginx.conf, vercel.json
├── video/                      vidéo de présentation (HyperFrames) et son rendu MP4
├── docs/DOCUMENTATION.md       ce document
├── .github/workflows/ci.yml    pipeline CI/CD
├── docker-compose.yml, render.yaml
├── README.md                   installation et déploiement
└── RAPPORT.md                  retour d'expérience
```

---

## 18. Limites connues et évolutions

| Limite | Évolution possible |
|---|---|
| Le stock est vérifié au paiement mais pas réservé : deux achats simultanés de la dernière unité peuvent le rendre négatif | Réserver le stock à la création de la commande, libérer à l'échec ou à l'expiration |
| Aucune limite de tentatives de connexion | Limitation de débit (`express-rate-limit`) sur `/auth/login` |
| La liste admin des commandes s'arrête aux 200 plus récentes | Pagination côté API et interface |
| Panier non rattaché au compte (seulement la commande) | Fusionner le panier invité dans le panier du compte à la connexion |
| Photos servies par le CDN de DummyJSON | Héberger les images (stockage objet + CDN) |
| Pas de tests de bout en bout | Playwright sur le parcours complet avec Stripe en mode test |

---

## 19. Glossaire

| Terme | Définition |
|---|---|
| **PaymentIntent** | Objet Stripe représentant une intention de paiement pour un montant donné ; son `client_secret` permet au navigateur de finaliser le paiement |
| **Webhook** | Requête HTTP envoyée par Stripe à l'API pour notifier un événement (paiement réussi, échoué) |
| **Stripe Elements** | Formulaire de carte fourni par Stripe, affiché dans une iframe sécurisée |
| **JWT** | JSON Web Token : jeton signé prouvant l'identité de l'utilisateur, envoyé dans l'en-tête `Authorization` |
| **TTL** | « Time to live » : index MongoDB qui supprime automatiquement un document à une date donnée |
| **Idempotent** | Une opération rejouée plusieurs fois produit le même résultat qu'une seule fois |
| **SPA** | Single Page Application : application web dont la navigation se fait côté navigateur |
| **CI/CD** | Intégration et déploiement continus : tests et livraison automatiques à chaque modification |
