#!/bin/bash
# T1803 — (T1798 판틀 사본) T1641(떠남 · 출생 한 몫)을 저울 켠 판틀(ⓡ)에. 판은 /tmp/t1798. 관찰기 = t1798-observe.cjs(T1641 팔만 랩 걷기 호스트 `T1798_WALK=1`).
#   bash run.sh s <팔> <시드>     ⓡ 뜬 세계(날 800 저장본) 365날 · 팔 = off | k2 | L | Lk2 | LkP(T1641 + ⓚ₂ + T1798_P=margx)
#   bash run.sh b <팔> <시드>     ⓕ 부팅 800날 · 팔 = k2 | L
#   TAG=<이름> [WT=<옛 트리>] bash run.sh fp200 <시드>   ⓡ 200날 끔 지문
cd ${WT:-/home/user/Mini}; D=/tmp/t1803; H=/home/user/Mini/계측/T1798_2026-12-07; H3=/home/user/Mini/계측/T1803_2026-12-07; C=/tmp/t1759
F="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1"; RR="T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1"
K2="T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1"; L="T1641_LEAVE_MBMC=1 T1798_WALK=1"
arm() { case $1 in off) echo "";; k2) echo "$K2";; L) echo "$L";; Lk2) echo "$L $K2";; LkP) echo "$L $K2 T1798_P=margx";; Bk2) echo "T1641_LEAVE_MBMC=B T1798_WALK=1 $K2";; BkP) echo "T1641_LEAVE_MBMC=B T1798_WALK=1 $K2 T1798_P=margx";; esac; }
save() { case $1 in 1020) echo /tmp/t1735/lab-hanbando-1020-d800.v8.gz;; 505) echo /tmp/t1759/lab-hanbando-505-d800.v8.gz;; esac; }
OBS="-r $H3/t1803-observe.cjs"
case $1 in
fp200) s=$2; env $F $RR T1420_EQ=1 T1420_FP=$D/fp200-$TAG-$s.json LAB_SEEDCACHE=$C/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js 200 $s > $D/fp200-$TAG-$s.log 2>&1; echo $? > $D/fp200-$TAG-$s.rc ;;
s) a=$2; s=$3; n=s-$a-$s
  env $F $RR $(arm $a) T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=$(save $s) LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json node --max-old-space-size=6000 $OBS scripts/t17-metrics.js 365 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc ;;
b) a=$2; s=$3; n=b-$a-$s
  env $F $(arm $a) LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json node --max-old-space-size=5000 $OBS scripts/t17-metrics.js 800 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc ;;
esac
echo "$(date +%H:%M) $*" >> $D/done.txt
# 덧붙임: bash run.sh r <시드> [<저장 날>]   ⓡ 끔 부팅(관찰기) · 저장 날을 주면 그날까지만 돌고 T1420_SAVE_AT 로 떠 $D/save/ 에
case $1 in
r) s=$2; if [ -n "$3" ]; then mkdir -p $D/save; env $F $RR T1420_EQ=1 T1420_SAVE_AT=$3 T1420_SAVE_DIR=$D/save LAB_SEEDCACHE=$C/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js $3 $s > $D/save-$s.log 2>&1; echo $? > $D/save-$s.rc
   else env $F $RR LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/r-off-$s.obs.json node --max-old-space-size=5000 -r $H/t1798-observe.cjs scripts/t17-metrics.js 800 $s > $D/r-off-$s.log 2>&1; echo $? > $D/r-off-$s.rc; fi
   echo "$(date +%H:%M) $*" >> $D/done.txt ;;
esac
