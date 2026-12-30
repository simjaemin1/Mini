#!/bin/bash
# T2468 — bash run68.sh <m-철.json> <나갈 jsonl> 이름=<70-lobby.js> … (조각 넷 나란히)
D=$(cd "$(dirname "$0")" && pwd); M=$1; O=$2; shift 2
for i in 0 1 2 3; do node "$D/sim68.js" --part $i/4 "$M" "$@" > "$O.$i" 2> "$O.$i.err" & done; wait; cat "$O".[0-3] > "$O"; cat "$O".*.err; rm -f "$O".[0-3] "$O".*.err
