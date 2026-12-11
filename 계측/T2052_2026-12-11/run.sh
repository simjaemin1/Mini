#!/bin/bash
# T2052 판틀 — bandit 정본 견주기 + T1626 관찰기 · bash run.sh <0|2> <시드> [날=400]  (env 는 T1626 판틀/긴판-srv.sh 의 `T1625_KNOWN_WORLD=$ARM` 그대로)
ARM=$1; SEED=$2; DAYS=${3:-400}; R=/tmp/t2052; N=a$ARM-$SEED-$DAYS
cd /home/user/bg; mkdir -p $R/$N
[ "$ARM" != 0 ] && export T1625_KNOWN_WORLD=$ARM
export T1625_OBS_OUT=$R/$N.obs.json NODE_OPTIONS="--max-old-space-size=4096 --require /home/user/bg/scripts/t1626-long-observe.cjs"
TMPDIR=$R/$N node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_bandit.json --plan $SEED:$DAYS --par 1 --vclock > $R/$N.out 2>&1
echo "rc=$?" >> $R/$N.out
