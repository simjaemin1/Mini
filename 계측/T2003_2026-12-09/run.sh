#!/bin/bash
# $1 = arm name, $2 = T2003_FLEE_WALK value, $3 = plan
a=$1; v=$2; plan=${3:-7:372}
cd /home/user/bg
mkdir -p /tmp/t2003/$a
TMPDIR=/tmp/t2003/$a T2003_FLEE_WALK=$v T2003_OBS=/tmp/t2003/$a/obs NODE_OPTIONS="--require /home/user/bg/scripts/t2003-flee-obs.cjs" \
  node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_road.json --plan $plan --par 1 --vclock > /tmp/t2003/$a.out 2>&1
echo "rc=$?" >> /tmp/t2003/$a.out
