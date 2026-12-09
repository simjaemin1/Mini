#!/bin/bash
# T1748 — ⓡ 부팅에서 켬 · r 0.04 · 800날 · K 늦음 흔듦(T1748_K_LAG). 판은 /tmp/t1748.
#   bash run.sh <늦음 1|0.5|0.2|0> <시드>      · 끔 = 종전: TAG=<이름> [WT=<옛 트리>] [LAGENV="T1748_K_LAG=1"] bash run.sh fp200 <시드>
#   ⓡ = T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1 T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1
#   관측기 = T1745 사본 + K 날값 세 칸(`t1748Last`)
cd ${WT:-/home/user/Mini}; D=/tmp/t1748; H=/home/user/Mini/계측/T1748_2026-12-07
F="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1 T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1"
if [ $1 = fp200 ]; then s=$2; env $F $LAGENV T1420_EQ=1 T1420_FP=$D/fp200-$TAG-$s.json LAB_SEEDCACHE=$D/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js 200 $s > $D/fp200-$TAG-$s.log 2>&1; echo $? > $D/fp200-$TAG-$s.rc; exit; fi
l=$1; s=$2; n=r-lag$l-$s
env $F T1748_K_LAG=$l LAB_SEEDCACHE=$D/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json T17_JSON=$D/$n.t17.json \
  node --max-old-space-size=5000 -r $H/t1719-observe.cjs scripts/t17-metrics.js 800 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc
