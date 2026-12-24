#!/bin/bash
# lane.sh <길> <부터> <까지> [태그] — 제 그물 · 제 /tmp 에서 test-tick-slicer 를 되풀이
L=$1; A=$2; B=$3; T=${4:-r}; export L A B T
mkdir -p /root/w/tmp$L; rm -rf /root/w/tmp$L; mkdir -p /root/w/tmp$L; cp /root/w/seed/* /root/w/tmp$L/
unshare -n -m bash -c '
mount --bind /root/w/tmp$L /tmp; python3 /root/w/loup.py; cd /home/user/Mini
for i in $(seq $A $B); do s=$(date +%s); TIDE_FREEZE_MS=372603 node scripts/test-tick-slicer.js > /root/w/out/$T$i.log 2>&1; rc=$?
 mkdir -p /root/w/out/$T$i; cp /tmp/slicer-*-life.jsonl /root/w/out/$T$i/ 2>/dev/null
 echo "$T$i rc=$rc $(($(date +%s)-s))s $(grep -c "✗" /root/w/out/$T$i.log)" >> /root/w/out/$T.sum; done'
