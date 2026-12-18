# DIVERSA Admin

Interface française d’administration pour le catalogue, les variantes, les médias, le stock, les commandes simulées et le journal. Les scripts de démarrage écoutent sur `127.0.0.1:3001` pour l’utilisation locale.

## Démarrage

Prérequis indiqués dans [package.json](package.json), dont Node.js 22.13 ou version ultérieure et la version épinglée de pnpm.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Démarrer l’API et provisionner un compte propriétaire selon les instructions du dépôt API. Ouvrir [admin.localhost:3001](http://admin.localhost:3001) et se connecter avec ce compte. Le tableau de bord est à `/` et l’écran de connexion à `/connexion`. Conserver ce nom d’hôte pour isoler les cookies de `shop.localhost` et correspondre à l’origine admin configurée dans Express.

## API

Copier `.env.example` vers `.env.local` pour modifier `API_INTERNAL_URL`, l’origine Express qui vaut par défaut `http://127.0.0.1:4000`. Cette variable est lue côté serveur. Après modification, redémarrer le serveur de développement ou reconstruire le build local.

Les réécritures Next.js transmettent `/api/v1/admin/*` et `/api/auth/*` à Express sur les mêmes chemins. Les pages protégées vérifient la session et le rôle propriétaire auprès d’Express avant le rendu. Les requêtes navigateur utilisent des cookies de même origine et transmettent l’en-tête `Origin` émis par le navigateur pour les mutations. Express décide de l’autorisation de chaque endpoint.

Le contrat API est épinglé dans [contracts/openapi.json](contracts/openapi.json). Après une mise à jour coordonnée de l’API, remplacer cette copie et lancer `pnpm contract:generate` pour régénérer les types.

Dans Produits, créer un brouillon avec une catégorie et une variante. Ajouter les images et leurs textes alternatifs, puis publier. La première image enregistrée sert de couverture. Les ajustements de stock se font par SKU avec un motif. Les états et montants des commandes concernent la simulation. Les filtres de dates du tableau de bord, des commandes et du journal utilisent UTC.

Les formulaires d’ajout et de modification, les imports et les confirmations s’ouvrent dans des fenêtres modales. Utiliser le bouton de fermeture ou Échap pour revenir à la page.

## Vérifications locales

```sh
pnpm lint
pnpm typecheck
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

La suite Playwright existante correspond à la phase d’amorçage. Ses scénarios de navigation et de proxy doivent recevoir une session propriétaire avant d’accéder aux écrans protégés. Les tests démarrent une instance Next distincte sur le port 3101. La suite peut utiliser un Chromium installé via `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.

`pnpm start` sert le build sur la boucle locale.
