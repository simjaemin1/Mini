#!/bin/bash
# sbc2.sh <arm> <seed> <port> [env...] — dry 정본 견주기 한 시드 400날
a=$1; s=$2; p=$3; shift 3
cd /home/user/Mini
env "$@" T577_PORT_BASE=$p OBS92_OUT=/home/user/t2005/$a.obs.json OBS92_ROOT=/home/user/Mini NODE_OPTIONS="--require /home/user/t2005/obs92.cjs" \
  node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --vclock --plan $s:400 > /home/user/t2005/$a.log 2>&1
echo "EXIT $?" >> /home/user/t2005/$a.log
