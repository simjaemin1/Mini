# T2177 판 — T2157 판틀(넷 켬 env · side.json · 가상 시계 · 끊지 않은 400날 · 1020) · bash run.sh <arm> …(셋까지 나란히)
#   arm: off = 평년값 끔 · on = 평년값 켬(`T2147_HANBANDO_NORMALS=1`) · ahead = 평년값 켬 + 겨울을 미리 읽는 팔(`T2177_AHEAD=1` 훅)
#   관찰기: T2177 wood-hook(나무 장부 · 맨 앞) · T2164 death-hook(죽음 갈래)
cd /home/user/Mini
F4="T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1"
s=1020
for arm in "$@"; do ( case $arm in off) E="";; on) E="T2147_HANBANDO_NORMALS=1";; ahead) E="T2147_HANBANDO_NORMALS=1 T2177_AHEAD=1";; esac
  env $F4 $E TMPDIR=/dev/shm/t2177 T699_ROUTE_CACHE=/tmp/durango-route-cache T2177_OUT=/dev/shm/t2177/obs/k-$arm T2164_OBS=/dev/shm/t2177/obs/d-$arm \
    NODE_OPTIONS="--require /home/user/Mini/계측/T2177_2026-12-13/wood-hook.cjs --require /home/user/Mini/계측/T2164_2026-12-13/death-hook.cjs" \
    node scripts/server-baseline-check.js 계측/서버기준선_2026-12-12_side.json --vclock --plan $s:400 > /home/user/t2177/n-$arm.log 2>&1; echo EXIT $? >> /home/user/t2177/n-$arm.log
  d=$(grep -o "/dev/shm/t2177/sbc-[A-Za-z0-9]*" /home/user/t2177/n-$arm.log | head -1); cp $d/sbc-$s.json /home/user/t2177/sbc-$arm.json 2>/dev/null; cp $d/sbc-$s.fd-deaths.json /home/user/t2177/fd-$arm.json 2>/dev/null
  for p in k d; do b=$(ls -S /dev/shm/t2177/obs/$p-$arm.* 2>/dev/null | head -1); [ -n "$b" ] && cp $b /home/user/t2177/$p-$arm.json; done ) & done; wait
