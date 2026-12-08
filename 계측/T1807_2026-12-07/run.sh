#!/bin/bash
# T1807 — 겨울 들머리 뜬 세계(T1803 저장본)에 끔 · ⓚ₂ · Ⓑ · Ⓑ + ⓚ₂ · 475날. 판은 /tmp/t1807. Ⓑ 팔은 버릴 합친 트리(WT=/tmp/t1807-mg)에서.
#   bash run.sh s <팔> <시드>      팔 = off | k2 | B | Bk2   (ⓡ + 팔 · T1803 관찰기 · Ⓑ 팔만 랩 걷기 호스트)
#   TAG=<이름> bash run.sh fp200 <시드> · bash run.sh chkL 1020   (합침 검산: 끔 지문 · `=1` ⓕ 부팅 줄 — T1798 관찰기)
#   CAP=<표적 json> bash run.sh cap <T1803 팔> <시드>   (덧붙임: 버릴 트리의 _capOf 훅으로 큰 떠남 날 일꾼 뺀 칸 · t1807-cap.cjs)
cd ${WT:-/home/user/Mini}; D=/tmp/t1807; H8=/home/user/Mini/계측/T1798_2026-12-07; H3=/home/user/Mini/계측/T1803_2026-12-07; H7=/home/user/Mini/계측/T1807_2026-12-07; C=/tmp/t1759; W=/mnt/project-files/worlds/T1803
F="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1"; RR="T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1"
K2="T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1"
arm() { case $1 in off) echo "";; k2) echo "$K2";; B) echo "T1641_LEAVE_MBMC=B T1798_WALK=1";; Bk2) echo "T1641_LEAVE_MBMC=B T1798_WALK=1 $K2";; Lk2) echo "T1641_LEAVE_MBMC=1 T1798_WALK=1 $K2";; LkP) echo "T1641_LEAVE_MBMC=1 T1798_WALK=1 $K2 T1798_P=margx";; esac; }
save() { case $1 in 1020) echo $W/lab-hanbando-1020-d325.v8.gz;; 505) echo $W/lab-hanbando-505-d265.v8.gz;; esac; }
case $1 in
fp200) s=$2; env $F $RR T1420_EQ=1 T1420_FP=$D/fp200-$TAG-$s.json LAB_SEEDCACHE=$C/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js 200 $s > $D/fp200-$TAG-$s.log 2>&1; echo $? > $D/fp200-$TAG-$s.rc ;;
chkL) s=$2; env $F T1641_LEAVE_MBMC=1 T1798_WALK=1 LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/chkL-$s.obs.json node --max-old-space-size=5000 -r $H8/t1798-observe.cjs scripts/t17-metrics.js 800 $s > $D/chkL-$s.log 2>&1; echo $? > $D/chkL-$s.rc ;;
s) a=$2; s=$3; n=s-$a-$s
  env $F $RR $(arm $a) T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=$(save $s) LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json node --max-old-space-size=6000 -r $H3/t1803-observe.cjs scripts/t17-metrics.js 475 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc ;;
cap) a=$2; s=$3; X=""; [ "$a" = Bk2 ] && X="T1641_LEAVE_MBMC=B T1798_WALK=1 $K2"; [ -z "$X" ] && X=$(arm $a)
  env $F $X T1807_CAP=$CAP T1807_CAP_OUT=$D/cap-$a-$s.json LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/cap-$a-$s.obs.json node --max-old-space-size=5000 -r $H3/t1803-observe.cjs -r $H7/t1807-cap.cjs scripts/t17-metrics.js 800 $s > $D/cap-$a-$s.log 2>&1; echo $? > $D/cap-$a-$s.rc ;;
esac
echo "$(date +%H:%M) $*" >> $D/done.txt
