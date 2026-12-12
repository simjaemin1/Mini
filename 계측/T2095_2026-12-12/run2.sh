#!/bin/bash
cd /home/user/bg
B=/tmp/t2095/r77b; mkdir -p $B
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache
unset T1625_KNOWN_WORLD
DH_OUT=$B/U.dh NODE_OPTIONS="--require /tmp/t2095/dh-hook.cjs --require $PWD/scripts/server-baseline-check.js" node scripts/t1308-long-run.js 193 1020 --every 300 --tag U --dir $B/U > $B/U.log 2>&1 &
DH_OUT=$B/C.dh NODE_OPTIONS="--require /tmp/t2095/dh-hook.cjs --require $PWD/scripts/server-baseline-check.js" node scripts/t1308-long-run.js 193 1020 --every 100 --tag C --dir $B/C > $B/C.log 2>&1 &
wait; echo DONE > $B/done
