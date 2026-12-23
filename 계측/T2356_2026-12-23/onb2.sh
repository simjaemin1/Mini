#!/bin/bash
# onb2.sh <이름> <늦춤> <판 수> — 고친 하네스
cd /home/user/wo
for i in $(seq 1 $3); do t0=$(date +%s); unshare -n bash -c "python3 /home/user/lanes/loup.py; export T2356_SLOW_MS=$2 LIB_PORT_DIR=/tmp/lp-$1; node scripts/new-onb.js" > /home/user/onb/n$1-$i.log 2>&1; echo "n$1-$i rc=$? $(( $(date +%s)-t0 ))s load $(cut -d' ' -f1 /proc/loadavg) $(tail -1 /home/user/onb/n$1-$i.log)" >> /home/user/onb/results2.txt; done
