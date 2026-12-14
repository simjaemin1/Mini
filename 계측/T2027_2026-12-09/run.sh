#!/bin/bash
# T2027 판틀 — dry 정본 견주기 · bash run.sh <이름> <plan> [env ...]
a=$1; plan=$2; shift 2; R=/tmp/t2027
cd /home/user/bg; mkdir -p $R/$a
env "$@" TMPDIR=$R/$a node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --plan $plan --par 1 --vclock > $R/$a.out 2>&1
echo "rc=$?" >> $R/$a.out
