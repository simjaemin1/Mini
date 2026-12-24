#!/bin/bash
# p.sh <태그> <w|v> [env…] : t969 판(시드 42 · DAYS)
T=$1; K=$2; shift 2; cd /home/user/Mini; D=/tmp/w/r/$T; rm -rf $D; mkdir -p $D
W="--require $PWD/계측/T2347_2026-12-23/dayhash.js"
if [ $K = v ]; then W="$W --require $PWD/scripts/t745-vclock.js"; export T745_VCLOCK=1; else W="$W --require $PWD/scripts/phase-pin.js"; fi
env CENTRAL_URL=http://localhost:1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T577_DIR=$D T577_TAG=base T577_PAR=1 NODE_OPTIONS="$W" "$@" node scripts/t577-server-run.js ${DAYS:-61} 42 > $D/out 2>&1
date -u > $D/done
