# T2203 판 — T2191 판틀 그대로(넷 켬 env · side.json · 가상 시계 · 끊지 않은 400날 · 관찰기 셋) · bash run.sh <arm:seed> …(둘까지 나란히 · 셋은 OOM)
#   arm: off = 손잡이 다 끔(대조 · T2179 끔 팔과 같음 확인) · on = 평년값 켬
#   nw = `T2203_SUBSIST_NO_WOOD=1`(당김만 끔 · 제품 손잡이) · 넷 켬 env 는 이제 main 기본과 같음(남겨 둠 · 무해)
#        woff = `T1725_WOOD_NEED=1` · won = `T1725_WOOD_NEED=1` + 평년값 켬
#        pon = 평년값 켬 + 당김만 끔(pull-hook · 목표 · 값 종전) · wa = `T1725_WOOD_NEED=1 T2177_WOOD_AHEAD=1` + 평년값 켬
#   판 DB · 관찰기는 /dev/shm/t2203 · 작은 결과만 /home/user/t2203 로.
cd /home/user/Mini
F4="T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1"
H=/dev/null
O=/home/user/t2203
for x in "$@"; do arm=${x%%:*}; s=${x##*:}; ( case $arm in off) E="";; nw) E="T2203_SUBSIST_NO_WOOD=1";; on) E="T2147_HANBANDO_NORMALS=1";; woff) E="T1725_WOOD_NEED=1";; won) E="T1725_WOOD_NEED=1 T2147_HANBANDO_NORMALS=1";; pon) E="T2191_PULL_ONLY=1 T2191_PULL_LOG=/dev/shm/t2203/pull-$s.log T2147_HANBANDO_NORMALS=1";; wa) E="T1725_WOOD_NEED=1 T2177_WOOD_AHEAD=1 T2147_HANBANDO_NORMALS=1";; *) echo "팔 모름 $arm"; exit 1;; esac
  env $F4 $E TMPDIR=/dev/shm/t2203 T699_ROUTE_CACHE=/tmp/durango-route-cache T2177_OUT=/dev/shm/t2203/obs/k-$arm-$s T2164_OBS=/dev/shm/t2203/obs/d-$arm-$s T2157_OBS=/dev/shm/t2203/obs/w-$arm-$s T2203_WAR=/dev/shm/t2203/obs/q-$arm-$s \
    NODE_OPTIONS="--require /home/user/Mini/계측/T2203_2026-12-13/war-hook.cjs --require /home/user/Mini/계측/T2177_2026-12-13/wood-hook.cjs --require /home/user/Mini/계측/T2164_2026-12-13/death-hook.cjs --require /home/user/Mini/계측/T2157_2026-12-12/world-hook.cjs" \
    node scripts/server-baseline-check.js 계측/서버기준선_2026-12-12_side.json --vclock --plan $s:400 > $O/n-$arm-$s.log 2>&1; echo EXIT $? >> $O/n-$arm-$s.log
  d=$(grep -o "/dev/shm/t2203/sbc-[A-Za-z0-9]*" $O/n-$arm-$s.log | head -1); cp $d/sbc-$s.json $O/sbc-$arm-$s.json 2>/dev/null; cp $d/sbc-$s.fd-deaths.json $O/fd-$arm-$s.json 2>/dev/null
  grep -a "⚔️ 전쟁 day" $d/*.log > $O/war-$arm-$s.txt 2>/dev/null; for p in k d w q; do b=$(ls -S /dev/shm/t2203/obs/$p-$arm-$s.* 2>/dev/null | head -1); [ -n "$b" ] && cp $b $O/$p-$arm-$s.json; done; rm -rf $d; rm -f /dev/shm/t2203/obs/*-$arm-$s.* ) & done; wait
