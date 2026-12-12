#!/bin/bash
# srun.sh <tag> <portbase> <seed> -- [env...]  land1140 워크트리 서버 400날 + obs21 + obs53(온 마을) [+ leg53 맨 앞]
TAG=$1; PB=$2; SEED=$3; shift 3; [ "$1" == "--" ] && shift
R=/home/user/t2053/L; cd $R; s=$(date +%s); D=/home/user/t2053
PRE=""; [ -n "$LEG" ] && PRE="--require /home/user/t2053/leg53.cjs"
env T1815_FORGE_FIRE_ONCE=0 OBS25_ROOT=$R OBS21_OUT=$D/$TAG.o21 OBS49_OUT=$D/$TAG.o53 OBS49_V='*' T577_PORT_BASE=$PB NODE_OPTIONS="$PRE --require /home/user/t2021/obs21.cjs --require /home/user/t2053/obs53.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --vclock --plan $SEED:400 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
d=$(grep -o "/tmp/sbc-[A-Za-z0-9]*" $D/$TAG.txt | head -1); mkdir -p $D/sbc/$TAG && cp $d/*.json $D/sbc/$TAG/ 2>/dev/null; grep "긴급 소집\|전쟁 day" $d/*.log | grep -v "선포 0\[" > $D/$TAG.war 2>/dev/null
rm -rf "$d"
