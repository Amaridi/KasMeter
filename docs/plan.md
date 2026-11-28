# KasTrace — Plan d'implémentation (back + front)

> Hackathon EPITA × esiea × Kaspa — 28/11/2026 — soumission Devpost **avant 16h00**

KasTrace transforme chaque appel IA d'un cabinet en **transaction Kaspa** dont le payload contient l'empreinte SHA-256 du prompt. Le back (NestJS) porte toute la logique ; le front (dashboard) affiche et déclenche, il ne parle jamais à Kaspa directement.

Sommaire : [Workflow](#1-workflow-git) · [Stack](#2-stack-et-versions) · [Contrat d'API](#3-contrat-dapi) · [PR backend](#4-plan-backend) · [PR frontend](#5-plan-frontend) · [Planning](#6-planning) · [Checklist](#7-checklist-de-livraison) · [Questions ouvertes](#8-questions-ouvertes)

---

## 1. Workflow Git

- **`main` = toujours démontrable.** On ne pousse jamais directement dessus : tout passe par une PR.
- **Une branche par PR**, nommée `feat/back-…`, `feat/front-…`, `chore/…`, `docs/…`, créée depuis `main` à jour.
- **PR petites** (une fonctionnalité, < 300 lignes hors `vendor/`), mergées en **squash**.
- **Relecture croisée** : le dev front relit les PR back et inversement. 5 min max, on vérifie que ça démarre et que le contrat est respecté.
- **CI** (ajoutée par B1) : `npm ci` + `npm run build` doivent passer avant merge.
- **Le contrat d'API (section 3) fait foi.** Toute modification passe par une PR qui met aussi à jour ce fichier, et on prévient l'autre.
- **Jamais de `.env` commité** (il est dans `.gitignore`). Seul `.env.example` est versionné.
- Commits au format `feat: …`, `fix: …`, `docs: …`, `chore: …`.

```bash
git switch main && git pull
git switch -c feat/front-accueil
# … code …
git add -A && git commit -m "feat: page accueil (chiffres clés, équipes, formulaire)"
git push -u origin feat/front-accueil
gh pr create --fill --base main
```

Ordre de merge et dépendances :

```
B1 (squelette + mocks) ──┬──▶ B2 (Kaspa) ──▶ B3 (trace, budget, stats) ──▶ B4 (prix, verify) ──▶ B5 (bonus)
                         │
                         └──▶ F1 (shell) ──▶ F2 (Accueil) ─┬─▶ F5 (branchement live + bonus)
                                          ├─▶ F3 (Prix)  ──┤
                                          └─▶ F4 (Suivi) ──┘
                                                              D1 (README, démo) en dernier
```

B1 débloque tout le monde : il expose le contrat avec des **réponses factices**, donc le front n'attend jamais le back.

---

## 2. Stack et versions

Versions figées (branches stables, sans `^` dans `package.json`) :

| Élément | Version |
|---|---|
| Node.js | 24.22.3 LTS (`.nvmrc`, `nvm use`) |
| TypeScript | 5.9.3 |
| NestJS (`common`, `core`, `platform-express`) | 11.2.12 |
| @nestjs/swagger | 11.4.8 |
| class-validator / class-transformer | 0.14.4 / 0.5.1 |
| dotenv | 16.6.1 |
| SDK Kaspa WASM | 2.1.0 — build officielle rusty-kaspa (release GitHub), copiée dans `vendor/kaspa` car le paquet npm est bloqué en 0.13 |
| websocket | 1.0.35 (WebSocket global requis par le SDK sous Node) |
| Front | HTML + JS vanilla, aucune dépendance |

**Réseau** : testnet-10 par défaut. Le Resolver public n'expose aucun nœud testnet-12 (testé le 28/11) ; pour TN12, demander l'URL d'un nœud aux mentors et la mettre dans `KASPA_RPC_URL`.

**Accès nécessaires** : des KAS de test sur l'adresse du wallet (faucet ou mentors, booth 1er étage, ~10 KAS suffisent). Rien d'autre : nœuds TN10 et API OpenRouter des prix sont publics.

---

## 3. Contrat d'API

Montants en **€**, frais réseau en **KAS**. Swagger : `http://localhost:3000/api`.

| Endpoint | Utilisé par | PR back |
|---|---|---|
| `GET /kaspa/status` | Header | B2 |
| `POST /ai-call` | Accueil (formulaire) | B3 |
| `GET /traces` | Accueil (derniers appels) | B3 |
| `GET /audit/:dossier` | Suivi (bonus) | B3 |
| `GET /stats` | Accueil, Suivi | B3 |
| `GET /invoice/:client` | Suivi | B3 |
| `PUT /budget/:equipe` | Accueil (bonus) | B3 |
| `GET /models` | Modèles & prix | B4 |
| `POST /verify` | Suivi | B4 |

**`GET /kaspa/status`**
```json
{ "mode": "LIVE", "network": "testnet-10", "address": "kaspatest:qp…", "node": "wss://…",
  "balanceKas": "42.5", "pendingKas": "0", "lastError": null }
```
`mode` vaut `SIMULATION` quand il n'y a pas de clé ou pas de connexion.

**`POST /ai-call`** — body :
```json
{ "collaborateur": "alice", "equipe": "juridique", "client": "Boulangerie Martin",
  "dossier": "DOS-2026-042", "modele": "anthropic/claude-sonnet-5.5",
  "prompt": "Résume le bail commercial…", "coutEstime": 1 }
```
`coutEstime` est optionnel : absent, le back l'estime via les prix du modèle (~4 caractères par token, 500 tokens de sortie). Réponse :
```json
{ "txHash": "8b47c2…", "explorerUrl": "https://explorer-tn10.kaspa.org/txs/8b47c2…",
  "empreinte": "2cb4b1…", "cout": 1, "statut": "ENREGISTRE", "timestamp": "2026-11-28T14:02:11.000Z" }
```
Erreurs (afficher le champ `message`, qui peut être un tableau) : `400` champ manquant / modèle inconnu sans `coutEstime`, `403` budget dépassé, `503` transaction Kaspa refusée (ex. fonds insuffisants).

**`GET /traces`** et **`GET /audit/:dossier`** (plus récents en premier)
```json
[ { "txHash": "8b47c2…", "explorerUrl": "https://…", "empreinte": "2cb4b1…", "empreinteMeta": "9f01…",
    "collaborateur": "alice", "equipe": "juridique", "client": "Boulangerie Martin", "dossier": "DOS-2026-042",
    "modele": "anthropic/claude-sonnet-5.5", "cout": 0.0043, "coutEstimeAuto": true, "feesKas": 0.0002,
    "statut": "ENREGISTRE", "timestamp": "…" } ]
```
`statut: "SIMULE"` = faux txHash (mode simulation) : toujours affiché avec un badge « simulé ».

**`GET /stats`**
```json
{ "kaspa": { "mode": "LIVE", "network": "testnet-10", "balanceKas": "42.5" },
  "totalAppels": 12, "totalCout": 3.42, "txOnChain": 12, "fraisReseauKas": 0.0024,
  "equipes": [ { "equipe": "juridique", "budget": 50, "consomme": 2.1, "reste": 47.9, "appels": 7 } ],
  "parClient": [ { "nom": "Boulangerie Martin", "appels": 5, "cout": 1.2 } ],
  "parModele": [ { "nom": "anthropic/claude-sonnet-5.5", "appels": 9, "cout": 2.8 } ],
  "parCollaborateur": [ { "nom": "alice", "appels": 4, "cout": 0.9 } ] }
```
Les listes `par…` sont triées par coût décroissant.

**`GET /invoice/:client`**
```json
{ "client": "Boulangerie Martin", "emiseLe": "…", "nbAppels": 2, "totalEur": 0.0086, "fraisReseauKas": 0.0004,
  "lignes": [ { "timestamp": "…", "dossier": "D1", "collaborateur": "bob", "modele": "…", "cout": 0.0043,
                "txHash": "…", "explorerUrl": "…", "statut": "ENREGISTRE" } ] }
```

**`GET /models`** (trié du moins cher au plus cher, prix OpenRouter convertis en €)
```json
[ { "id": "anthropic/claude-sonnet-5.5", "name": "Anthropic: Claude Sonnet 5.5", "provider": "anthropic",
    "contextLength": 1000000, "inputPerMTok": 2.58, "outputPerMTok": 12.9, "coutAppelType": 0.0090 } ]
```
Les valeurs ci-dessus sont des exemples de forme, pas des prix réels. `coutAppelType` = 1 000 tokens en entrée + 500 en sortie. `[]` si OpenRouter est injoignable.

**`POST /verify`** — body `{ "txHash": "…", "prompt": "…" }`
```json
{ "valide": true, "empreinte": "2cb4b1…", "empreinteOnChain": "2cb4b1…", "acceptee": true, "explorerUrl": "…" }
```
Transaction introuvable : `{ "valide": false, "raison": "Transaction introuvable sur le réseau", "empreinte": "…" }`.

**`PUT /budget/:equipe`** — body `{ "montant": 50 }` → liste des équipes (même forme que `stats.equipes` sans `appels`).

---

## 4. Plan backend

Arborescence cible :
```
src/
├── main.ts                     # ValidationPipe, Swagger sur /api, fichiers statiques de public/
├── app.module.ts
├── kaspa/                      # KaspaModule (global) : KaspaService, KaspaController
├── trace/                      # TraceModule : TraceService, dto/ai-call.dto.ts
├── budget/budget.service.ts    # covenant simulé
├── models/                     # ModelsService (OpenRouter), ModelsController
└── ai-call/ai-call.controller.ts
scripts/keygen.ts · scripts/demo.sh · vendor/kaspa/ · public/index.html
```

### B1 — `feat/back-scaffold` : squelette + contrat en mocks (≈ 20 min, **à merger en premier**)
- `package.json` aux versions de la section 2, `tsconfig.json`, `.nvmrc`, `.env.example`, `vendor/kaspa`.
- `main.ts` : `ValidationPipe({ whitelist: true, transform: true })`, Swagger sur `/api`, `useStaticAssets('public')`.
- DTO `AiCallDto` et `VerifyDto` avec class-validator + `@ApiProperty` (exemples remplis pour Swagger).
- Tous les endpoints de la section 3 existent et renvoient **les JSON d'exemple** du contrat.
- `.github/workflows/ci.yml` : Node 24, `npm ci`, `npm run build`.
- Scripts npm : `start:dev`, `build`, `start`, `keygen`, `demo`.
- **Fini quand** : `npm run start:dev` démarre, Swagger liste tous les endpoints, la CI passe.

### B2 — `feat/back-kaspa` : connexion et envoi de transaction (≈ 40 min, le plus risqué)
- `KaspaService` :
  - lit `KASPA_PRIVATE_KEY`, `KASPA_NETWORK` (défaut `testnet-10`), `KASPA_RPC_URL` (optionnel, sinon `Resolver` public), `KASPA_TX_AMOUNT` (défaut `1`, règle KIP-9).
  - connexion **en arrière-plan** au démarrage : l'API démarre même si le réseau est lent ; en cas d'échec, `lastError` est rempli et on passe en SIMULATION.
  - `UtxoProcessor` + `UtxoContext.trackAddresses([adresse])` : suit les UTXO, y compris ceux en mempool.
  - `sendTraceTransaction(payload)` : `Generator` avec `entries: context`, sortie de `KASPA_TX_AMOUNT` KAS **vers notre propre adresse**, `changeAddress` = notre adresse, `payload` en hex ; `sign` + `submit` ; renvoie `{ txHash, feesSompi, simulated }`.
  - **file d'attente** : les envois sont sérialisés (chaîne de promesses) pour ne jamais dépenser deux fois le même UTXO.
  - mode SIMULATION : hash factice, `simulated: true`.
  - `fetchTransaction(txHash)` : `GET {KASPA_API_URL}/transactions/{txHash}` (API REST publique) → `{ payload, accepted }`.
- `GET /kaspa/status` réel.
- `scripts/keygen.ts` : `new PrivateKey(Keypair.random().privateKey)`, affiche la clé et l'adresse `kaspatest:`.
- Piège : le SDK exige `globalThis.WebSocket = require('websocket').w3cwebsocket` avant toute connexion.
- **Fini quand** : avec un wallet approvisionné, une transaction avec payload est visible sur `explorer-tn10.kaspa.org`.

### B3 — `feat/back-trace-budget` : traçage, budget, agrégats (≈ 25 min)
- `TraceService.traceCall(dto)` :
  1. coût = `coutEstime`, sinon estimation par `ModelsService` (dans B3, sans B4 : `coutEstime` obligatoire → `400`).
  2. `BudgetService.checkBudget(equipe, cout)` → `403 ForbiddenException` « Budget dépassé … (covenant simulé) ».
  3. `empreinte = sha256(prompt)`, `empreinteMeta = sha256(JSON {collaborateur, equipe, client, dossier, modele, cout, timestamp})`.
  4. payload = `{"app":"kastrace","v":1,"p":empreinte,"m":empreinteMeta}` en UTF-8 → **aucune donnée en clair on-chain**.
  5. envoi via `KaspaService` ; en cas d'erreur → `503` « Transaction Kaspa refusée : … » et **le budget n'est pas débité**.
  6. débit du budget, enregistrement en mémoire, réponse du contrat.
- `BudgetService` : budgets de démo `juridique 50 €`, `compta 30 €`, `conseil 20 €`, 10 € par défaut ; `setBudget`.
- Endpoints `GET /traces`, `/audit/:dossier`, `/stats`, `/invoice/:client`, `PUT /budget/:equipe` sur les vraies données.
- **Fini quand** : `coutEstime: 1` → txHash ; `coutEstime: 999` → 403 ; stats et facture cohérentes.

### B4 — `feat/back-models-verify` : prix et vérification (≈ 25 min)
- `ModelsService` : `GET https://openrouter.ai/api/v1/models` (public, sans clé), cache 1 h, filtre fournisseurs (anthropic, openai, google, mistralai, meta-llama, deepseek, qwen), exclut les variantes `:xxx` et les modèles gratuits, prix × `USD_EUR` (défaut 0,86), tri par `coutAppelType`.
- Estimation du coût dans `traceCall` quand `coutEstime` est absent.
- `POST /verify` : relit la transaction via l'API publique (pas notre mémoire), décode le payload, compare `p` avec `sha256(prompt)`.
- **Pas de scores de benchmark inventés** (critère « No AI slop ») : seulement des données sourcées.
- **Fini quand** : `/models` renvoie la liste ; `verify` dit « valide » pour le bon prompt et « non valide » si on change une lettre.

### B5 — `feat/back-openrouter-proxy` : bonus, seulement si décidé et si tout le reste est mergé
- Option `executer: true` sur `/ai-call` : appel réel à OpenRouter (`OPENROUTER_API_KEY`), coût calculé depuis `usage` (tokens réels), réponse renvoyée dans `reponse`.
- Le contrat change → mettre à jour la section 3 dans la même PR.

---

## 5. Plan frontend

Un seul fichier `public/index.html` (HTML + `<style>` + `<script>`), servi par Nest sur `http://localhost:3000/`. Appels `fetch` en relatif (même origine, pas de CORS). Aucune librairie.

### F1 — `feat/front-shell` : structure (≈ 15 min, après B1)
- Header : titre « KasTrace · registre de l'IA vérifiable », 3 onglets (Accueil, Modèles & prix, Suivi & factures), badge à droite.
- Navigation : 3 `<section>` affichées/masquées en JS, pas de routeur.
- Thème : couleurs en variables CSS sur `:root` + variante `@media (prefers-color-scheme: dark)`.
- Helpers : `api(url)` / `post(url, body)` (lèvent une erreur avec `message` si `!ok`), `eur(n)` (4 décimales sous 1 €), `esc(s)` (échappement HTML **obligatoire** avant tout `innerHTML`), `table(el, colonnes, lignes, texteVide)`, `short(hash)` → `8b47c2a0f3…d50dff8`.
- Constante `MOCK` : `true` = réponses du contrat codées en dur ; `false` = vraie API.
- Badge : `LIVE` vert ou `SIMULATION` orange + réseau + solde en KAS (`stats.kaspa`).
- **Fini quand** : on navigue entre 3 onglets vides, en clair et en sombre.

### F2 — `feat/front-accueil` : page de démo (≈ 30 min)
1. **Chiffres clés** (4 cartes, `GET /stats`) : appels tracés (`totalAppels`), coût IA total (`totalCout`), transactions on-chain (`txOnChain`), frais réseau en KAS (`fraisReseauKas`, jusqu'à 6 décimales : ça montre que c'est quasi gratuit).
2. **Consommation par équipe** (`stats.equipes`) : nom, nombre d'appels, `consommé / budget` en €, barre de progression CSS, couleur d'alerte au-delà de 80 %. Titre : « budget = covenant simulé ».
3. **Par collaborateur** (`stats.parCollaborateur`) : collaborateur · appels · coût.
4. **Formulaire « Tracer un appel IA »** (`POST /ai-call`) :
   - champs collaborateur, équipe, client, dossier (pré-remplis pour la démo), modèle (`<select>` rempli par `/models`, défaut un Claude Sonnet), coût en € (optionnel), prompt ;
   - pendant l'envoi : bouton désactivé + « Envoi de la transaction… » ;
   - succès : txHash raccourci cliquable vers `explorerUrl` (nouvel onglet), empreinte raccourcie, coût ; pré-remplir le formulaire « Vérifier » de la page Suivi ; rafraîchir ;
   - erreur : `message` en orange (cas démo : coût `999` → « Budget dépassé ») ;
   - ne pas vider le formulaire (on rejoue vite pendant la démo).
5. **Derniers appels** (`GET /traces`, 10 premiers) : heure · collaborateur · dossier · modèle · coût · transaction (+ badge « simulé »). Si vide : « Aucun appel tracé. Utilisez le formulaire ci-dessus ou Swagger (/api). »
- Rafraîchissement : `setInterval(refresh, 5000)` + après chaque action.

### F3 — `feat/front-modeles` : comparatif des prix (≈ 15 min)
- Filtres : `<select>` fournisseur (« Tous » + `provider` uniques) et recherche texte sur `id` + `name` ; filtrage côté front.
- Tableau : modèle (`name` + `id` en petit, monospace) · contexte (`200 k`) · € / M tokens entrée · € / M tokens sortie · appel type (€, 4 décimales).
- Note sous le tableau : « Appel type = 1 000 tokens en entrée + 500 en sortie. Chaque appel est prouvé par une transaction Kaspa à ~0,0001 KAS de frais. »
- `[]` → « Prix indisponibles (OpenRouter injoignable) » ; le champ modèle du formulaire passe en texte libre, coût obligatoire.
- Bonus : clic sur une ligne → sélectionne le modèle dans le formulaire et bascule sur Accueil.

### F4 — `feat/front-suivi` : traçabilité et facture (≈ 25 min)
1. **Par client** (`stats.parClient`) et **par modèle** (`stats.parModele`) : deux tableaux côte à côte, empilés sur mobile.
2. **Facture client** (`GET /invoice/:client`, avec `encodeURIComponent`) : `<select>` des clients (garder la sélection au rafraîchissement), tableau date · dossier · collaborateur · modèle · montant · preuve (lien explorateur), puis **total**, nombre d'appels, « chaque ligne est prouvée par une transaction Kaspa ».
3. **Vérifier une trace** (`POST /verify`) — le moment fort de la démo :
   - champs txHash + prompt original, pré-remplis après chaque appel ;
   - `valide: true` → vert : « Conforme : l'empreinte du prompt correspond au payload on-chain » + lien explorateur ;
   - `valide: false` → orange : « Non conforme : » + `raison` ou « empreinte différente » ;
   - l'API publique met 1 à 3 s à indexer une nouvelle tx : réessayer 2 fois à 2 s d'intervalle si « introuvable ».
- Bonus : audit d'un dossier (`GET /audit/:dossier`) ; bouton « Imprimer » la facture (`window.print()` + `@media print`).

### F5 — `chore/front-live` : branchement réel (≈ 15 min, après B3 + B4)
- `MOCK = false`, test de bout en bout avec le back en LIVE.
- Bonus si le temps le permet : modifier un budget (`PUT /budget/:equipe`), lisibilité sur projecteur (zoom 125 %).

### D1 — `docs/demo` : à la fin
- README (description, démarrage, schéma), `demo/scenario.md`, `scripts/demo.sh` (démo complète en curl, plan B si le navigateur lâche).

---

## 6. Planning

| Heure | Back | Front |
|---|---|---|
| 14h15 – 14h35 | B1 → merge | Lecture du contrat, F1 sur une branche |
| 14h35 – 15h15 | B2 puis B3 | F1 → merge, F2, F3 (sur mocks) |
| 15h15 | **Synchro : intégration** | |
| 15h15 – 15h30 | B4, corrections | F4, F5 |
| 15h30 | **Gel des fonctionnalités** : plus que des corrections | |
| 15h30 – 15h50 | D1, vidéo de secours | Répétition de la démo, captures Devpost |
| 15h50 | **Soumission Devpost** | |

En parallèle, dès maintenant : quelqu'un va chercher des KAS de test (et l'URL d'un nœud TN12) auprès des mentors.

---

## 7. Checklist de livraison

- [ ] `npm run start:dev` démarre sans erreur, la CI est verte sur `main`
- [ ] Badge **LIVE** avec un solde en KAS
- [ ] `POST /ai-call` renvoie un vrai txHash, visible sur l'explorateur avec le payload
- [ ] Coût 999 → « Budget dépassé »
- [ ] Vérifier : conforme, puis non conforme après modification du prompt
- [ ] Facture client avec total et liens de preuve
- [ ] Comparatif des prix chargé et filtrable
- [ ] `.env` absent de l'historique (`git log --all -- .env` vide)
- [ ] README à jour, vidéo de secours enregistrée
- [ ] Soumission Devpost **avant 16h00**

---

## 8. Questions ouvertes

1. **Testnet** : TN10 (marche tout de suite) ou TN12 (nœud à demander aux mentors) ?
2. **Microtransaction** : 1 KAS renvoyé à soi-même (preuve) ou envoyé à une adresse « fournisseur IA » (vrai paiement) ?
3. **B5** : appel IA réel via OpenRouter (clé payante, quelques centimes) ou registre seul ?
