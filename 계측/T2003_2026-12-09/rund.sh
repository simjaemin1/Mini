#!/bin/bash
a=$1; plan=$2; shift 2
cd /home/user/bg; mkdir -p /tmp/t2003/$a
env "$@" TMPDIR=/tmp/t2003/$a T2003_OBS=/tmp/t2003/$a/obs NODE_OPTIONS="--require /home/user/bg/scripts/t2003-flee-obs.cjs" \
  node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --plan $plan --par 1 --vclock > /tmp/t2003/$a.out 2>&1
echo "rc=$?" >> /tmp/t2003/$a.out
