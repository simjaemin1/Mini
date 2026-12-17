#!/bin/bash
# srun.sh <tag> <portbase> <seed> -- [env...]  S16 0912e7bfe worktree(T1929_FAMINE_MF 켬 기본) 서버 부팅 400날 + lab46 · srv41 · srv31
TAG=$1; PB=$2; SEED=$3; shift 3; [ "$1" == "--" ] && shift
R=/home/user/wt1953; cd $R; s=$(date +%s); D=/home/user/t1953
env OBS25_ROOT=$R SRV41_OUT=$D/$TAG.srv LAB46_OUT=$D/$TAG.e T1931_LOG=$D/$TAG.fert.json T577_PORT_BASE=$PB NODE_OPTIONS="--require /home/user/t1946/lab46.cjs --require /home/user/t1941/srv41.cjs --require /home/user/t1931/srv31.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-08_seen.json --vclock --plan $SEED:400 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
