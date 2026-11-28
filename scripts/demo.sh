#!/usr/bin/env bash
# Démo complète en curl (plan B si le navigateur lâche). Usage : npm run demo  [BASE=http://localhost:3000]
set -euo pipefail
BASE="${BASE:-http://localhost:3000}"
json() { curl -sS -H 'content-type: application/json' "$@"; }
pp() { if command -v jq >/dev/null; then jq .; else cat; fi; }
step() { printf '\n\033[1m== %s\033[0m\n' "$1"; }

PROMPT="Résume le bail commercial de la Boulangerie Martin et liste les clauses à risque."
CALL=$(cat <<JSON
{"collaborateur":"alice","equipe":"juridique","client":"Boulangerie Martin","dossier":"DOS-2026-042",
 "modele":"anthropic/claude-sonnet-5.5","prompt":"$PROMPT","coutEstime":1}
JSON
)

step "1. Statut Kaspa (LIVE ou SIMULATION)"
json "$BASE/kaspa/status" | pp

step "2. Tracer un appel IA : tx Kaspa avec l'empreinte SHA-256 du prompt"
RES=$(json -X POST "$BASE/ai-call" -d "$CALL"); echo "$RES" | pp
TX=$(echo "$RES" | sed -n 's/.*"txHash":"\([0-9a-f]*\)".*/\1/p')

step "3. Budget dépassé : coût 999 € → 403 (covenant simulé)"
json -w '\nHTTP %{http_code}\n' -X POST "$BASE/ai-call" -d "${CALL/\"coutEstime\":1/\"coutEstime\":999}"

step "4. Vérifier on-chain : bon prompt → conforme"
# L'API publique Kaspa met quelques secondes à indexer une tx toute neuve : on réessaie tant qu'elle est introuvable.
for _ in $(seq 10); do
  V=$(json -X POST "$BASE/verify" -d "{\"txHash\":\"$TX\",\"prompt\":\"$PROMPT\"}")
  echo "$V" | grep -q introuvable || break; sleep 2
done
echo "$V" | pp

step "5. Vérifier on-chain : une lettre changée → non conforme"
json -X POST "$BASE/verify" -d "{\"txHash\":\"$TX\",\"prompt\":\"${PROMPT/Résume/Resume}\"}" | pp

step "6. Facture client, audit du dossier, stats"
json "$BASE/invoice/Boulangerie%20Martin" | pp
json "$BASE/audit/DOS-2026-042" | pp
json "$BASE/stats" | pp
