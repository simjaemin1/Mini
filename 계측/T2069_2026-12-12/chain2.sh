#!/bin/bash
cd /home/user/dist
s=$(date +%s); bash scripts/run-regress.sh -j 1 $(node scripts/ci-class.js --srv) > /root/t2069/gate/srv.txt 2>&1; echo "srv rc=$? sec=$(( $(date +%s)-s ))" >> /root/t2069/gate/chain2.done
s=$(date +%s); node scripts/test-t1970-resume-full.js > /root/t2069/gate/resume.txt 2>&1; echo "resume rc=$? sec=$(( $(date +%s)-s ))" >> /root/t2069/gate/chain2.done
s=$(date +%s); bash scripts/run-regress.sh -j 1 $(node scripts/ci-class.js --long) > /root/t2069/gate/long.txt 2>&1; echo "long rc=$? sec=$(( $(date +%s)-s ))" >> /root/t2069/gate/chain2.done
