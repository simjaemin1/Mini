#!/bin/bash
# srun.sh <tag> <portbase> <seed> -- [env...]  시험 합침 트리(/home/user/t2034/try) 서버 400날 + o21
TAG=$1; PB=$2; SEED=$3; shift 3; [ "$1" == "--" ] && shift
R=/home/user/t2034/try; cd $R; s=$(date +%s); D=/home/user/t2034
env T1815_FORGE_FIRE_ONCE=0 OBS25_ROOT=$R OBS21_OUT=$D/$TAG.o21 SRV41_OUT=$D/$TAG.srv T1857_LOG=$D/$TAG.fake T577_PORT_BASE=$PB NODE_OPTIONS="--require /home/user/t1995/srv95.cjs --require /home/user/t2021/obs21.cjs --require /home/user/Mini/계측/T1857_2026-12-07/t1857-fake.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --vclock --plan $SEED:400 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
d=$(grep -o "/tmp/sbc-[A-Za-z0-9]*" $D/$TAG.txt | head -1); mkdir -p $D/sbc/$TAG && cp $d/*.json $D/sbc/$TAG/ 2>/dev/null
