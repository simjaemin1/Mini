#!/bin/bash
# bot.sh <판 이름> <사람 수> [env k=v ...]
TAG=$1 NP=$2; shift 2; D=/tmp/t1914/$TAG; rm -rf $D; mkdir -p $D
cd /home/user/Mini && env T577_DIR=$D T577_TAG=$TAG T577_PAR=1 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache T400_BUILD_ACT=0 T1423_NO_BUILD=1 T1891_OUT=$D/chain.json T1891_DAY=10 T1891_N=$NP "$@" NODE_OPTIONS="--require /home/user/Mini/scripts/t745-vclock.js --require ${PROBE:-/tmp/t1914/t1914-chain-probe.js}" timeout 2400 node scripts/t577-server-run.js 11 ${SEED:-1020} > $D/run.out 2>&1; echo rc $? >> $D/run.out
