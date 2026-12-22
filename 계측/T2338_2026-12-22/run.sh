#!/bin/bash
# T2338 판 하나 — bash run.sh <이름> <자 js> <세계 db> <날> [자 인자…] (제 그물 이름공간 · 포트 안 겹침)
D=$(cd "$(dirname "$0")" && pwd); N=$1; J=$2; B=$3; DAY=$4; shift 4; O=${OUT:-/home/user/w/out}; mkdir -p $O
LIB_PORT_DIR=/tmp/lp-$N unshare -n bash -c "python3 $D/loup.py && node $D/$J --base $B --day $DAY --out $O/$N.json $*" > $O/$N.log 2>&1; echo "EXIT $?" >> $O/$N.log
