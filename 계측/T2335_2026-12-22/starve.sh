#!/bin/bash
# starve.sh <먹보 수> <cpu> <tag> : t1773 을 cpu 하나에 묶고 먹보와 나눠 쓰게 — ② 가 나오면 그만
N=$1; C=$2; T=$3; mkdir -p /tmp/lp-s$T; cd /home/user/Mini; P=()
for i in $(seq 1 $N); do taskset -c $C node -e 'for(;;){}' & P+=($!); done
setsid unshare -n taskset -c $C bash -c "python3 /tmp/w/loup.py; export LIB_PORT_DIR=/tmp/lp-s$T; exec node scripts/test-t1773-market-leave.js" > /tmp/w/out/starve-$T.txt 2>&1 & H=$!
for i in $(seq 1 300); do sleep 5; grep -q "③ 끊어" /tmp/w/out/starve-$T.txt && break; kill -0 $H 2>/dev/null || break; done
kill -9 -- -$H 2>/dev/null; kill -9 "${P[@]}"
echo "먹보 $N"; grep -E "상황|켬 —|끔 —" /tmp/w/out/starve-$T.txt | cut -c1-430
