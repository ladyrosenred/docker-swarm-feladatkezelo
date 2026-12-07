#!/usr/bin/env bash
# Leállítja és felszabadítja a VM-eket (nincs számítási díj). A statikus IP és a DNS-név megmarad.
set -euo pipefail
export PATH="$PATH:/c/Program Files/Microsoft SDKs/Azure/CLI2/wbin"
az vm deallocate -g rg-swarm-projekt --ids $(az vm list -g rg-swarm-projekt --query "[].id" -o tsv) -o none
az vm list -g rg-swarm-projekt -d --query "[].{nev:name, allapot:powerState}" -o table
