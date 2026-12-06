#!/bin/bash
# T1765 — 그림자 판(세계 무변 · T1765_PARTS=1) · ⓡ + marg + MOD 800날 · 판은 /tmp/t1765
#   bash run.sh <시드>
cd /home/user/Mini; D=/tmp/t1765; H=/home/user/Mini/계측/T1765_2026-12-07; C=/tmp/t1759; s=$1; n=parts-$s
F="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1"; RR="T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1"
env $F $RR T1753_K_NOW=marg T1760_MOD_IN_K=1 T1765_PARTS=1 LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json node --max-old-space-size=5000 -r $H/t1719-observe.cjs scripts/t17-metrics.js 800 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc
