# T2164 판 — T2157 과 같은 판틀(넷 켬 env × 평년값 끔 · 켬 · side.json 400날) + 죽음 갈래 관찰기만 · bash run.sh <arm:seed> …(나란히 · 셋까지)
cd /home/user/Mini
F4="T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1"
for x in "$@"; do arm=${x%%:*}; s=${x##*:}; ( E=""; [ $arm = on ] && E="T2147_HANBANDO_NORMALS=1"; env $F4 $E TMPDIR=/dev/shm/t2164 T699_ROUTE_CACHE=/tmp/durango-route-cache T2164_OBS=/dev/shm/t2164/obs/$arm-$s NODE_OPTIONS="--require /home/user/Mini/계측/T2164_2026-12-13/death-hook.cjs" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-12_side.json --vclock --plan $s:400 > /home/user/t2164/n-$arm-$s.log 2>&1; echo EXIT $? >> /home/user/t2164/n-$arm-$s.log ) & done; wait
