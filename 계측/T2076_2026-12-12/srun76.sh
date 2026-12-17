#!/bin/bash
# T2076 판: srun76.sh <tag> <seed> <portbase> [env...] — S1 가지 나무 5f84e412d(/home/user/t2062 를 그 해시로 뗌) · 1020:400 · obs67(맨 앞)
TAG=$1; SEED=$2; PB=$3; shift 3
D=/home/user/t2067w/out76; R=/home/user/t2062; mkdir -p $D; cd $R
[ "$(git rev-parse --short=9 HEAD)" = 5f84e412d ] && [ "$(git diff -- sim server | md5sum)" = "$(md5sum < /home/user/t2067w/t2076-tree.diff)" ] || { echo "나무가 5f84e412d+T2076 아님" > $D/$TAG.txt; exit 9; }
s=$(date +%s)
env T1815_FORGE_FIRE_ONCE=0 OBS25_ROOT=$R T2076_OUT=$D/$TAG.o76 T577_PORT_BASE=$PB NODE_OPTIONS="--require /home/user/t2067w/obs76.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_bandit.json --vclock --plan $SEED:400 --par 1 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
d=$(grep -o "/tmp/sbc-[A-Za-z0-9]*" $D/$TAG.txt | head -1); mkdir -p $D/sbc/$TAG && cp $d/*.json $D/sbc/$TAG/ 2>/dev/null; rm -rf "$d"
