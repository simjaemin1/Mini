#!/bin/bash
# T2084 판: srun84.sh <tag> <seed> <portbase> [env...] — 시험 나무 /home/user/t2062(5f84e412d + t2076-tree.diff · 손잡이 안 주면 정본) · 400날 · obs84(연장 장부) + T1946 lab46(되사 감 · T1946_KEEP=1 = ㉵)
TAG=$1; SEED=$2; PB=$3; shift 3
D=/home/user/t2084/out; R=/home/user/t2062; mkdir -p $D; cd $R
[ "$(git rev-parse --short=9 HEAD)" = 5f84e412d ] && [ "$(git diff -- sim server | md5sum)" = "$(md5sum < /home/user/t2067w/t2076-tree.diff)" ] || { echo "나무 다름" > $D/$TAG.txt; exit 9; }
s=$(date +%s)
env T1815_FORGE_FIRE_ONCE=0 OBS25_ROOT=$R T2084_OUT=$D/$TAG.o84 LAB46_OUT=$D/$TAG.e T577_PORT_BASE=$PB NODE_OPTIONS="--require /home/user/t2084/obs84.cjs --require /home/user/t2084/lab46.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_bandit.json --vclock --plan $SEED:400 --par 1 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
d=$(grep -o "/tmp/sbc-[A-Za-z0-9]*" $D/$TAG.txt | head -1); mkdir -p $D/sbc/$TAG && cp $d/*.json $D/sbc/$TAG/ 2>/dev/null; rm -rf "$d"
