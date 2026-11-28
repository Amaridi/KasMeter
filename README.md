# sc-ia

> **Hackathon EPITA × Kaspa — 28 novembre 2026**  
> Thème : *Build AI on Kaspa*

## Contexte
Ce dépôt regroupe le travail de notre équipe pour le hackathon **Build AI on Kaspa** organisé par EPITA et esiea. L'objectif : concevoir et livrer en une journée un MVP qui combine intelligence artificielle et la blockchain Kaspa.

## KasTrace — le registre de l'IA vérifiable
Chaque appel IA d'un cabinet devient une **transaction Kaspa** dont le payload contient l'empreinte SHA-256 du prompt (jamais la donnée en clair) : vérifiable par n'importe qui sur l'explorateur, sans faire confiance à KasTrace.

**Plan d'implémentation, workflow et contrat d'API : [`docs/plan.md`](docs/plan.md)** · Architecture : [`docs/architecture.md`](docs/architecture.md)

## Démarrage
```bash
nvm use                 # Node 24 LTS (.nvmrc)
npm install
cp .env.example .env
npm run start:dev       # back : http://localhost:3000 · Swagger http://localhost:3000/api
cd frontend && npm install && npm run dev   # front : http://localhost:5173
npm run keygen          # génère une clé Kaspa → la coller dans .env, puis alimenter l'adresse en KAS testnet
```

## Structure
```
src/
├── main.ts                     # ValidationPipe, Swagger (/api)
├── app.module.ts
├── common/mocks.ts             # réponses factices du contrat (supprimées au fil des PR B2–B4)
├── kaspa/                      # KaspaService : SDK WASM, envoi de tx avec payload
├── trace/                      # TraceService : hash, payload, stats, facture, vérification
├── budget/budget.service.ts    # budgets par équipe (covenant simulé)
├── models/                     # prix des modèles (OpenRouter)
└── ai-call/ai-call.controller.ts
frontend/                       # dashboard React + Vite (voir frontend/CLAUDE.md)
scripts/keygen.ts               # génération de clé Kaspa
vendor/kaspa/                   # SDK officiel rusty-kaspa WASM 2.1.0
```

## Stack
Node 24 LTS · TypeScript 5.9 · NestJS 11 · Swagger · React 19 + Vite 8 · SDK rusty-kaspa WASM 2.1.0 · testnet-10 (TN12 via `KASPA_RPC_URL`).

## Workflow
Une branche par fonctionnalité, une PR vers `main`, relecture croisée, squash merge, CI verte. Détails dans [`docs/plan.md`](docs/plan.md#1-workflow-git).

## Équipe
- À compléter

## Liens utiles
- [Kaspa — Build](https://kaspa.org/build)
- [Rusty-Kaspa (GitHub)](https://github.com/kaspanet/rusty-kaspa)
- [Discord Kaspa](https://discord.gg/kaspa)

## Licence
MIT
