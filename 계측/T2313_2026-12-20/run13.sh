# T2313 판 — T2273 몸 판틀(run73.sh · 밭 세계 몸 무제한 · 가상 시계 · 관찰기 sw · vil · stock) · 시드 · 팔 · 날
#   bash run13.sh <시드> <off|on> <날> [끊는 날 쉼표]   → /dev/shm/t2313-<시드>-<팔>
#   off = T1283_WOOD_DEMAND=1 T2259_SEED_ALL=1(T2273 Ⓐ) · on = off + T2273_SEED_FROM_STORE=1(Ⓑ)
#   마디 ck 가 바뀌면 ck+progress 를 /mnt/project-files/T2313/<시드>-<팔>/ck.tgz 로 · obs 도 5분마다(상자가 다시 켜지면 거기서 풀어 다시 부름 = --resume)
set -u; S=$1; ARM=$2; DAYS=$3; CUTS=${4:-100,200,300}; H=/home/user/Mini/계측   # run32s 둘째 인수 on = 밭 세계 팔(손잡이 아님)
X="T1283_WOOD_DEMAND=1 T2259_SEED_ALL=1"; [ "$ARM" = on ] && X="$X T2273_SEED_FROM_STORE=1"
D=/dev/shm/t2313-$S-$ARM; P=/mnt/project-files/T2313/$S-$ARM; mkdir -p $D/obs $P
rm -f $D/done
( last=""; while true; do cp -r $D/obs/. $P/obs/ 2>/dev/null || { mkdir -p $P/obs; cp -r $D/obs/. $P/obs/; }
    c=$(grep -o '"ck": [0-9]*' $D/run/progress.json 2>/dev/null | grep -o '[0-9]*$')
    if [ -n "$c" ] && [ "$c" != "$last" ] && [ -d $D/run/ck ]; then sleep 30; tar czf $P/ck.tmp.tgz -C $D/run ck progress.json && mv $P/ck.tmp.tgz $P/ck.tgz && echo "$c" > $P/ck.day; last=$c; fi
    [ -f $D/done ] && break; sleep 120; done ) &
SY=$!
SEED=$S PRE_NO="--require $H/T2232_2026-12-14/sw-hook.cjs --require $H/T2241_2026-12-14/vil-hook.cjs --require $H/T2273_2026-12-18/stock-hook.cjs --require $H/T2313_2026-12-20/war-hook.cjs" T2313_WAR=$D/obs/war T2232_OUT=$D/obs/sw T2241_OBS=$D/obs/vil T2273_OBS=$D/obs/stock XENV="$X" \
  bash $H/T2313_2026-12-20/run32s.sh $D on $DAYS $CUTS
echo "EXIT $? $(date -u +%FT%T)" >> $D/exit.txt; touch $D/done; sleep 2; kill $SY 2>/dev/null; mkdir -p $P/obs; cp -r $D/obs/. $P/obs/; cp $D/exit.txt $D/run/progress.json $P/ 2>/dev/null
