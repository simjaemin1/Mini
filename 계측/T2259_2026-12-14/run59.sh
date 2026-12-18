# T2259 판 — T2248 판틀(run48.sh) 그대로 + 켬 `T2259_SEED_ALL=1` · 날 760 · 마디 100날(날 500 에서 한 번 손으로 이어 띄움 — T2248 과 같은 꼴)
#   bash run59.sh on   → /dev/shm/t2259on  (켬 · 760날)
#   bash run59.sh off  → /dev/shm/t2259off (끔 지문 · 200날 · T2248 날 99 · 199 와 견줌)
#   다시 부르면 run32.sh 가 progress.json 으로 --resume.
ARM=${1:-on}; H=/home/user/Mini/계측
if [ "$ARM" = on ]; then D=/dev/shm/t2259on; X="T1283_WOOD_DEMAND=1 T2259_SEED_ALL=1"; N=760; CUT=100,200,300,400,500,600,700
else D=/dev/shm/t2259off; X="T1283_WOOD_DEMAND=1"; N=200; CUT=100; fi
mkdir -p $D/obs
PRE_NO="--require $H/T2232_2026-12-14/sw-hook.cjs --require $H/T2241_2026-12-14/vil-hook.cjs" T2232_OUT=$D/obs/sw T2241_OBS=$D/obs/vil XENV="$X" \
  bash $H/T2232_2026-12-14/run32.sh $D on $N $CUT
