# Front KasTrace — instructions pour Claude

Si ce n'est pas déjà fait dans la conversation, lire `../CLAUDE.md` (workflow Git, règles produit), `../docs/cadrage.md` (cadrage produit) et les sections 0 et 5 de `../docs/plan.md`.

**Ce dossier `frontend/` EST le front du projet** (React 19 + Vite 8 + TypeScript 5.9 + CSS Modules). Le back NestJS est à la racine du repo et tourne sur `http://localhost:3000`.

## Architecture

- `src/types/models.ts` : types du contrat d'API, **miroir exact** de la section 3 de `docs/plan.md`. Ne pas y ajouter de champ que le back ne renvoie pas.
- `src/api/client.ts` : interface `ApiClient`, seule porte d'entrée des pages. `httpClient.ts` (réel) et `mockClient.ts` (factice) l'implémentent ; `index.ts` choisit (`VITE_MOCK=1` → mock).
- Les pages appellent uniquement `api.*` via `useAsync` ; jamais `fetch` directement.
- `vite.config.ts` relaie les routes du back (`/stats`, `/traces`, `/ai-call`, `/verify`, `/models`, `/invoice`, `/audit`, `/kaspa`, `/budget`, `/documents`, `/demo`) vers `:3000`. Une nouvelle route back = l'ajouter à `API_ROUTES`.
- Attention : la route front `/modeles` (page prix) ne doit pas entrer en collision avec une route back. Ne pas créer de route front qui commence par un préfixe de `API_ROUTES`.
- `src/components/ui/` : composants génériques. `src/components/kaspa/` : `TxLink` (toute preuve s'affiche avec), `NetworkBadge`.
- `src/utils/format.ts` : formats € (`formatCost` = 4 décimales sous 1 €), KAS, dates, hash raccourci.

## Règles

- Vocabulaire (docs/cadrage.md) : `dossier` = projet / mission, `collaborateur` = agent ou personne, `équipe` = service ; une trace = un **reçu** Kaspa. Les coûts calculés par le back (`coutEstimeAuto`) s'affichent avec le badge « estimé » (`CostCell`) : jamais « coût exact ». Ne pas présenter la roadmap du cadrage (passerelle `base_url`, tokens réels, sources, Merkle) comme existante ; les documents, l'intégrité et l'écran client font partie de F7 (contrat v2, section 3 du plan).
- Chaque donnée affichée vient de l'API. Pas de valeur inventée en dur (benchmarks, latences, pourcentages d'économie, tendances…).
- Toute trace affiche sa preuve avec `<TxLink>` ; le statut `SIMULE` reste visible.
- Afficher les erreurs du back telles quelles (`ApiError.message`) : budget dépassé (403), validation (400), Kaspa refusé (503).
- Accessibilité : garder les `label` des champs, `aria-*` existants, cibles de 44 px.
- Pas de nouvelle dépendance sans le justifier dans la PR (versions figées, pas de `^`).

## Commandes

```bash
nvm use && npm install
npm run dev              # http://localhost:5173 (back attendu sur :3000)
VITE_MOCK=1 npm run dev  # sans back
npm run build            # tsc + vite build : doit passer avant toute PR
```

Workflow : branche `feat/front-…` depuis `main` à jour, PR vers `main`, jamais de push direct sur `main`.
