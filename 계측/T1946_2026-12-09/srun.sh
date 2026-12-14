#!/bin/bash
# srun.sh <tag> <portbase> -- [env...]  서버 1020:400 새 정본(seen) 견주기 + lab46(되사 감) + srv41(석기 몫)
TAG=$1; PB=$2; shift 2; [ "$1" == "--" ] && shift
cd /home/user/Mini; s=$(date +%s); D=/home/user/t1946
env OBS25_ROOT=/home/user/Mini SRV41_OUT=$D/$TAG.srv LAB46_OUT=$D/$TAG.e T577_PORT_BASE=$PB NODE_OPTIONS="--require $D/lab46.cjs --require /home/user/t1941/srv41.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-08_seen.json --vclock --plan 1020:400 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
