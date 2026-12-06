#!/bin/bash
# T1745 — 부팅에서 켠 800날 판(랩 t17-metrics) · 팔 ⓕ / ⓡ × 흔듦. 판은 /tmp/t1745 에.
#   bash run.sh <팔 f|r> <흔듦 base|r02|r01|r005|sh|s2|p40|pbig> <시드>
#   ⓕ = T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1 · ⓡ = ⓕ + T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1
#   흔듦: r → T1745_R · 부팅 곳간 반 / 두 배 → T1745_SEED_DAYS 27.5 / 110(바탕 55) · 부팅 사람 → T577_CAND_SEEDPOP 40 / 뜬 세계 날 800 마을 평균(1020: 6,760/51 → 133 · 7: 6,414/51 → 126)
#   관측기 = S9 t1719-observe.cjs 사본 + 땔감 충당 칸 하나
cd ${WT:-/home/user/Mini}; D=/tmp/t1745; H=/home/user/Mini/계측/T1745_2026-12-07
a=$1; k=$2; s=$3
F="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1"; [ $a = r ] && F="$F T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1"
case $k in base) X="";; r02) X="T1745_R=0.02";; r01) X="T1745_R=0.01";; r005) X="T1745_R=0.005";; sh) X="T1745_SEED_DAYS=27.5";; s2) X="T1745_SEED_DAYS=110";; p40) X="T577_CAND_SEEDPOP=40";; pbig) [ $s = 1020 ] && X="T577_CAND_SEEDPOP=133" || X="T577_CAND_SEEDPOP=126";;
esac
if [ $k = fp200 ]; then   # 끔 = 종전: ⓡ 200날 세계 지문(관측기 없이) · TAG=old|new · 옛 코드는 WT=/tmp/old1745
  env $F T1420_EQ=1 T1420_FP=$D/fp200-$TAG-$s.json LAB_SEEDCACHE=$D/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js 200 $s > $D/fp200-$TAG-$s.log 2>&1; echo $? > $D/fp200-$TAG-$s.rc; exit; fi
n=$a-$k-$s; C=$D/seedcache-$s.json; case $k in p40|pbig) C=$D/seedcache-$s-$k.json;; esac   # 시딩 집 칸은 부팅 사람 수를 따른다 — 사람 팔은 캐시를 따로
env $F $X LAB_SEEDCACHE=$C T1719_OBS_OUT=$D/$n.obs.json T17_JSON=$D/$n.t17.json \
  node --max-old-space-size=5000 -r $H/t1719-observe.cjs scripts/t17-metrics.js 800 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc
