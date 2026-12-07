#!/usr/bin/env bash
# MINDENT töröl (VM-ek, lemezek, IP, volume-adatok). Nem visszavonható.
set -euo pipefail
export PATH="$PATH:/c/Program Files/Microsoft SDKs/Azure/CLI2/wbin"
read -rp "Biztosan törlöd a teljes rg-swarm-projekt erőforráscsoportot? Írd be: TORLES " ANSWER
[ "$ANSWER" = "TORLES" ] || { echo "Megszakítva."; exit 1; }
az group delete -n rg-swarm-projekt --yes --no-wait
echo "A törlés elindult."
