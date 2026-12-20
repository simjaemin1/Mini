# T2248 판 — 밭 세계 팔 ㉣(= T2233 ㉣ : run32.sh on + `T1283_WOOD_DEMAND=1` + 저울 sw-hook) 날 760 · 마디 100날 · 관찰기 덧 T2241 vil-hook
#   다시 부르면 run32.sh 가 progress.json 으로 --resume. 판 DB · 체크포인트는 /dev/shm/t2248(상자 안).
D=/dev/shm/t2248; mkdir -p $D/obs
H=/home/user/Mini/계측
PRE_NO="--require $H/T2232_2026-12-14/sw-hook.cjs --require $H/T2241_2026-12-14/vil-hook.cjs" T2232_OUT=$D/obs/sw T2241_OBS=$D/obs/vil XENV="T1283_WOOD_DEMAND=1" \
  bash $H/T2232_2026-12-14/run32.sh $D on 760 100,200,300,400,500,600,700
