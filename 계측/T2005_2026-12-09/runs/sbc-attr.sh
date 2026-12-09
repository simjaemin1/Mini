#!/bin/bash
# sbc.sh <arm> <port> [env...]  — 서버 기준선 1020:400 견주기 한 팔
a=$1; p=$2; shift 2
cd /home/user/Mini
env "$@" T577_PORT_BASE=$p OBS92_OUT=/home/user/t2005/$a.obs.json OBS92_ROOT=/home/user/Mini NODE_OPTIONS="--require /home/user/t2005/attr.cjs --require /home/user/t2005/obs92.cjs" \
  node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_road.json --vclock --plan 1020:400 > /home/user/t2005/$a.log 2>&1
echo "EXIT $?" >> /home/user/t2005/$a.log
