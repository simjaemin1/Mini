#!/bin/bash
# T2151 덧 판: srun151.sh <tag> <seed> <days> <portbase> [env...] — 나무 /home/user/Mini · 가상 시계 · 끊지 않음 · obs151 · 판 DB 는 /dev/shm
TAG=$1; SEED=$2; DAYS=$3; PB=$4; shift 4
D=/home/user/t2151/out; R=/home/user/Mini; mkdir -p $D /dev/shm/t2151sbc; cd $R
git rev-parse --short=9 HEAD > $D/$TAG.head
s=$(date +%s)
env TMPDIR=/dev/shm/t2151sbc T2151_OUT=$D/$TAG.o151.json T577_PORT_BASE=$PB NODE_OPTIONS="--require /home/user/t2151/obs151.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_bandit.json --vclock --plan $SEED:$DAYS --par 1 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
d=$(grep -o "/[a-z/]*sbc-[A-Za-z0-9]*" $D/$TAG.txt | head -1); mkdir -p $D/sbc/$TAG && cp $d/*.json $D/sbc/$TAG/ 2>/dev/null; gzip -9 $D/sbc/$TAG/*.t740.json 2>/dev/null; rm -rf "$d"
