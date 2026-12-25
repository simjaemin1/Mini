#!/bin/bash
# lane.sh <이름> <트리> <e2e 인자…> — 그물 이름공간 하나에서 first30 한 판
N=$1; T=$2; shift 2; W=/home/user/t80
mkdir -p $W/ports-$N
export LIB_PORT_DIR=$W/ports-$N T2360_SHORT=${T2360_SHORT-1}
cd $T && exec unshare -n bash -c 'python3 /home/user/Mini/계측/T2371_2026-12-24/loup.py; exec node scripts/e2e-first30.js "$@"' _ "$@" --out $W/$N > $W/$N.log 2>&1
