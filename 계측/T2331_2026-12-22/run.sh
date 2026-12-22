#!/bin/bash
# T2331 판 하나 — bash run.sh <이름> <세계 db> <날> [sweepprobe 인자…]
D=$(cd "$(dirname "$0")" && pwd); N=$1; B=$2; DAY=$3; shift 3; mkdir -p /home/user/w/out
unshare -n bash -c "python3 $D/loup.py && node $D/sweepprobe.js --base $B --day $DAY --out /home/user/w/out/$N.json $*" > /home/user/w/out/$N.log 2>&1; echo "EXIT $?" >> /home/user/w/out/$N.log
