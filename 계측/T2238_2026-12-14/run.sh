# T2238 판 — 지금 정본(wood.json) 판틀 그대로 · 가상 시계 · 400날 · 관찰기 둘(T2177 나무 장부 · T2238 마을 날) · bash run.sh <arm:seed> …(둘까지 나란히)
#   arm: off = 정본 그대로(정본 같음 확인) · on = `T1283_WOOD_DEMAND=1`
#   판 DB · 관찰기는 /dev/shm/t2238 · 작은 결과는 /dev/shm/t2238/out(상자 디스크가 참).
cd /home/user/Mini
O=/dev/shm/t2238/out; S=/dev/shm/t2238; mkdir -p $O $S/obs
for x in "$@"; do arm=${x%%:*}; s=${x##*:}; ( case $arm in off) E="";; on) E="T1283_WOOD_DEMAND=1";; *) echo "팔 모름 $arm"; exit 1;; esac
  env $E TMPDIR=$S T699_ROUTE_CACHE=/tmp/durango-route-cache T2177_OUT=$S/obs/k-$arm-$s T2238_OBS=$S/obs/g-$arm-$s \
    NODE_OPTIONS="--require /home/user/Mini/계측/T2177_2026-12-13/wood-hook.cjs --require /home/user/Mini/계측/T2238_2026-12-14/gate-hook.cjs" \
    node scripts/server-baseline-check.js 계측/서버기준선_2026-12-13_wood.json --vclock --plan $s:400 > $O/n-$arm-$s.log 2>&1; echo EXIT $? >> $O/n-$arm-$s.log
  d=$(grep -o "$S/sbc-[A-Za-z0-9]*" $O/n-$arm-$s.log | head -1); cp $d/sbc-$s.json $O/sbc-$arm-$s.json 2>/dev/null; cp $d/sbc-$s.fd-deaths.json $O/fd-$arm-$s.json 2>/dev/null
  for p in k g; do b=$(ls -S $S/obs/$p-$arm-$s.* 2>/dev/null | head -1); [ -n "$b" ] && cp $b $O/$p-$arm-$s.json; done; rm -rf $d; rm -f $S/obs/*-$arm-$s.* ) & done; wait
