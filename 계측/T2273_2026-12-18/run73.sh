# T2273 판 둘 — T2259 판틀(run59.sh = T2248 run48.sh + XENV) · 시드 1020 · 날 760 · 마디 100날 · 관찰기 덧 stock-hook(곳간 작물 · 씨)
#   bash run73.sh a   → /dev/shm/t2273a  Ⓐ ㉣ + T2259_SEED_ALL=1(= T2259 켬 판 다시 · 대조)
#   bash run73.sh b   → /dev/shm/t2273b  Ⓑ Ⓐ + T2273_SEED_FROM_STORE=1
#   다시 부르면 run32.sh 가 progress.json 으로 --resume. 판이 도는 동안 5분마다 obs/ 를 /mnt/project-files/T2273/<팔>/ 로 옮겨 적음(상자가 다시 켜져도 날 줄이 남게).
ARM=${1:-a}; H=/home/user/Mini/계측
if [ "$ARM" = a ]; then X="T1283_WOOD_DEMAND=1 T2259_SEED_ALL=1"; else X="T1283_WOOD_DEMAND=1 T2259_SEED_ALL=1 T2273_SEED_FROM_STORE=1"; fi
D=/dev/shm/t2273$ARM; P=/mnt/project-files/T2273/$ARM; mkdir -p $D/obs $P
( while true; do cp -r $D/obs/. $P/ 2>/dev/null; [ -f $D/run/progress.json ] && cp $D/run/progress.json $P/ 2>/dev/null; [ -f $D/done ] && break; sleep 300; done ) &
SY=$!
PRE_NO="--require $H/T2232_2026-12-14/sw-hook.cjs --require $H/T2241_2026-12-14/vil-hook.cjs --require $H/T2273_2026-12-18/stock-hook.cjs" T2232_OUT=$D/obs/sw T2241_OBS=$D/obs/vil T2273_OBS=$D/obs/stock XENV="$X" \
  bash $H/T2232_2026-12-14/run32.sh $D on 760 100,200,300,400,500,600,700
echo "EXIT $?" >> $D/exit.txt; touch $D/done; cp -r $D/obs/. $P/; cp $D/exit.txt $P/; kill $SY 2>/dev/null
