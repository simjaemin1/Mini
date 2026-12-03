#!/usr/bin/env bash
# 세계 만들기(시드 1020 · T1551 은 시드 1): 31날 저장본 -> $RAW/save/d31/ck
set -u
cd "$(dirname "$0")/../../.."; ROOT=$PWD
RAW=${RAW:-/var/tmp/t1551}; D=$RAW/mk/gen-31; mkdir -p $D $RAW/save/d31
RAW=$RAW VILLAGE_DAY_MS=60000 T745_VCLOCK=1 T1543_EAR=$D/ear NODE_OPTIONS="--max-old-space-size=3500 --require $ROOT/scripts/t1543-ear.js" \
  timeout 60m node scripts/t1308-long-run.js 32 1020 --cuts 31 --dir $D --tag t1551 > $D/run.log 2>&1
rc=$?
if [ -e $D/ck/stop-31.json ]; then rm -rf $RAW/save/d31; mkdir -p $RAW/save/d31; cp -a $D/ck $RAW/save/d31/ck; touch $RAW/save/d31/ck/READY; fi
echo "EXIT $rc $(date +%s)" > $RAW/mk/gen-31.done
