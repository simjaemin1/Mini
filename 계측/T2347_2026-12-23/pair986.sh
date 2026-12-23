#!/bin/bash
# pair986.sh <태그> <w|v> [env…] — t986 판 하나(시드 42 · 40날)
T=$1; K=$2; shift 2; cd /home/user/Mini; D=/tmp/w/r/$T; rm -rf $D; mkdir -p $D
W="--require $PWD/scripts/t986-bandit-witness.js"
[ $K = v ] && { W="$W --require $PWD/scripts/t745-vclock.js"; export T745_VCLOCK=1; }
env CENTRAL_URL=http://localhost:1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T577_DIR=$D T577_TAG=base T577_PAR=1 NODE_OPTIONS="$HOOKS $W" "$@" node scripts/t577-server-run.js ${DAYS:-40} 42 > $D/out 2>&1
