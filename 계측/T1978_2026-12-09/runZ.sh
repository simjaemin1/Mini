#!/bin/bash
# 쓰기: run.sh <이름> <시드> <포트띠> <날> <트리> [env ...]
N=$1; S=$2; PB=$3; DAYS=$4; TREE=$5; shift 5
H=/home/user/bg/계측/T1927_2026-12-08; H2=/home/user/bg/계측/T1948_2026-12-09; H3=/home/user/bg/계측/T1971_2026-12-09
mkdir -p /tmp/t1978z/$N; cd $TREE
env "$@" TMPDIR=/tmp/t1978z/$N T577_PORT_BASE=$PB NODE_OPTIONS="--require $H/t1927-hook.cjs --require $H2/t1948-hook.cjs --require $H/t1901-bdt.cjs --require $H2/t1948-obs.cjs --require $H3/t1971-obs.cjs --require /home/user/bg/scripts/t1805-obs.cjs" \
  node scripts/server-baseline-check.js --make /tmp/t1978z/$N.json --days $DAYS --seeds $S --vclock > /tmp/t1978z/$N.out 2>&1
echo "RC=$?" >> /tmp/t1978z/$N.out
