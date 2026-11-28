#!/usr/bin/env bash
# Démo complète en curl (plan B si le navigateur lâche). Usage : npm run demo  [BASE=http://localhost:3000]
set -euo pipefail
BASE="${BASE:-http://localhost:3000}"
json() { curl -sS -H 'content-type: application/json' "$@"; }
field() {
  node -e 'const value = JSON.parse(require("node:fs").readFileSync(0, "utf8"))[process.argv[1]]; if (value != null) console.log(value);' "$1"
}
pp() { if command -v jq >/dev/null; then jq .; else cat; fi; }
step() { printf '\n\033[1m== %s\033[0m\n' "$1"; }

PROMPT="Résume le bail commercial de la Boulangerie Martin et liste les clauses à risque."
CALL=$(cat <<JSON
{"collaborateur":"alice","equipe":"juridique","client":"Boulangerie Martin","dossier":"DOS-2026-042",
 "modele":"anthropic/claude-sonnet-5.5","prompt":"$PROMPT","coutEstime":1}
JSON
)

step "1. Statut Kaspa (LIVE ou SIMULATION)"
json --fail-with-body "$BASE/kaspa/status" | pp

step "2. Tracer un appel IA"
RES=$(json --fail-with-body -X POST "$BASE/ai-call" -d "$CALL")
echo "$RES" | pp
TX=$(field txHash <<< "$RES")
STATUS=$(field statut <<< "$RES")
if [[ -z "$TX" || ( "$STATUS" != ENREGISTRE && "$STATUS" != SIMULE ) ]]; then
  echo "Réponse de traçage invalide." >&2
  exit 1
fi

step "3. Budget dépassé : coût 999 € → 403 (covenant simulé)"
BUDGET=$(json -w '\n%{http_code}' -X POST "$BASE/ai-call" -d "${CALL/\"coutEstime\":1/\"coutEstime\":999}")
printf '%s\nHTTP %s\n' "${BUDGET%$'\n'*}" "${BUDGET##*$'\n'}"
[[ "${BUDGET##*$'\n'}" == 403 ]] || exit 1

if [[ "$STATUS" == SIMULE ]]; then
  step "4–5. Vérification on-chain indisponible en mode SIMULATION"
else
  step "4. Vérifier on-chain : bon prompt → conforme"
  for attempt in 1 2 3; do
    V=$(json --fail-with-body -X POST "$BASE/verify" -d "{\"txHash\":\"$TX\",\"prompt\":\"$PROMPT\"}")
    [[ "$attempt" == 3 || "$(field raison <<< "$V")" != *introuvable* ]] && break
    sleep 2
  done
  echo "$V" | pp
  [[ "$(field valide <<< "$V")" == true ]] || exit 1

  step "5. Vérifier on-chain : une lettre changée → non conforme"
  V=$(json --fail-with-body -X POST "$BASE/verify" -d "{\"txHash\":\"$TX\",\"prompt\":\"${PROMPT/Résume/Resume}\"}")
  echo "$V" | pp
  [[ "$(field valide <<< "$V")" == false && -n "$(field empreinteOnChain <<< "$V")" ]] || exit 1
fi

step "6. Facture client, audit du dossier, stats"
json --fail-with-body "$BASE/invoice/Boulangerie%20Martin" | pp
json --fail-with-body "$BASE/audit/DOS-2026-042" | pp
json --fail-with-body "$BASE/stats" | pp
