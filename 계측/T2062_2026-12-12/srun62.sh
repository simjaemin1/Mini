#!/bin/bash
# T2062 판: srun62.sh <tag> <portbase> <seed> [env...]  — t2062 나무(main 55f5efc21 + 손잡이) · rx62(맨 앞) + obs59 [+ T1857 가짜 일 = env T1857_FAKE 있으면]
TAG=$1; PB=$2; SEED=$3; shift 3
D=/home/user/t2062w/out; R=/home/user/t2062; W=/home/user/t2062w; mkdir -p $D; cd $R; s=$(date +%s)
NO="--require $W/rx62.cjs --require $W/obs59.cjs --require $W/t1857-fake.cjs"
env T1815_FORGE_FIRE_ONCE=0 OBS25_ROOT=$R OBS49_OUT=$D/$TAG.o59 OBS49_V='*' T2062_RX_OUT=$D/$TAG.rx T1857_LOG=$D/$TAG.fake T577_PORT_BASE=$PB NODE_OPTIONS="$NO" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_bandit.json --vclock --plan $SEED:400 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
d=$(grep -o "/tmp/sbc-[A-Za-z0-9]*" $D/$TAG.txt | head -1); mkdir -p $D/sbc/$TAG && cp $d/*.json $D/sbc/$TAG/ 2>/dev/null; rm -rf "$d"
