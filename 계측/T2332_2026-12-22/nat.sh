#!/bin/bash
# nat.sh <길> <판 수> [트리] — e2e-nature 를 제 그물 · 제 /tmp 로 차례로(그림은 빨강일 때만 남김)
L=$1; N=$2; T=${3:-/home/user/Mini}; P=/home/user/priv/$L; mkdir -p $P/tmp /home/user/nat
export L N T
exec unshare -n -m bash -c '
python3 /home/user/tools/loup.py >/dev/null; mount --bind /home/user/priv/$L/tmp /tmp; cd $T
for i in $(seq 1 $N); do [ -f /home/user/nat/$L-$i.rc ] && continue
 S=/home/user/nat/$L-$i; mkdir -p $S; t0=$(date +%s); l0=$(cut -d" " -f1 /proc/loadavg)
 SHOTS=$S setsid node scripts/e2e-nature.js > $S.log 2>&1; rc=$?
 echo "rc=$rc secs=$(( $(date +%s)-t0 )) load=$l0→$(cut -d" " -f1 /proc/loadavg) ✗=$(grep -c "✗" $S.log)" > $S.rc
 [ $rc = 0 ] && rm -rf $S
done'
