# KasTrace — Plan d'implémentation (back + front)

> Hackathon EPITA × esiea × Kaspa — 28/11/2026 — soumission Devpost **avant 16h00**

KasTrace transforme chaque appel IA d'un cabinet en **transaction Kaspa** dont le payload contient l'empreinte SHA-256 du prompt. Le back (NestJS, racine du repo) porte toute la logique ; le front (React + Vite, dossier `frontend/`) affiche et déclenche, il ne parle jamais à Kaspa directement.

Sommaire : [Workflow](#1-workflow-git) · [Stack](#2-stack-et-versions) · [Contrat d'API](#3-contrat-dapi) · [PR backend](#4-plan-backend) · [PR frontend](#5-plan-frontend) · [Planning](#6-planning) · [Checklist](#7-checklist-de-livraison) · [Questions ouvertes](#8-questions-ouvertes)

---

## 0. Cadrage produit et écarts avec le code

Le cadrage produit de référence est [`cadrage.md`](cadrage.md) (S-TRACE / KasMeter, par Lorys). Le code actuel en implémente le **cœur** ; le reste est soit à faire, soit à présenter comme roadmap.

| Cadrage | État dans le code | Décision |
|---|---|---|
| Reçu Kaspa par appel, empreintes uniquement on-chain | **Fait** : payload `{"app","v","p","m"}`, `p` = SHA-256 du prompt, `m` = SHA-256 des métadonnées (collaborateur, équipe, client, dossier, modèle, coût, heure) | OK |
| Vérification par un tiers (prompt ↔ chain) | **Fait** : `POST /verify`, page Suivi | OK |
| Facture dont chaque ligne a un lien explorateur | **Fait** : `GET /invoice/:client`, page Suivi | OK |
| Coût par projet / collaborateur / modèle | **Fait** : `GET /stats` (dossier = projet / mission, collaborateur = agent ou personne, équipe = service) | Vocabulaire du cadrage à utiliser dans le pitch |
| Dossier de preuve pour un auditeur | **Fait** (simple) : `GET /audit/:dossier`, impression de facture | OK |
| Enveloppe budget par projet (covenant, V2) | **Simulé** : budgets par équipe appliqués par le back (403) | Le présenter comme V2 (covenant Toccata) |
| « Log modifié à la main → Vérifier le détecte » (démo, étape 6) | **Fait côté back** (B5) : `GET /verify/trace/:txHash`, `GET /verify/invoice/:client`, `POST /demo/tamper/:txHash` | Front : F7 |
| Passerelle `base_url` (relais vers Anthropic/OpenAI/OpenRouter, lecture des tokens réels) | **Non fait** : le coût est estimé à partir de la longueur du prompt et des prix OpenRouter ; KasTrace ne relaie pas l'appel | Roadmap (correspond à B5) ; le dire franchement |
| Empreinte des documents envoyés ; le client vérifie un fichier | **Fait côté back** (B6) : `documents` sur `POST /ai-call` (écrit dans `d` on-chain), `GET /documents/:sha256` | Front : F7. Sources LinkUp : roadmap |
| Tokens et empreinte de la réponse dans le reçu | **Non fait** (dépend de la passerelle) | Roadmap |
| Deux dashboards (entreprise / client) | **Partiel** : un dashboard ; la facture et l'audit filtrent par client / dossier | Roadmap |
| Regroupement Merkle haute fréquence | **Non fait** | Roadmap |
| Nom : KasMeter (cadrage) / KasTrace (code, README) | Divergence | À trancher par l'équipe ; le code reste KasTrace |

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
                         └──▶ F1–F4 (fix/front-align, fait) ──▶ F6 (bonus) ──▶ F5 (test LIVE)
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
| Front (`frontend/`) | React 19.3.1 · React Router 7.18.7 · Vite 8.4.0 · TypeScript 5.9.3 · CSS Modules, aucune lib d'UI |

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

### Ajouts v2 (cadrage KasMeter) — B5, B6 et F7

Ces routes sont **figées** : le front peut les brancher (et les mocker) avant que le back soit mergé.

| Endpoint | Utilisé par | PR back |
|---|---|---|
| `GET /verify/trace/:txHash` | Suivi, écran client (bouton « Vérifier ») | B5 |
| `GET /verify/invoice/:client` | Facture, écran client (« Vérifier la facture ») | B5 |
| `POST /demo/tamper/:txHash` | Démo : « quelqu'un modifie un log » | B5 |
| `POST /ai-call` + `documents` | Accueil (pièces jointes) | B6 |
| `GET /documents/:sha256` | Écran client (« Ce document a-t-il été envoyé à une IA ? ») | B6 |

**`GET /verify/trace/:txHash`** — recalcule l'empreinte des métadonnées depuis la trace **stockée** et la compare au payload **on-chain** (`m`). Détecte un log modifié après coup.
```json
{ "txHash": "…", "integre": false, "source": "chain",
  "empreinteMetaRecalculee": "77aa…", "empreinteMetaOnChain": "9f01…",
  "raison": "La trace stockée ne correspond plus à la transaction Kaspa : log modifié après coup", "explorerUrl": "…" }
```
`source` : `chain` (lu sur Kaspa) ou `local` (trace SIMULE : comparaison avec l'empreinte enregistrée à la création). `404` si le txHash est inconnu de KasTrace. `raison` absent quand `integre: true`.

**`GET /verify/invoice/:client`** — vérifie toutes les lignes de la facture.
```json
{ "client": "Boulangerie Martin", "integre": false, "nbLignes": 3, "nbAlterees": 1,
  "lignes": [ { "txHash": "…", "integre": true }, { "txHash": "…", "integre": false, "raison": "…" } ] }
```

**`POST /demo/tamper/:txHash`** — body `{ "cout": 99 }` : modifie le coût de la trace stockée **sans toucher à la blockchain** (pour la démo). Renvoie la trace modifiée (forme de `GET /traces`). `404` si inconnu.

**`POST /ai-call`**, champ optionnel `documents` : le front calcule le SHA-256 du fichier **dans le navigateur** (`crypto.subtle.digest`), le fichier ne quitte jamais le poste.
```json
{ "…": "…", "documents": [ { "nom": "contrat-logistix.pdf", "sha256": "e3b0c4…(64 hex)" } ] }
```
Au plus 5 documents. Les empreintes entrent dans `m` et sont aussi écrites dans le payload (`"d": ["e3b0c4…"]`). `GET /traces` renvoie `documents` quand il y en a.

**`GET /documents/:sha256`**
```json
{ "sha256": "e3b0c4…", "trouve": true,
  "traces": [ { "txHash": "…", "explorerUrl": "…", "timestamp": "…", "collaborateur": "hugo",
                "client": "Logistix", "dossier": "AUDIT-RGPD", "modele": "…", "statut": "ENREGISTRE" } ] }
```

---

## 4. Plan backend

Arborescence cible :
```
src/
├── main.ts                     # ValidationPipe, Swagger sur /api
├── app.module.ts
├── kaspa/                      # KaspaModule (global) : KaspaService, KaspaController
├── trace/                      # TraceModule : TraceService, dto/ai-call.dto.ts
├── budget/budget.service.ts    # covenant simulé
├── models/                     # ModelsService (OpenRouter), ModelsController
└── ai-call/ai-call.controller.ts
scripts/keygen.ts · scripts/demo.sh · vendor/kaspa/ (le front est dans frontend/, section 5)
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

### B5 — `feat/back-integrity` : intégrité des traces (voir « Ajouts v2 », section 3)
### B6 — `feat/back-documents` : empreintes de documents (voir « Ajouts v2 », section 3)
### F7 — `feat/front-client` : écran client `/client/:nom` (reçus, facture, « Vérifier la facture », vérification de document) + boutons « Vérifier » / « Modifier le log (démo) » dans Suivi

### B7 — `feat/back-openrouter-proxy` : bonus, seulement si décidé et si tout le reste est mergé
- Option `executer: true` sur `/ai-call` : appel réel à OpenRouter (`OPENROUTER_API_KEY`), coût calculé depuis `usage` (tokens réels), réponse renvoyée dans `reponse`.
- Le contrat change → mettre à jour la section 3 dans la même PR.

---

## 5. Plan frontend

**Le front vit dans `frontend/`** : application React + Vite + TypeScript, indépendante du back (son propre `package.json`).

```
frontend/
├── vite.config.ts              # proxy dev : /stats, /traces, /ai-call… → http://localhost:3000
├── src/
│   ├── types/models.ts         # types du contrat (miroir exact de la section 3)
│   ├── api/
│   │   ├── client.ts           # interface ApiClient : la SEULE porte d'entrée des pages
│   │   ├── httpClient.ts       # implémentation réelle (fetch vers le back)
│   │   ├── mockClient.ts       # données factices conformes au contrat
│   │   └── index.ts            # VITE_MOCK=1 → mock, sinon http
│   ├── app/                    # router.tsx, session.tsx (session locale, pas d'auth back)
│   ├── components/
│   │   ├── ui/                 # Button, Card, DataTable, Field, Badge, StatCard, ProgressBar…
│   │   ├── layout/             # AppLayout (sidebar + badge réseau), PageHeader, ProtectedRoute
│   │   └── kaspa/              # TxLink (lien explorateur + badge « simulé »), NetworkBadge (LIVE/SIMULATION)
│   ├── hooks/                  # useAsync (chargement annulable), useTick (rafraîchissement 5 s)
│   ├── pages/                  # connexion, accueil, api (= Modèles & prix), suivi
│   └── utils/                  # format.ts (€, KAS, dates, hash), lastTrace.ts
```

```bash
cd frontend && nvm use && npm install
npm run dev                 # http://localhost:5173, back attendu sur :3000
VITE_MOCK=1 npm run dev     # sans back
```

Règles :
- Les pages n'appellent **que** `api` (`@/api`), jamais `fetch` directement.
- Un champ affiché doit exister dans le contrat (section 3). Pas de donnée inventée (benchmark, latence, tokens…) : critère « No AI slop ».
- Toute preuve s'affiche avec `<TxLink>` (lien explorateur, badge « simulé »).

### Pages

| Route | Page | Contenu | Endpoints |
|---|---|---|---|
| `/connexion` | Connexion | E-mail, session locale (démo, pas d'auth) | — |
| `/` | Accueil | Coût tracé, frais Kaspa, budgets par équipe (covenant simulé), formulaire « Tracer un appel IA », top collaborateurs, derniers appels avec preuve | `/stats`, `/traces`, `/models`, `POST /ai-call` |
| `/modeles` | Modèles & prix | Stats, comparatif OpenRouter filtrable (fournisseur, recherche), microtransactions récentes | `/models`, `/traces` |
| `/suivi` | Suivi & factures | Consommation par équipe / client / collaborateur / modèle, traçabilité filtrable, facture client, « Vérifier une trace » | `/stats`, `/traces`, `/invoice/:client`, `POST /verify` |
| (sidebar) | Badge réseau | LIVE / SIMULATION, réseau, solde | `/kaspa/status` |

### État des PR front

| PR | Statut | Contenu |
|---|---|---|
| F1–F4 | **Fait** (premier jet de Baptiste + PR `fix/front-align`) | Structure, 3 pages, alignement sur le contrat, éléments Kaspa |
| F5 — `chore/front-live` | **Fait en SIMULATION, LIVE partiel** | Front testé dans Chrome contre le vrai back en SIMULATION (toutes les pages, intégrité, tamper, écran client). Back connecté en LIVE (testnet-10) ; **vraie transaction non testée : wallet à 0 KAS** (503 « Insufficient funds » correctement affiché). À refaire dès que l'adresse est alimentée |
| F6 — `feat/front-bonus` | **Fait** (PR `feat/front-bonus`) | Audit d'un dossier (`/audit/:dossier`), modifier un budget (`PUT /budget/:equipe`), clic sur un modèle → pré-remplit le formulaire, impression de facture (`@media print`) |
| F7 — `feat/front-client` | **Fait** (PR #16) | Intégrité des reçus et de la facture (« Vérifier »), démo « Modifier le log », pièces jointes hachées dans le navigateur, écran client `/client/:nom`, vérification de document (`GET /documents` : dépend de B6, mergée) ; nettoyage du front (code et CSS inutilisés) |
| F6b — `feat/front-cadrage` | **Fait** (PR `feat/front-cadrage`) | Vocabulaire du cadrage (projet / dossier, agent / collaborateur, « reçu »), badge « estimé » sur les coûts calculés par le back, carte « ce que le reçu prouve / ne prouve pas », enveloppes présentées comme covenant simulé (V2). Pas de fonctionnalité « roadmap » |

### D1 — `docs/demo` : à la fin (fait : `demo/scenario.md`, `scripts/demo.sh`, `npm run demo`)
- README (description, démarrage, schéma), `demo/scenario.md`, `scripts/demo.sh` (démo complète en curl, plan B si le navigateur lâche).

---

## 6. Planning

| Heure | Back | Front |
|---|---|---|
| 14h15 – 14h45 | B1 → merge | F1–F4 → merge (`fix/front-align`) |
| 14h45 – 15h15 | B2 puis B3 | F6 (bonus) sur mocks |
| 15h15 | **Synchro : intégration** | |
| 15h15 – 15h30 | B4, corrections | F5 (test LIVE) |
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
