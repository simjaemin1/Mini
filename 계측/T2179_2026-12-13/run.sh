# T2179 판 — T2177 판틀(넷 켬 env · side.json · 가상 시계 · 끊지 않은 400날) · bash run.sh <arm:seed> …(셋까지 나란히)
#   arm: aoff = `T2177_WOOD_AHEAD=1` · 평년값 끔 / aon = `T2177_WOOD_AHEAD=1` + `T2147_HANBANDO_NORMALS=1`
#        off · on = 손잡이 끔(대조 · 정본 · 덧) · xon = 평년값 켬 · 손잡이 끔 + 나감 관찰기(덧 · T2179_X)
#   관찰기: T2177 wood-hook(나무 장부 · 맨 앞) · T2164 death-hook · T2157 world-hook(곳간 날치 · 도구) · T2170 job-hook(직업)
cd /home/user/Mini
F4="T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1"
for x in "$@"; do arm=${x%%:*}; s=${x##*:}; ( X=""; case $arm in off) E="";; on) E="T2147_HANBANDO_NORMALS=1";; aoff) E="T2177_WOOD_AHEAD=1";; aon) E="T2177_WOOD_AHEAD=1 T2147_HANBANDO_NORMALS=1";; xon) E="T2147_HANBANDO_NORMALS=1 T2179_X=/dev/shm/t2179/obs/x-$arm-$s"; X="--require /home/user/Mini/계측/T2179_2026-12-13/exit-hook.cjs";; esac
  env $F4 $E TMPDIR=/dev/shm/t2179 T699_ROUTE_CACHE=/tmp/durango-route-cache T2177_OUT=/dev/shm/t2179/obs/k-$arm-$s T2164_OBS=/dev/shm/t2179/obs/d-$arm-$s T2157_OBS=/dev/shm/t2179/obs/w-$arm-$s T2170_OUT=/dev/shm/t2179/obs/j-$arm-$s \
    NODE_OPTIONS="$X --require /home/user/Mini/계측/T2177_2026-12-13/wood-hook.cjs --require /home/user/Mini/계측/T2170_2026-12-13/job-hook.cjs --require /home/user/Mini/계측/T2164_2026-12-13/death-hook.cjs --require /home/user/Mini/계측/T2157_2026-12-12/world-hook.cjs" \
    node scripts/server-baseline-check.js 계측/서버기준선_2026-12-12_side.json --vclock --plan $s:400 > /home/user/t2179/n-$arm-$s.log 2>&1; echo EXIT $? >> /home/user/t2179/n-$arm-$s.log
  d=$(grep -o "/dev/shm/t2179/sbc-[A-Za-z0-9]*" /home/user/t2179/n-$arm-$s.log | head -1); cp $d/sbc-$s.json /home/user/t2179/sbc-$arm-$s.json 2>/dev/null; cp $d/sbc-$s.fd-deaths.json /home/user/t2179/fd-$arm-$s.json 2>/dev/null
  for p in k d w j x; do b=$(ls -S /dev/shm/t2179/obs/$p-$arm-$s.* 2>/dev/null | head -1); [ -n "$b" ] && cp $b /home/user/t2179/$p-$arm-$s.json; done; rm -rf $d ) & done; wait
