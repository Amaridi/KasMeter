# Scénario de démo KasTrace (≈ 3 min)

Prérequis : back sur `:3000` (`npm run start:dev`), front sur `:5173` (`cd frontend && npm run dev`), wallet testnet approvisionné. Sans wallet, la démo tourne en **SIMULATION** (badge visible, statut « simulé ») : le dire tel quel.

1. **Accueil** : badge réseau (LIVE + solde en KAS), budgets par équipe. Préciser que les budgets sont un **covenant simulé** côté back.
2. **Tracer un appel IA** : laisser le prompt d'exemple, coût vide (estimé via les prix OpenRouter), « Tracer sur Kaspa ». En LIVE, ouvrir le lien explorateur : le payload ne contient que `{"app":"kastrace","v":1,"p":<sha256>,"m":<sha256>}`, **aucune donnée en clair**.
3. **Budget** : mettre un coût de 999 € → erreur « Budget dépassé (covenant simulé) », rien n'est envoyé on-chain. Puis « Modifier le budget » d'une équipe.
4. **Modèles & prix** : comparatif OpenRouter filtrable ; « Utiliser » sur un modèle le pré-remplit dans le formulaire.
5. **Suivi & factures** : consommation par équipe/client, audit d'un dossier, facture client (bouton « Imprimer la facture ») avec un lien de preuve pour chaque transaction réelle et un badge pour les traces simulées.
6. **Vérifier une trace** (LIVE uniquement : en SIMULATION le txHash est factice et le back répond « Transaction introuvable », ce qui est normal) : prompt d'origine → « Conforme » ; changer une lettre → « Non conforme ». Le cabinet prouve ce qu'il a envoyé à l'IA sans publier le prompt.

**Plan B** : `npm run demo` rejoue le scénario en curl et saute la vérification on-chain pour les traces simulées. Vidéo de secours enregistrée avant 15h50.
