# T2171 판 — T2157 판틀(넷 켬 env · side.json · 가상 시계 · 끊지 않은 400날) × econ 나무꾼 저울 · bash run.sh <arm:seed> …(셋까지 나란히)
#   arm: off = 평년값 끔 · 저울 끔(7 · 42 마을 줄 대조 · PM 18:22 허락) · eoff = 저울 켬(`T1518_FUEL_ECON=1`) · 평년값 끔 / eon = 저울 켬 + 평년값 켬 / on = 평년값 켬 · 저울 끔(덧 빈자리 대조)
#   관찰기 셋(다 값 무변 확인된 것): T2170 job-hook(직업 · 나무꾼 전환) · T2164 death-hook(죽음 갈래 · 땔감) · T2157 world-hook(곳간 · 도구)
cd /home/user/Mini
F4="T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1"
for x in "$@"; do arm=${x%%:*}; s=${x##*:}; ( case $arm in off) E="";; eoff) E="T1518_FUEL_ECON=1";; eon) E="T1518_FUEL_ECON=1 T2147_HANBANDO_NORMALS=1";; on) E="T2147_HANBANDO_NORMALS=1";; esac
  env $F4 $E TMPDIR=/dev/shm/t2171 T699_ROUTE_CACHE=/tmp/durango-route-cache T2170_OUT=/dev/shm/t2171/obs/j-$arm-$s T2164_OBS=/dev/shm/t2171/obs/d-$arm-$s T2157_OBS=/dev/shm/t2171/obs/w-$arm-$s \
    NODE_OPTIONS="--require /home/user/Mini/계측/T2170_2026-12-13/job-hook.cjs --require /home/user/Mini/계측/T2164_2026-12-13/death-hook.cjs --require /home/user/Mini/계측/T2157_2026-12-12/world-hook.cjs" \
    node scripts/server-baseline-check.js 계측/서버기준선_2026-12-12_side.json --vclock --plan $s:400 > /home/user/t2171/n-$arm-$s.log 2>&1; echo EXIT $? >> /home/user/t2171/n-$arm-$s.log
  d=$(grep -o "/dev/shm/t2171/sbc-[A-Za-z0-9]*" /home/user/t2171/n-$arm-$s.log | head -1); cp $d/sbc-$s.json /home/user/t2171/sbc-$arm-$s.json 2>/dev/null; cp $d/sbc-$s.fd-deaths.json /home/user/t2171/fd-$arm-$s.json 2>/dev/null
  for f in /dev/shm/t2171/obs/*-$arm-$s.*; do b=$(ls -S /dev/shm/t2171/obs/$(basename $f | cut -d. -f1).* | head -1); cp $b /home/user/t2171/ 2>/dev/null; done ) & done; wait
