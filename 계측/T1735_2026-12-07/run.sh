#!/bin/bash
# T1735 — 날 800 뜬 ⓕ 세계에 ⓝ · ⓠ · ⓡ 를 켜 날 1,600 까지(랩 · 제품 무변). 판은 /tmp/t1735 에.
#  ① 뜨기 = 대조의 "끊지 않은 판": ⓕ 1,200날 · 날 800 저장 · 지문 날 801 ~ 1200 (탐침 없이)
#     bash run.sh save <시드>
#  ② 되살려 이어 800날(날 801 ~ 1600) · 탐침(T1725) + 관측기(S9 T1719/T1733 사본) · 지문 날 801 ~ 1200
#     bash run.sh arm <f|n|q|r> <시드>
#  ⓕ = 내 T1725 끔 판틀 그대로(T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1)
#  ⓝ = ⓕ + T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 · ⓠ = ⓕ + T1725_WOOD_NEED=1 · ⓡ = ⓝ + ⓠ
cd /home/user/Mini; D=/tmp/t1735; H=계측/T1735_2026-12-07
F="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1"
N="T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1"; Q="T1725_WOOD_NEED=1"
case $1 in
save) s=$2; env $F T1420_EQ=1 T1420_SAVE_AT=800 T1420_SAVE_DIR=$D T1420_FP=$D/fp-save-$s.json T1420_FP_FROM=801 T1420_FP_TO=1200 T1420_OBS=$D/obs-save-$s.json T17_JSON=$D/save-$s.t17.json \
   node --max-old-space-size=6000 scripts/t17-metrics.js 1200 $s > $D/save-$s.log 2>&1; echo $? > $D/save-$s.rc ;;
arm) a=$2; s=$3; case $a in f) X="";; n) X="$N";; q) X="$Q";; r) X="$N $Q";; esac
   env $F $X PR_NOLEGS=1 PR_OUT=$D/$a-$s.raw.json T1719_OBS_OUT=$D/$a-$s.obs.json T1420_EQ=1 T1420_LOAD=$D/lab-hanbando-$s-d800.v8.gz T1420_FP=$D/fp-$a-$s.json T1420_FP_FROM=801 T1420_FP_TO=1200 T1420_OBS=$D/obs-$a-$s.json T17_JSON=$D/$a-$s.t17.json \
   node --max-old-space-size=7000 -r ./$H/t1719-observe.cjs -r ./계측/T1725_2026-12-06/probe.js scripts/t17-metrics.js 800 $s > $D/$a-$s.log 2>&1; echo $? > $D/$a-$s.rc ;;
esac
# ③ 대조 마무리 — 탐침 · 관측기 없이 되살려 400날(지문 날 801 ~ 1200 · 날 801 칸별 지문): bash run.sh pure <시드>
if [ "$1" = pure ]; then s=$2; env $F T1420_EQ=1 T1420_LOAD=$D/lab-hanbando-$s-d800.v8.gz T1420_FP=$D/fp-pure-$s.json T1420_FP_FROM=801 T1420_FP_TO=1200 T1420_FPKEYS=801 \
   node --max-old-space-size=6000 scripts/t17-metrics.js 400 $s > $D/pure-$s.log 2>&1; echo $? > $D/pure-$s.rc; fi
