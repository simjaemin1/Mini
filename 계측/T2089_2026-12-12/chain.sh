#!/bin/bash
cd /home/user/dist
B=계측/서버기준선_2026-12-09_bandit.json
for arm in unset on; do
  if [ $arm = on ]; then export T2089_LAUNCH_NOW=1; fi
  s=$(date +%s); node scripts/server-baseline-check.js $B --vclock --plan 1020:400 > /root/t2089/gate/sbc-$arm.txt 2>&1
  echo "$arm rc=$? sec=$(( $(date +%s)-s ))" >> /root/t2089/gate/chain.done
done
unset T2089_LAUNCH_NOW
s=$(date +%s); bash scripts/run-regress.sh -j 1 $(node scripts/ci-class.js --srv) > /root/t2089/gate/srv.txt 2>&1; echo "srv rc=$? sec=$(( $(date +%s)-s ))" >> /root/t2089/gate/chain.done
s=$(date +%s); node scripts/test-t1970-resume-full.js > /root/t2089/gate/resume.txt 2>&1; echo "resume rc=$? sec=$(( $(date +%s)-s ))" >> /root/t2089/gate/chain.done
