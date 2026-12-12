# T2170 판 — T2164 판틀(넷 켬 env × 평년값 · side.json · 가상 시계 · 400날) + 직업 · 나무 장부 관찰기 · bash run.sh <arm:seed> …(셋까지 나란히)
#   arm: off = 평년값 끔 · on = 평년값 켬 · econ = 평년값 켬 + econ 나무꾼 저울 `T1518_FUEL_ECON=1`(몸 추위는 main 그대로 = 켬 기본)
cd /home/user/Mini
F4="T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1"
for x in "$@"; do arm=${x%%:*}; s=${x##*:}; ( E=""; [ $arm = on ] && E="T2147_HANBANDO_NORMALS=1"; [ $arm = econ ] && E="T2147_HANBANDO_NORMALS=1 T1518_FUEL_ECON=1"
  env $F4 $E TMPDIR=/dev/shm/t2170 T699_ROUTE_CACHE=/tmp/durango-route-cache T2170_OUT=/dev/shm/t2170/obs/$arm-$s T2164_OBS=/dev/shm/t2170/obs/d-$arm-$s NODE_OPTIONS="--require /home/user/Mini/계측/T2170_2026-12-13/job-hook.cjs --require /home/user/Mini/계측/T2164_2026-12-13/death-hook.cjs" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-12_side.json --vclock --plan $s:400 > /home/user/t2170/n-$arm-$s.log 2>&1; echo EXIT $? >> /home/user/t2170/n-$arm-$s.log ) & done; wait
