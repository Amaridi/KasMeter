# S-TRACE(KasMeter) — le reçu vérifiable de chaque appel IA

**Date :** Nov 28, 2026  
**Auteur :** @Lorys

KasMeter donne à chaque appel IA un reçu vérifiable, gravé sur Kaspa en une seconde, que l'entreprise et son client consultent en même temps. Les outils existants mesurent la consommation ; KasMeter la prouve.

---

## La problématique

L'IA est devenue un poste de dépense comme un autre, mais c'est le seul qu'on facture sans preuve.

* **Consommation granulaire :** Les agents et collaborateurs consomment de l'IA à l'usage, au token : un agent support, un agent recherche, un consultant qui analyse un contrat avec Claude et cherche des sources avec LinkUp.
* **Suivi retardé et global :** Les consoles d'Anthropic, OpenAI ou Google se mettent à jour avec du retard et ne détaillent pas la consommation par agent, par collaborateur ou par projet.
* **Facturation basée sur la confiance :** Il faut croire celui qui facture. Quand une agence ou un cabinet facture « 340 € de consommation IA » à son client, celui-ci reçoit un tableau ou une capture d'écran et doit faire confiance.
* **Opacité sur les données envoyées :** Personne ne peut prouver quelles données ont été envoyées à l'IA. Le client ne sait pas si ses documents sont partis chez un modèle, ni lesquels, ni par qui.
* **Pression réglementaire et client :** L'AI Act impose de conserver des traces pour certains systèmes, et les clients commencent à demander : *« avez-vous utilisé l'IA sur mon dossier, et comment ? »*

> Le suivi interne est en partie résolu par des outils existants. La preuve vis-à-vis d'un tiers ne l'est pas.

---

## Notre réponse

KasMeter est une passerelle placée entre les agents IA ou les collaborateurs et les API des fournisseurs (Anthropic, OpenAI, Google, OpenRouter, LinkUp). 

**Mise en place :** on change l'adresse de l'API (`base_url`), aucune autre ligne de code.

Pour chaque appel, KasMeter relaie la requête avec la clé habituelle, lit la consommation renvoyée (tokens), calcule le coût exact, puis écrit un reçu sur Kaspa, confirmé en environ une seconde.

### Architecture du flux

```text
Agent IA / collaborateur ──▶ KasMeter ──▶ API du fournisseur (avec ta clé)
                                │
                                │ lit "usage", calcule le coût, hash
                                │ requête + documents + sources
                                ▼
                   Reçu écrit sur Kaspa (≈ 1 seconde)
 « Mission Logistix · Hugo · Claude Sonnet · 1 550 tokens · 0,012 $ · 11:42:05 »
                                │
                                ▼
         Dashboards de l'entreprise et de son client, à jour en direct
```

### Fonctionnalité 1 : le reçu vérifiable de chaque appel

* Chaque appel produit un reçu Kaspa : projet ou client, agent ou collaborateur, fournisseur, modèle, tokens, coût, heure, plus les empreintes (hash) de la requête, des documents envoyés et des sources utilisées.
* L'historique devient impossible à modifier : même KasMeter ne peut pas le réécrire.
* Le client peut vérifier si un de ses documents a été envoyé à une IA : il calcule l'empreinte de son fichier et la compare au registre.

### Fonctionnalité 2 : le dashboard partagé et la facture prouvable

