# T2164 덧: 넷 켬 + 평년값 끔 · 켬 · 1월 밤(econ 날 315) 실제 시계 한 밤 — 광산6(1020 켬 날 300 ~ 399 화덕 1 밑 날 가장 많음) 곁 내 움집 넷
#   ff-off · ff-on = 땔감 켬 판(T1565_FIRE_FUEL=1 · 틀: 내 움집 화덕에 통나무를 넣는 길은 이 손잡이에서만) · base-on = 끔 기본 대조(내 움집 화덕 공짜 불 · 평년값 켬)
cd /home/user/Mini
export T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1 T2164_VIL=광산6 T2164_DAY=315 T2164_PH0=0.42 T2164_NIGHTMIN=22
for arm in ff-off ff-on base-on; do
  rm -f /dev/shm/t2164nv/$arm.db*
  case $arm in *-on) export T2147_HANBANDO_NORMALS=1;; *) unset T2147_HANBANDO_NORMALS;; esac
  case $arm in ff-*) export T2164_FF=1;; *) export T2164_FF=0;; esac
  s=$(date +%s); timeout 2400 node --experimental-sqlite 계측/T2164_2026-12-13/own-hut.js /dev/shm/t2164nv/$arm.db 계측/T2164_2026-12-13/nv-$arm.json > /home/user/t2164/nv-$arm.log 2>&1
  echo "$arm rc=$? $(( $(date +%s)-s ))s" >> /home/user/t2164/nv.sum
done
echo NVDONE >> /home/user/t2164/nv.sum
