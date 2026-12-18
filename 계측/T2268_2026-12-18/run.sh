# T2268 판 — 지금 main(ring 정본 · 넷 등 켬 기본) + `T2147_HANBANDO_NORMALS=1` · 가상 시계 · 400날 · 관찰기 셋(k 나무 · w 마을 · t 연장)
#   bash run.sh <seed> … (나란히) · 판 DB · 관찰기는 /dev/shm/t2268 · 작은 결과만 /home/user/t2268 로.
cd /home/user/Mini
M=/home/user/Mini/계측
O=/home/user/t2268
for s in "$@"; do ( arm=on
  env T2147_HANBANDO_NORMALS=1 TMPDIR=/dev/shm/t2268 T699_ROUTE_CACHE=/dev/shm/t2268/durango-route-cache T577_PORT_BASE=4$((s % 9))000 \
    T2177_OUT=/dev/shm/t2268/obs/k-$arm-$s T2157_OBS=/dev/shm/t2268/obs/w-$arm-$s T2268_OUT=/dev/shm/t2268/obs/t-$arm-$s \
    NODE_OPTIONS="--require $M/T2268_2026-12-18/tool-hook.cjs --require $M/T2177_2026-12-13/wood-hook.cjs --require $M/T2157_2026-12-12/world-hook.cjs" \
    node scripts/server-baseline-check.js 계측/서버기준선_2026-12-14_ring.json --vclock --plan $s:400 > $O/n-$arm-$s.log 2>&1; echo EXIT $? >> $O/n-$arm-$s.log
  d=$(grep -o "/dev/shm/t2268/sbc-[A-Za-z0-9]*" $O/n-$arm-$s.log | head -1); cp $d/sbc-$s.json $O/sbc-$arm-$s.json 2>/dev/null; cp $d/sbc-$s.fd-deaths.json $O/fd-$arm-$s.json 2>/dev/null
  for p in k w t; do b=$(ls -S /dev/shm/t2268/obs/$p-$arm-$s.* 2>/dev/null | head -1); [ -n "$b" ] && cp $b $O/$p-$arm-$s.json; done; rm -rf $d; rm -f /dev/shm/t2268/obs/*-$arm-$s.* ) & done; wait
