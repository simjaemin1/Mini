#!/bin/bash
# srun.sh <tag> <portbase> <seed> -- [env...]  T1985 가지(/home/user/Mini) 서버 부팅 400날 + lab46 · srv64 (+ T1857 가짜 일 · env 로)
TAG=$1; PB=$2; SEED=$3; shift 3; [ "$1" == "--" ] && shift
R=/home/user/Mini; cd $R; s=$(date +%s); D=/home/user/t2021
env T1815_FORGE_FIRE_ONCE=0 OBS25_ROOT=$R SRV41_OUT=$D/$TAG.srv OBS21_OUT=$D/$TAG.o21 LAB46_OUT=$D/$TAG.e T1857_LOG=$D/$TAG.fake T577_PORT_BASE=$PB NODE_OPTIONS="--require /home/user/t1976/lab76.cjs --require /home/user/t1995/srv95.cjs --require /home/user/t2021/obs21.cjs --require /home/user/Mini/계측/T1857_2026-12-07/t1857-fake.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_famine.json --vclock --plan $SEED:400 > $D/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > $D/$TAG.done
