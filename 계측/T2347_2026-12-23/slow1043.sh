#!/bin/bash
# slow1043.sh <태그> <s|v> <코어> [env…] — t1043 ③ 굽기 판(느린 틱) 또는 가상 시계 판 · 시드 42 · 20날 + 날마다 칸 해시
T=$1; K=$2; C=$3; shift 3; cd /home/user/Mini; D=/tmp/w/r/$T; rm -rf $D; mkdir -p $D
W="--require /tmp/w/retcap.js --require /tmp/w/dayhash.js --require /tmp/w/bodyroad.js"
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=1 T1422_LEISURE=idle CENTRAL_URL=http://localhost:1 T699_ROUTE_CACHE=/tmp/durango-route-cache T577_DIR=$D T577_TAG=base T577_PAR=1
if [ $K = v ]; then W="--require $PWD/scripts/t745-vclock.js $W"; export T745_VCLOCK=1
else W="--require $PWD/scripts/t1268-tick-meter.js $W"; export T1268_TICK_STALL_MS=40 T1287_DWELL_STALL_MS=6000 T1287_PHASE0=1; PIN="taskset -c $C"
  taskset -c $C node -e 'const P=process.ppid,T=Date.now()+3600000;for(let i=1;;i++){if((i&1048575)===0&&(process.ppid!==P||Date.now()>T))break;}' & L=$!; fi
env NODE_OPTIONS="$W" "$@" $PIN node scripts/t577-server-run.js ${DAYS:-20} 42 > $D/out 2>&1
[ -n "$L" ] && kill $L
echo ok > $D/done
