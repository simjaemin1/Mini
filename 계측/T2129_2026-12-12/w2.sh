#!/bin/bash
# T2129 덧 — W 날 715 체크포인트에서 전쟁 관찰기 셋(t1793-war · war2 · t1805-obs)을 얹어 715 → 730
set -e
cd /tmp/t2129/wt
if [ ! -f /tmp/t2129/W2/progress.json ]; then
  mkdir -p /tmp/t2129/W2; cp -r /tmp/t2129/W/ck /tmp/t2129/W2/ck; cp /tmp/t2129/W/progress.json /tmp/t2129/W2/progress.json
  node -e '
const f="/tmp/t2129/W2/progress.json",p=require(f);p.dir="/tmp/t2129/W2";p.tag="W2";p.days=730;p.done=false;p.tries=0;
p.env.NODE_OPTIONS="--max-old-space-size=6144 --require /tmp/t2129/wt/scripts/server-baseline-check.js --require /tmp/t2129/wt/scripts/t1793-war.cjs --require /tmp/t2129/wt/scripts/t1793-war2.cjs --require /tmp/t2129/wt/scripts/t1805-obs.cjs";
require("fs").writeFileSync(f,JSON.stringify(p,null,1));'
fi
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache
unset T1625_KNOWN_WORLD
node scripts/t1308-long-run.js --resume /tmp/t2129/W2 >> /tmp/t2129/W2.log 2>&1 || true
echo "rc=$?" >> /tmp/t2129/W2.log
