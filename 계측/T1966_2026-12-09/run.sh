#!/bin/bash
# 쓰기: run.sh <이름> <시드> <포트띠> [env ...]
N=$1; S=$2; PB=$3; shift 3
H=/home/user/bg/계측/T1927_2026-12-08; H2=/home/user/bg/계측/T1948_2026-12-09
mkdir -p /tmp/t1966/$N; cd /home/user/wt1966
env "$@" TMPDIR=/tmp/t1966/$N T577_PORT_BASE=$PB NODE_OPTIONS="--require $H/t1927-hook.cjs --require $H2/t1948-hook.cjs --require $H/t1901-bdt.cjs --require $H2/t1948-obs.cjs" \
  node scripts/server-baseline-check.js --make /tmp/t1966/$N.json --days 400 --seeds $S --vclock > /tmp/t1966/$N.out 2>&1
echo "RC=$?" >> /tmp/t1966/$N.out
