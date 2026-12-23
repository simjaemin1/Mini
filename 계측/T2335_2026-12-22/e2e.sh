#!/bin/bash
# e2e.sh <lane> <tag> <script> [ENV=..]  : 제 /tmp · 제 그물
L=$1; T=$2; S=$3; shift 3; mkdir -p /home/user/priv/$L /home/user/out; O=/home/user/out/$T; mkdir -p $O.shots; export L S O "$@"
l0=$(cut -d' ' -f1 /proc/loadavg); s=$(date +%s)
unshare -n -m bash -c 'python3 /tmp/w/loup.py >/dev/null; mount --bind /home/user/priv/$L /tmp; cd /home/user/Mini; SHOTS=$O.shots node scripts/$S' > $O.txt 2>&1; rc=$?
echo "$T rc=$rc sec=$(( $(date +%s)-s )) load=$l0→$(cut -d' ' -f1 /proc/loadavg) $* ✗=$(grep -c '✗' $O.txt) $(grep -aE '통과' $O.txt | tail -1)" >> /home/user/out/runs.txt
