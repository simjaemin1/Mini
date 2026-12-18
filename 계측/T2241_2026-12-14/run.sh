# T2241 판 — T2238 run.sh 그대로(wood.json · 가상 시계 · 400날) + 관찰기 셋(T2232 저울 sw-hook · T2177 나무 장부 · T2241 마을 날) · bash run.sh <arm:seed> …(둘까지 나란히)
#   arm: off = 정본 그대로 · on = `T1283_WOOD_DEMAND=1` · 판 DB · 관찰 원본은 /dev/shm/t2241(상자 디스크가 참)
cd /home/user/Mini
O=/dev/shm/t2241/out; S=/dev/shm/t2241; mkdir -p $O $S/obs
H=/home/user/Mini/계측
for x in "$@"; do arm=${x%%:*}; s=${x##*:}; ( case $arm in off) E="";; on) E="T1283_WOOD_DEMAND=1";; *) echo "팔 모름 $arm"; exit 1;; esac
  env $E TMPDIR=$S T699_ROUTE_CACHE=/tmp/durango-route-cache T2232_OUT=$S/obs/s-$arm-$s T2177_OUT=$S/obs/k-$arm-$s T2241_OBS=$S/obs/v-$arm-$s \
    NODE_OPTIONS="--require $H/T2232_2026-12-14/sw-hook.cjs --require $H/T2177_2026-12-13/wood-hook.cjs --require $H/T2241_2026-12-14/vil-hook.cjs" \
    node scripts/server-baseline-check.js 계측/서버기준선_2026-12-13_wood.json --vclock --plan $s:400 > $O/n-$arm-$s.log 2>&1; echo EXIT $? >> $O/n-$arm-$s.log
  d=$(grep -o "$S/sbc-[A-Za-z0-9]*" $O/n-$arm-$s.log | head -1); cp $d/sbc-$s.json $O/sbc-$arm-$s.json 2>/dev/null; cp $d/sbc-$s.fd-deaths.json $O/fd-$arm-$s.json 2>/dev/null
  for p in k v; do b=$(ls -S $S/obs/$p-$arm-$s.* 2>/dev/null | head -1); [ -n "$b" ] && cp $b $O/$p-$arm-$s.json; done
  cat $S/obs/s-$arm-$s.*.jsonl > $O/s-$arm-$s.jsonl 2>/dev/null; rm -rf $d; rm -f $S/obs/*-$arm-$s.* ) & done; wait
