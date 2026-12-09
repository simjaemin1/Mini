#!/bin/bash
# srun.sh <tag> <portbase> <seed> -- [env...]  서버 부팅 400날 새 정본(seen) 견주기 + lab46(되사 감) + srv41(석기 몫) + srv31(㉳) + t1901(도적)
TAG=$1; PB=$2; SEED=$3; shift 3; [ "$1" == "--" ] && shift
cd /home/user/Mini; s=$(date +%s); D=/home/user/t1950
env OBS25_ROOT=/home/user/Mini SRV41_OUT=$D/$TAG.srv LAB46_OUT=$D/$TAG.e T1931_LOG=$D/$TAG.fert.json T577_PORT_BASE=$PB NODE_OPTIONS="--require /home/user/t1946/lab46.cjs --require /home/user/t1941/srv41.cjs --require /home/user/t1931/srv31.cjs --require $D/t1901-bdt.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-08_seen.json --vclock --plan $SEED:400 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
