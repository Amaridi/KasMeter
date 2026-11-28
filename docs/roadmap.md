# Roadmap KasMeter

Ce qui existe aujourd'hui : un reçu Kaspa par appel IA (empreintes du prompt, des métadonnées et des documents), la vérification par un tiers, la détection d'un log modifié, la recherche d'un document, la facture prouvée ligne par ligne et l'écran client. Voir le [README](../README.md) et le [cadrage](cadrage.md).

## Prochaines étapes

| # | Fonctionnalité | Ce que ça apporte |
|---|---|---|
| 1 | **Passerelle `base_url`** compatible avec les API Anthropic, OpenAI et OpenRouter | Mise en place en changeant une seule ligne. Lecture des **tokens réels** renvoyés par le fournisseur (coût exact au lieu d'une estimation), et empreinte de la **réponse** et des **sources** (LinkUp) dans le reçu |
| 2 | **Enveloppe budgétaire par projet** dans un vrai covenant Kaspa (Toccata) | Le client finance une enveloppe bloquée on-chain ; chaque appel est payé depuis l'enveloppe et le reste lui est **remboursé automatiquement** en fin de mission. Remplace le covenant simulé actuel |
| 3 | **Regroupement des reçus en racine de Merkle** | Pour les agents très actifs : une transaction toutes les ~10 s au lieu d'une par appel, avec la même valeur de preuve |
| 4 | **Stockage persistant et chiffré** des traces, hébergeable chez le client | Les traces survivent aux redémarrages (aujourd'hui en mémoire) et le contenu reste chez le client |

## Corrections connues (relevées par les tests de bout en bout)

- Après « Modifier le log (démo) », les compteurs de budget et le tableau Consommation gardent l'ancien coût (`tamper` ne recalcule pas les agrégats).
- « Vérifier un reçu » par prompt affiche « Transaction introuvable » en SIMULATION au lieu d'expliquer qu'il n'y a pas de transaction réelle.
- Pourcentages de budget avec un point (« 4.2 % ») au lieu d'une virgule.
- Page Suivi : colonne Intégrité coupée sous 1400 px de large ; sur mobile, tableaux sans indice de défilement.
- Écran client : pas de bouton d'impression de la facture.
