#!/bin/bash
N=$1; S=$2; PB=$3; shift 3
H=/home/user/bg/계측/T1927_2026-12-08; H2=/home/user/bg/계측/T1948_2026-12-09; H4=/home/user/bg/계측/T1975_2026-12-09
mkdir -p /tmp/t1978/$N; cd /home/user/bg
env "$@" TMPDIR=/tmp/t1978/$N T577_PORT_BASE=$PB NODE_OPTIONS="--require $H/t1927-hook.cjs --require $H2/t1948-hook.cjs --require $H4/t1975-hook.cjs --require $H/t1901-bdt.cjs --require $H2/t1948-obs.cjs --require $H4/t1975-obs.cjs" \
  node scripts/server-baseline-check.js --make /tmp/t1978/$N.json --days 400 --seeds $S --vclock > /tmp/t1978/$N.out 2>&1
echo "RC=$?" >> /tmp/t1978/$N.out
