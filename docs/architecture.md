# Architecture KasTrace

```
 Dashboard (frontend/) ┐
 Swagger (/api) ──────┼──▶ NestJS
 curl / n8n / Make ───┘     ├─ AiCallController   POST /ai-call, GET /audit/:dossier, /stats, /invoice/:client, POST /verify
                            ├─ TraceService       SHA-256 prompt + métadonnées → payload
                            ├─ BudgetService      budget par équipe (covenant simulé)
                            ├─ ModelsService      prix OpenRouter (live, cache 1h)
                            └─ KaspaService       SDK WASM rusty-kaspa v2.1.0
                                   │  UtxoProcessor/UtxoContext + Generator (file d'envoi sérialisée)
                                   ▼
                            Kaspa testnet ── tx (1 KAS → soi-même) + payload ──▶ explorateur / api REST
```

## Payload on-chain
JSON UTF-8 encodé en hex, sans aucune donnée en clair :
```json
{"app":"kastrace","v":1,"p":"<sha256(prompt)>","m":"<sha256(métadonnées)>"}
```
`m` engage collaborateur, équipe, client, dossier, modèle, coût et horodatage : le cabinet peut prouver a posteriori ces métadonnées sans les publier.

## Choix
- **SDK** : build officielle `kaspa-wasm32-sdk-v2.1.0` (release GitHub rusty-kaspa), vendorisée dans `vendor/kaspa` (pas publiée sur npm).
- **Réseau** : testnet-10 par défaut, car le Resolver public n'expose aucun nœud testnet-12 (testé le 28/11). Pour TN12 : `KASPA_NETWORK=testnet-12` + `KASPA_RPC_URL` d'un nœud (mentors).
- **Montant** : 1 KAS renvoyé à notre propre adresse (KIP-9 : éviter les petites sorties). Seuls les frais sont consommés.
- **UTXO** : `UtxoContext` suit les UTXO en mempool ; les envois sont sérialisés pour ne jamais dépenser deux fois la même sortie.
- **Budget** : simulé côté API. En prod : UTXO de budget par équipe verrouillé par un covenant Silverscript.
- **Stockage** : en mémoire (redémarrage = remise à zéro ; la preuve reste on-chain).
- **Mode simulation** : sans clé ou sans connexion, l'API reste démontrable (statut `SIMULE`, clairement affiché).
