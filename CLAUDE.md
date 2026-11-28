# KasTrace — instructions pour Claude

Projet du hackathon EPITA × esiea × Kaspa (28/11/2026, soumission Devpost avant 16h00).
KasTrace transforme chaque appel IA d'un cabinet en transaction Kaspa dont le payload contient l'empreinte SHA-256 du prompt.

**Avant toute tâche, si ce n'est pas déjà fait dans la conversation, lire :**
1. `docs/cadrage.md` : le cadrage produit (problème, fonctionnalités, use cases, démo, limites) ;
2. `docs/plan.md` : section 0 (écarts entre le cadrage et le code, priorités), puis workflow, versions, contrat d'API, découpage en PR.

`docs/plan.md` est la référence technique ; en cas de doute, il fait foi. Ne pas implémenter une fonctionnalité du cadrage marquée « roadmap » sans que l'équipe l'ait décidé.

## Où est quoi

| Dossier | Rôle | Stack |
|---|---|---|
| `/` (racine) : `src/`, `scripts/`, `vendor/kaspa/` | **Back** : API NestJS, intégration Kaspa | Node 24, NestJS 11, TypeScript 5.9, SDK rusty-kaspa WASM 2.1.0 |
| `frontend/` | **Front** : dashboard | React 19, Vite 8, TypeScript 5.9, CSS Modules (voir `frontend/CLAUDE.md`) |
| `docs/` | `cadrage.md` (cadrage produit), `plan.md` (écarts, plan, contrat), `architecture.md` | — |

Le front existe : c'est `frontend/`. Ne pas en recréer un ailleurs (pas de `public/`, pas de second projet).

## Workflow Git (obligatoire)

- **Jamais de commit ni de push sur `main`.** Toujours : `git switch main && git pull`, puis `git switch -c <type>/<sujet>`, commits, `git push -u origin <branche>`, `gh pr create --base main --fill`.
- Branches : `feat/back-…`, `feat/front-…`, `fix/…`, `chore/…`, `docs/…`. Une PR = une fonctionnalité, petite.
- Messages de commit : `feat: …`, `fix: …`, `docs: …`, `chore: …` (en français).
- Avant de pousser : `npm run build` à la racine (back) et/ou dans `frontend/` (front) doit passer. La CI vérifie les deux.
- Ne jamais merger soi-même sans relecture de l'autre membre, sauf demande explicite.
- Ne jamais commiter `.env`, de clé privée Kaspa ni de clé API.

## Contrat d'API

Section 3 de `docs/plan.md`. Back et front doivent y être conformes :
- côté back : `src/trace/dto/`, contrôleurs dans `src/ai-call/`, `src/models/`, `src/kaspa/` ;
- côté front : `frontend/src/types/models.ts` et `frontend/src/api/`.

Changer le contrat = modifier dans **la même PR** le plan, le back (ou ses mocks `src/common/mocks.ts`) et les types du front, puis prévenir l'équipe.

## Règles produit

- Aucune donnée en clair on-chain : seulement des empreintes SHA-256.
- Pas de données inventées affichées comme réelles (benchmarks, latences, économies…) : critère « No AI slop » du jury. Une donnée doit venir du back, qui la tient d'une vraie source (Kaspa, OpenRouter) ou d'une saisie.
- Les budgets sont un **covenant simulé** côté back : le dire tel quel dans l'UI et le pitch.
- Le mode SIMULATION (pas de wallet) doit rester visible (badge, mention « simulé »), jamais masqué.

## Commandes

```bash
nvm use                                  # Node 24 (.nvmrc)
npm install && npm run start:dev         # back : http://localhost:3000, Swagger /api
cd frontend && npm install && npm run dev  # front : http://localhost:5173 (proxy vers :3000)
cd frontend && VITE_MOCK=1 npm run dev   # front sans back
npm run keygen                           # génère un wallet Kaspa testnet
```

Versions figées au patch près (pas de `^`) : ne pas mettre à jour une dépendance sans raison et sans le signaler dans la PR.
