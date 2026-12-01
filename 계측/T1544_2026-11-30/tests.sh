#!/usr/bin/env bash
cd /root/wt/t1544; O=/root/wt/r1544/tests.out; : > $O
for f in test-t1372-resume test-t1382-resume-body test-t1404-bandit-live test-t1431-raid-battle test-t1438-decay test-t1454-slow test-t1459-raid-ground test-t742-zone test-t1544-bandit-restore test-harness-lint; do
  timeout 1500 node scripts/$f.js > /root/wt/r1544/t-$f.log 2>&1; echo "$f rc=$? $(grep -E '결과|PASS|FAIL' /root/wt/r1544/t-$f.log | tail -1 | cut -c1-150)" >> $O
done
echo "끝" >> $O
