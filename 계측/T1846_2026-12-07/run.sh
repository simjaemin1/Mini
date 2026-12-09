#!/bin/bash
# T1846 (T1839 판틀 그대로) — T1826 판틀 그대로(걷은 가지 /tmp/wt1846b = 가지 머리 + T1823 probe.diff) · fpa = fp200 + 팔 env
#   bash run.sh s <팔> <시드>   겨울 들머리 저장본(T1803) 475날 · 팔 = base | p4(BP4) | p1(BP1 · 이 카드) | p4h(BP4 + 날 수 손잡이 HK — 표가 H 를 고르면)
#   bash run.sh b <팔> <시드>   ⓕ 부팅 800날(ⓕ 바탕 · T1803 의 b 판틀) · 같은 팔
#   TAG=<이름> bash run.sh fp200 <시드>   (F + RR 바탕 · 손잡이 끔 팔)
#   TAG=<이름> bash run.sh fp0 <시드>     (env 없음 · 참 끔)
cd ${WT:-/tmp/wt1846b}; D=/tmp/t1846r; H=/home/user/Mini/계측/T1816_2026-12-07; C=/tmp/t1759; W=/mnt/project-files/worlds/T1803
F="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1"; RR="T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1"
BK="T1641_LEAVE_MBMC=B T1798_WALK=1 T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1"
arm() { case $1 in base) echo "$BK";; p4) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=BP4}";; p1) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=BP1}";; ga) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=Bi0} T1808_Q=share";; na) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=Bi0} T1808_Q=meal";; la) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=Bi0} T1808_Q=lack";; ca) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=Bi0} T1808_Q=meal T1834_C_ATE=1";; cl) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=Bi0} T1808_Q=lack T1834_C_ATE=1";; hs) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=Bi0} T1808_Q=meal T1836_HARV_READ=s";; hc) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=Bi0} T1808_Q=meal T1836_HARV_READ=c";; da) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=BP4} T1808_Q=share";; bi0) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=Bi0}";; p4h) echo "${BK/LEAVE_MBMC=B/LEAVE_MBMC=BP4} $HK";; esac; }
save() { case $1 in 1020) echo $W/lab-hanbando-1020-d325.v8.gz;; 505) echo $W/lab-hanbando-505-d265.v8.gz;; esac; }
OBS="-r $H/t1816-observe.cjs -r /home/user/Mini/계측/T1823_2026-12-07/t1823-probe.cjs"
case $1 in
fp200) s=$2; env $F $RR T1420_EQ=1 T1420_FP=$D/fp200-$TAG-$s.json LAB_SEEDCACHE=$C/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js 200 $s > $D/fp200-$TAG-$s.log 2>&1; echo $? > $D/fp200-$TAG-$s.rc ;;
fp0) s=$2; T1420_EQ=1 T1420_FP=$D/fp0-$TAG-$s.json LAB_SEEDCACHE=$C/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js 200 $s > $D/fp0-$TAG-$s.log 2>&1; echo $? > $D/fp0-$TAG-$s.rc ;;
fpa) a=$2; s=$3; env $F $RR $(arm $a) T1420_EQ=1 T1420_FP=$D/fpa-$TAG-$a-$s.json LAB_SEEDCACHE=$C/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js 200 $s > $D/fpa-$TAG-$a-$s.log 2>&1; echo $? > $D/fpa-$TAG-$a-$s.rc ;;
s) a=$2; s=$3; n=s-$a-$s
  env $F $RR $(arm $a) T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=$(save $s) LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json T1823_OUT=$D/$n.pr.json node --max-old-space-size=6000 $OBS scripts/t17-metrics.js 475 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc ;;
b) a=$2; s=$3; n=b-$a-$s
  env $F $(arm $a) LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json T1823_OUT=$D/$n.pr.json node --max-old-space-size=5000 $OBS scripts/t17-metrics.js 800 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc ;;
esac
echo "$(date +%H:%M) $*" >> $D/done.txt
