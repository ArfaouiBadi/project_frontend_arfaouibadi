# Rapport de retour d'expérience

> Brouillon à compléter et personnaliser avec votre propre vécu du projet avant le rendu.

## Déroulement

| Jours | Travail réalisé |
|---|---|
| 1–2 | Monorepo, outillage, modélisation des données (produits, paniers, commandes) |
| 3–5 | API produits et panier, intégration Stripe (PaymentIntent, webhook), tests backend |
| 6–7 | Frontend React/TypeScript, Stripe Elements, tests frontend |
| 8 | Docker, pipeline GitHub Actions, déploiement Render / Vercel |
| 9–10 | Bonus (stock, suivi de commande), documentation, préparation de la soutenance |

## Difficultés rencontrées et solutions

- **Vérification de signature du webhook** : `express.json()` consomme le corps de la requête et la signature Stripe ne correspond plus. Solution : monter la route webhook avec `express.raw()` avant le parseur JSON.
- **Confirmation de paiement asynchrone** : l'utilisateur est redirigé avant que le webhook ne soit reçu. Solution : la page de commande interroge l'API toutes les 2 s jusqu'au changement de statut.
- **Double création de commande en développement** : le mode StrictMode de React exécute les effets deux fois. Solution : un `useRef` garantit un seul appel à `/api/checkout`.
- **Deux paniers créés par des clics rapides** : deux ajouts avant la création du panier créaient deux paniers et un article était perdu (détecté lors des tests manuels). Solution : partager la promesse de création du panier ; un test de non-régression couvre ce cas.
- **MongoDB en mémoire sous Jest** : le pilote MongoDB charge le module `os` via un `import()` dynamique, non supporté par le bac à sable de Jest, ce qui faisait échouer la connexion. Solution : démarrer le serveur dans `globalSetup` et fournir `runtimeAdapters.os` à la connexion.

## Ce que j'ai appris

- …

## Améliorations possibles

- Réservation du stock pendant le paiement.
- Authentification JWT et historique des commandes par utilisateur.
- Tests end-to-end (Playwright) du parcours complet avec Stripe en mode test.
