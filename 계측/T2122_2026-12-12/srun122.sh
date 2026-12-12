#!/bin/bash
# T2122 판: srun122.sh <tag> <seed> <days> <portbase> [env...] — 나무 /home/user/Mini @ 8912e3128 이후(sim · server 깨끗) · 가상 시계 · 끊지 않음 · obs94
TAG=$1; SEED=$2; DAYS=$3; PB=$4; shift 4
D=/home/user/t2122/out; R=/home/user/Mini; mkdir -p $D; cd $R
[ -z "$(git status --porcelain -- sim server)" ] || { echo "나무 더러움" > $D/$TAG.txt; exit 9; }
git rev-parse --short=9 HEAD > $D/$TAG.head
s=$(date +%s)
env T1815_FORGE_FIRE_ONCE=0 OBS25_ROOT=$R T2087_OUT=$D/$TAG.o109 T577_PORT_BASE=$PB NODE_OPTIONS="--require /home/user/t2109/obs109.cjs $T2109_HOOK" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_bandit.json --vclock --plan $SEED:$DAYS --par 1 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
d=$(grep -o "/tmp/sbc-[A-Za-z0-9]*" $D/$TAG.txt | head -1); mkdir -p $D/sbc/$TAG && cp $d/*.json $D/sbc/$TAG/ 2>/dev/null; rm -rf "$d"
