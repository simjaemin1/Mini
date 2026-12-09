#!/bin/bash
# srun.sh <tag> <portbase> -- [env...]  서버 1020:400 land1117 정본 견주기 + obs25 + srv31(바닥) + srv41(석기 몫 · ㉴)
TAG=$1; PB=$2; shift 2; [ "$1" == "--" ] && shift
cd /home/user/Mini; s=$(date +%s); D=/home/user/t1941
env OBS25_ROOT=/home/user/Mini SRV41_OUT=$D/$TAG.srv T1931_LOG=$D/$TAG.fert.json OBS25_OUT=$D/$TAG.obs.json T577_PORT_BASE=$PB NODE_OPTIONS="--require $D/srv41.cjs --require /home/user/t1925/obs25.cjs --require /home/user/t1931/srv31.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-08_land1117.json --vclock --plan 1020:400 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
