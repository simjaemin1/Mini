#!/usr/bin/env bash
# waits until run.sh plan finished, then the formal off-world baseline compare (card: --plan 1020:400, 같음 1/1)
D=/home/user/Mini/계측/T1606_2026-12-04
while ! grep -q '^done ' $D/meta.txt; do sleep 60; done
cd /home/user/Mini-t1606 && node scripts/server-baseline-check.js /home/user/Mini/계측/서버기준선_2026-11-18.json --plan 1020:400 --vclock --par 1 > $D/baseline-compare.txt 2>&1
echo "rc=$?" >> $D/baseline-compare.txt
