#!/bin/bash
# onb.sh <길> <첫> <끝>
cd /home/user/wo
for i in $(seq $2 $3); do t0=$(date +%s)
 unshare -n bash -c "python3 /home/user/lanes/loup.py; export NODE_PATH=/opt/node22/lib/node_modules LIB_PORT_DIR=/tmp/lp-$1; node scripts/test-onb-blackbox.js" > /home/user/onb/$i.log 2>&1; echo "$i rc=$? $(( $(date +%s)-t0 ))s load $(cut -d' ' -f1 /proc/loadavg) $(tail -1 /home/user/onb/$i.log)" >> /home/user/onb/results.txt
done; touch /home/user/onb/done-$1
