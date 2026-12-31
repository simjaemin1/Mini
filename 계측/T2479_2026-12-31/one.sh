#!/bin/bash
# one.sh <lane> <harness.js> <out.log> — 제 그물 · 제 /tmp · 제 pid 이름공간에서 한 판(600초에서 끊음)
L=$1; f=$2; o=$3; S=/home/user/sweep; T=/home/user/tmp$L; rm -rf $T; mkdir -p $T; chmod 1777 $T
cd /home/user/w$L
unshare -n -m -p -f --mount-proc --kill-child bash -c "mount --bind $T /tmp; python3 $S/loup.py >/dev/null; export T2352_SHORT=1 T2360_SHORT=1 ${ENVX:-}; exec 9<&-; timeout -k 10 ${CAP:-600} node scripts/$f" > $o 2>&1 < /dev/null
