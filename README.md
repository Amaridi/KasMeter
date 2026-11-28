# KasTrace

**Le registre vérifiable des appels IA d'un cabinet, gravé sur Kaspa.**

> Hackathon *Build AI on Kaspa* · EPITA × esiea × Kaspa · 28 novembre 2026

---

## Le problème

Avocats, experts-comptables, conseils : leurs équipes utilisent l'IA tous les jours sur des dossiers clients. Le cabinet ne peut pas facilement répondre à trois questions :

- **Qui a utilisé quelle IA, sur quel dossier ?**
- **Combien ça coûte, par équipe et par client ?**
- **Peut-on le prouver**, à un client ou un auditeur, sans exposer des données confidentielles ?

## La solution

Chaque appel IA devient **une transaction Kaspa**. La transaction ne contient que **l'empreinte SHA-256 du prompt**, jamais le texte :

```json
{ "app": "kastrace", "v": 1, "p": "<sha256 du prompt>", "m": "<sha256 des métadonnées>" }
```

Le cabinet garde le prompt. N'importe qui peut ensuite recalculer l'empreinte et la comparer à la blockchain : **la preuve ne dépend pas de KasTrace**.

| Fonctionnalité | Ce que ça fait |
|---|---|
| Traçage | Un appel IA → une tx Kaspa en ~1 s (testnet-10) |
| Vérification | Prompt + txHash → « conforme » ou « non conforme », lu directement on-chain |
| Budgets | Plafond par équipe, l'appel est refusé s'il est dépassé (*covenant simulé* côté back) |
| Prix réels | 190 modèles, prix en direct depuis OpenRouter, coût de chaque appel calculé |
| Suivi & factures | Consommation par équipe, client, collaborateur ; facture client dont chaque ligne pointe vers sa preuve |
| Audit | Historique complet d'un dossier |

**Preuve en direct :** [transaction de test sur l'explorateur Kaspa](https://explorer-tn10.kaspa.org/txs/a718fccd824ab5bcc1ae94e5d047efd14fedf13677fb81453040c3572bfa968b), dont le payload contient `sha256("bail")`.

## Comment ça marche

```
  Dashboard React ──▶ API NestJS ──▶ 1. budget OK ?        (sinon 403)
   (frontend/)         (src/)        2. SHA-256 du prompt
                                     3. tx Kaspa avec l'empreinte en payload ──▶ Kaspa testnet-10
                                     4. trace enregistrée (coût, équipe, client, txHash)

  Vérification : prompt + txHash ──▶ API publique Kaspa ──▶ empreinte on-chain == SHA-256(prompt) ?
```

Chaque transaction s'envoie 1 KAS à elle-même (règle KIP-9) : seuls les frais réseau sont consommés, environ 0,002 KAS par appel.

## Lancer le projet

Prérequis : Node 24 (`nvm use`).

```bash
# 1. Back (API) → http://localhost:3000 · documentation Swagger → http://localhost:3000/api
npm install
cp .env.example .env
npm run start:dev

# 2. Front (dashboard) → http://localhost:5173
cd frontend && npm install && npm run dev
```

Sans clé Kaspa, le traçage fonctionne en **mode SIMULATION** (badge visible, traces marquées « simulé »). La vérification on-chain est disponible en mode **LIVE** pour les transactions réelles.
Pour passer en **LIVE** : `npm run keygen`, coller la clé dans `.env` (`KASPA_PRIVATE_KEY`), puis envoyer des KAS testnet à l'adresse affichée.

**Démo sans navigateur :** `npm run demo` rejoue le scénario en ligne de commande et saute la vérification on-chain pour les traces simulées (scénario détaillé : [`demo/scenario.md`](demo/scenario.md)).

## Stack

| | |
|---|---|
| Back | Node 24 · NestJS 11 · TypeScript 5.9 · Swagger |
| Blockchain | SDK officiel rusty-kaspa WASM 2.1.0 · testnet-10 (testnet-12 possible via `KASPA_RPC_URL`) |
| Front | React 19 · Vite 8 · React Router 7 · CSS Modules |
| Prix IA | API publique OpenRouter |

## Structure

```
src/            API NestJS : kaspa/ (transactions), trace/ (traçage, stats, factures, vérification),
                budget/ (plafonds), models/ (prix OpenRouter), ai-call/ (routes HTTP)
frontend/       Dashboard : Accueil, Modèles & prix, Suivi & factures
scripts/        keygen.ts (wallet Kaspa), demo.sh (démo en curl)
demo/           Scénario de démo
docs/           plan.md (plan, contrat d'API, workflow) · architecture.md
vendor/kaspa/   SDK rusty-kaspa WASM
```

## Limites assumées

- Les budgets sont **appliqués par le back** (covenant simulé). La version cible les ferait respecter on-chain par un covenant Kaspa (Silverscript, testnet-12).
- Les traces sont **en mémoire** : elles disparaissent au redémarrage. Les preuves, elles, restent sur la blockchain.
- Pas d'authentification réelle : la connexion du dashboard est une session de démo.
- Le coût d'un appel est **estimé** à partir de la longueur du prompt et des prix OpenRouter ; KasTrace n'appelle pas le modèle lui-même.

## Équipe

- **Amar Idinarene** : back, intégration Kaspa
- **Baptiste Mandry-Delimoges** : front, démo

Contribuer : une branche par fonctionnalité, une PR vers `main`, CI verte (voir [`docs/plan.md`](docs/plan.md)).

## Licence

MIT
