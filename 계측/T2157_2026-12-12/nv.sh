# T2157 덧: 넷 켬 + 평년값 끔 · 켬 · 1월 밤(econ 날 315) 실제 시계 한 밤 — T2117 night-vil 판틀 그대로(광산1 = 땔감 0 마을 · 불 꺼진 집)
cd /home/user/Mini
export T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1 T2117_DAY=315 T2117_PH0=0.42 T2117_NIGHTMIN=22
for arm in off on; do
  rm -f /dev/shm/t2157nv/nv-$arm.db*
  if [ $arm = on ]; then export T2147_HANBANDO_NORMALS=1; else unset T2147_HANBANDO_NORMALS; fi
  s=$(date +%s); timeout 2400 node --experimental-sqlite 계측/T2117_2026-12-12/night-vil.js /dev/shm/t2157nv/nv-$arm.db 계측/T2157_2026-12-12/nv2-$arm.json > /home/user/t2157/nv2-$arm.log 2>&1
  echo "$arm rc=$? $(( $(date +%s)-s ))s" >> /home/user/t2157/nv2.sum
done
echo NVDONE >> /home/user/t2157/nv2.sum
