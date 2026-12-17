#!/bin/bash
# $1 arm, then env assignments...
a=$1; shift
cd /home/user/bg; mkdir -p /tmp/t2003/$a
env "$@" TMPDIR=/tmp/t2003/$a T2003_OBS=/tmp/t2003/$a/obs NODE_OPTIONS="--require /home/user/bg/scripts/t2003-flee-obs.cjs --require /home/user/bg/계측/T2003_2026-12-09/t1857-fake.cjs" \
  node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_road.json --plan 1020:400,7:400,42:400 --par 1 --vclock > /tmp/t2003/$a.out 2>&1
echo "rc=$?" >> /tmp/t2003/$a.out
