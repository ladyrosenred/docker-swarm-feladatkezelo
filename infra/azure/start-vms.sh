#!/usr/bin/env bash
set -euo pipefail
export PATH="$PATH:/c/Program Files/Microsoft SDKs/Azure/CLI2/wbin"
az vm start -g rg-swarm-projekt --ids $(az vm list -g rg-swarm-projekt --query "[].id" -o tsv) -o none
az vm list -g rg-swarm-projekt -d --query "[].{nev:name, allapot:powerState}" -o table
