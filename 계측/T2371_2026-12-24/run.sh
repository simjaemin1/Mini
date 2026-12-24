#!/bin/bash
# T2371 낚시만 판 — 쓰는 법: bash run.sh <이름> <cfg> [biteprobe 인자 …] (그물 이름공간 안 · 상자를 홀로)
set -u
D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); cd "$ROOT"
O=/home/user/t2371/$1; mkdir -p "$O"; C=$2; shift 2
unshare -n bash -c "python3 $D/loup.py && node $D/biteprobe.js --base none --cfg $C --out $O $*" > "$O/stdout.log" 2>&1
echo "EXIT $?" > "$O/done"