* **Deux écrans à jour en direct :** celui de l'entreprise (coût par projet, collaborateur, agent, modèle) et celui de son client (uniquement ses projets).
* **Facturation vérifiable :** À l'échéance choisie, une facture générée à partir des reçus, chaque ligne avec un lien de vérification dans l'explorateur Kaspa.
* **Conformité :** Un dossier de preuve IA exportable pour un auditeur, la CNIL ou l'AI Act.
* **Option V2 (l'enveloppe IA par projet) :** Le client finance un budget de mission bloqué dans un contrat Kaspa (covenant). Chaque appel est payé en micropaiement depuis cette enveloppe, et le reste est rendu automatiquement à la fin.

---

## Use cases

### 1. Agence qui facture des agents IA à ses clients
*Nova Studio, agence de 6 personnes, fait tourner 3 agents (support, recherche, comptabilité) pour un e-commerce, sur une seule clé Anthropic.*

1. Les 3 agents passent par KasMeter : un seul changement de `base_url`.
2. Chaque appel génère un reçu Kaspa étiqueté par agent.
3. Le client e-commerce voit sa consommation monter en direct sur son propre écran.
4. En fin de mois, Nova envoie une facture de 340 € dont chaque ligne est vérifiable. Fini les contestations.

### 2. Cabinet de conseil : la traçabilité par mission
*Arvel Conseil, 7 consultants, gère 8 missions. L'une d'elles est un audit cyber et RGPD chez Logistix, une PME de transport.*

1. Hugo, consultant, analyse un contrat de Logistix avec Claude et cherche des sources juridiques avec LinkUp, depuis son compte KasMeter (fourni par le cabinet ou relié aux clés existantes).
2. Chaque appel est rattaché à la mission Logistix : collaborateur, modèle, coût, empreinte du contrat envoyé, URL des sources.
3. Le patron d'Arvel voit en temps réel le coût IA par mission et par consultant, donc sa vraie marge par projet.
4. À la fin, Logistix reçoit un dossier de preuve IA : quelles données sont parties, vers quel modèle, par qui, avec quelles sources et pour quel coût.
5. Si l'auditeur ou l'assureur de Logistix pose la question, l'entreprise répond avec ce dossier, sans dépendre de la bonne foi d'Arvel.
6. **En V2 :** Logistix finance une enveloppe de 400 € bloquée dans un covenant Kaspa : chaque appel est payé depuis l'enveloppe, et les 72 € non dépensés lui reviennent automatiquement.

### 3. Refacturation interne dans une entreprise
Le marketing, le support et la R&D partagent les mêmes comptes IA. Chaque service voit sa part, prouvée appel par appel : personne ne peut contester la répartition.

---

## Ce qui existe déjà et ce qui nous différencie

Les autres outils sont des compteurs ; KasMeter est une preuve. Ils répondent à *« combien je dépense ? »*, KasMeter à *« comment prouver à quelqu'un d'autre ce que l'IA a consommé, sans qu'il ait à me croire ? »*

| Critère | Console fournisseur | OpenRouter | Langfuse / Helicone | x402 / k402 | KasMeter |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Coût en temps réel** | Non, en retard | Oui | Oui | Non | **Oui** |
| **Détail par agent, collaborateur, projet** | Limité | Par clé | Oui | Non | **Oui** |
| **Fonctionne avec ses propres clés** | Oui | Non | Oui | Non | **Oui** |
| **Hébergeable chez soi** | Non | Non | Certains | Oui | **Oui** |
| **Historique impossible à modifier** | Non | Non | Non | Paiements seulement | **Oui** |
| **Vérifiable par un tiers (client, auditeur)** | Non | Non | Non | Non | **Oui** |
| **Preuve des données et sources envoyées** | Non | Non | Non | Non | **Oui** |

> KasMeter ne remplace pas ces outils : il peut se placer devant OpenRouter ou fonctionner à côté de Langfuse. Les protocoles x402 et k402 servent à payer un service par requête, pas à prouver une consommation passée.

---

## Pourquoi Kaspa

Graver un reçu à chaque appel IA exige une blockchain rapide, peu chère et neutre à la fois.

* **Rapide :** 10 blocs par seconde, confirmation en environ une seconde. Le reçu existe avant que l'agent passe à la tâche suivante. Sur Bitcoin, il faudrait attendre 10 minutes.
* **Peu chère :** des frais d'une fraction de centime, même pour des centaines d'appels par heure.
* **Sûre et neutre :** proof-of-work comme Bitcoin, lancement sans pré-vente ni réserve pour les fondateurs. Aucune entreprise ne contrôle l'historique.
* **Programmable :** depuis la mise à jour Toccata (juin 2026), les contrats natifs (covenants) permettent l'enveloppe IA par projet, et la vérification ZK permettra de prouver une anonymisation sans révéler le contenu.

Chaque reçu est écrit dans le payload d'une transaction Kaspa, consultable par n'importe qui dans un explorateur public.

---

## Traçabilité : jusqu'où on va

Tout ce qui passe par KasMeter est tracé et prouvable ; ce qui le contourne ne l'est pas.

### Ce qu'on trace
* Qui (agent ou collaborateur), quand, sur quel projet, avec quel fournisseur et quel modèle.
* Les tokens consommés et le coût exact.
* Les empreintes de la requête, de la réponse, des documents envoyés et des sources utilisées (URL LinkUp, fichiers).

### Ce que le client peut vérifier lui-même
* Que l'historique n'a pas été modifié après coup.
* Que la facture correspond exactement à la somme des reçus.
* Si un de ses documents a été envoyé à une IA, en comparant son empreinte au registre.

> **Confidentialité :** les prompts et les réponses ne sont jamais écrits sur la blockchain, qui est publique. Seuls figurent les chiffres et les empreintes. Le contenu reste chiffré chez le client ou dans sa passerelle.

### Ce qu'on ne peut pas prouver, dit franchement
* **Que la passerelle a dit la vérité au départ :** KasMeter prouve que l'historique n'a pas été modifié après coup. *Pour réduire ce risque :* passerelle hébergée chez le client, et rapprochement mensuel avec la facture officielle du fournisseur.
* **L'usage en dehors de KasMeter :** le ChatGPT personnel d'un consultant, son téléphone.
* **Le traitement ultérieur :** ce que le fournisseur fait ensuite des données, et la justesse des réponses de l'IA.
* **Les écarts de cache :** le coût calculé est une estimation très précise, pas la facture officielle (le cache de prompts peut créer de petits écarts).
* **Regroupement haute fréquence :** pour les agents très actifs, les reçus sont regroupés toutes les 10 secondes (racine de Merkle) : même preuve, moins de transactions.

---

## Modèle économique

KasMeter vend la preuve, pas les tokens : pas de commission sur la consommation en V1.

| Offre | Pour qui | Prix indicatif |
| :--- | :--- | :--- |
| **Open source auto-hébergé** | Développeurs, adoption | Gratuit, frais Kaspa à sa charge |
| **Cloud Pro** | Agences, cabinets 5 à 50 personnes | 29 € par projet client actif et par mois |
| **Conformité** | Cabinets réglementés, auditeurs | +149 € par mois : dossiers de preuve, exports AI Act et RGPD |
| **Comptes IA fournis** | Entreprises sans accès IA | Coût réel des modèles + 8 % |
| **Enveloppe projet (V2)** | Missions financées par le client | 2 à 3 % prélevés par le covenant |

> Les frais Kaspa des reçus sont payés par KasMeter depuis son portefeuille : le client ne touche jamais à la crypto. *Prix à valider en entretiens.*

---

## Les 10 questions de consolidation

Nos réponses actuelles : des hypothèses de travail, à confronter à de vrais clients.

1. **Qui finance la consommation IA ?**  
   Par défaut, l'entreprise, avec ses propres clés : KasMeter ne touche pas à l'argent. L'enveloppe financée par le client arrive en V2, pour les missions refacturées.
2. **Un client acceptera-t-il de payer l'IA séparément ?**  
   Oui quand elle pèse dans la facture (agents IA, gros volumes), et les agences le font déjà. Sinon, elle reste dans les honoraires, et les reçus justifient la marge. *À valider.*
3. **Que garde-t-on chez nous ?**  
   Le moins possible : sur Kaspa, uniquement des chiffres et des empreintes. Les prompts sont chiffrés et stockés chez le client ou dans sa passerelle auto-hébergée, avec une durée de conservation qu'il choisit.
4. **Qui détient les clés ?**  
   Les reçus sont signés par le portefeuille de la passerelle. Pour l'enveloppe V2, un covenant à double signature (cabinet et client), avec remboursement automatique au client après la date de fin.
5. **Comment empêcher le contournement ?**  
   Les agents et collaborateurs n'ont jamais la clé du fournisseur : seule la passerelle la détient, donc un appel direct est impossible. Pour l'usage web personnel, une politique interne et un blocage réseau optionnel.
6. **Comment passer des euros aux KAS ?**  
   En V1, pas besoin : KasMeter paie les frais des reçus (quelques centimes) depuis son portefeuille et facture en euros par Stripe. L'enveloppe V2 passera par un prestataire agréé MICA.
7. **Quelle commission le marché accepte-t-il ?**  
   Aucune sur les reçus : on vend un abonnement. Une commission uniquement sur les comptes IA fournis (8 %) et sur l'enveloppe V2 (2 à 3 %).
8. **Quels outils dès le premier jour ?**  
   Les API compatibles Anthropic, OpenAI, Google et OpenRouter, plus LinkUp pour les sources. Les agents d'abord (simple `base_url`), puis une interface de chat pour les collaborateurs non techniques.
9. **Quel premier secteur ?**  
   Les agences et freelances qui facturent des agents IA à leurs clients : le besoin de preuve y est immédiat. Ensuite, les cabinets de conseil et d'audit.
10. **Pourquoi un client voudrait-il la preuve ?**  
    Pour ne plus contester des factures de consommation, répondre aux questionnaires sécurité de ses propres clients, à son assureur et à l'AI Act. **Question décisive :** la poser à 10 clients d'agences avant de coder. Si personne ne la réclame, le projet change de cible.

---

## La démo

En 3 minutes, la démo montre une facture IA qu'on ne peut plus truquer.

1. Trois agents IA tournent sur la même clé : recherche, comptabilité, support.
2. **Écran de l'agence :** la dépense de chaque agent monte en direct.
3. **Écran du client :** les reçus arrivent en même temps, chacun avec un lien vers l'explorateur Kaspa.
4. À côté, la console du fournisseur n'affiche encore rien.
5. Le client glisse un de ses documents : KasMeter indique s'il a été envoyé à une IA, quand et par quel agent.
6. Quelqu'un modifie un log à la main pour gonfler la facture. Le client clique sur **« Vérifier »** : la modification est détectée immédiatement.