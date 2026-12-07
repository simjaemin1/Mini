#!/bin/bash
# T1694 — (t1674-run.sh 사본 · LEAVE 값을 그대로 넘긴다(A = 팔 Ⓐ) · 기본 OUTROOT /root/t1694runs) · 옛 머리: T1674 — (t1666-run.sh 사본 · LEAVE74=1 자리에 t1674-leave 탐침 · 기본 OUTROOT /root/t1674runs) · 옛 머리: (t1656-run.sh 사본 · RECOUNT=1 자리에 t1666-recount 탐침) 라이브 판틀(t1652-run.sh 와 같다) + 앞날 장부(`T1452_SHADOW=1` — 장부만 곁에서 꾸린다 · 끔 판은 세계 그대로 · 켬 판은 가 가 읽는다) + (RECOUNT=1) 다시 셈 탐침
# 인자: 지도(old|new) 시드 문(on|off) 꼬리표 · env DAYS(기본 400) · OUTROOT(기본 /root/t1666runs) · T1586W(나무 뿌리 · 기본 /root/t1641w) · LEAVE(1 = T1641_LEAVE_MBMC 켬) · LEDGER(기본 1) · RECOUNT(1 = t1656-recount 탐침)
MAP=$1; SEED=$2; DOOR=$3; TAG=$4; DAYS=${DAYS:-400}
WT=${T1586W:-/root/t1641w}/$MAP; S=$WT/scripts; R=${OUTROOT:-/root/t1694runs}; HERE=$(cd "$(dirname "$0")" && pwd)
D=$R/srv/$MAP-$SEED-$DOOR-$TAG; mkdir -p $D/tmp $R/rc-$MAP-L${LANE:-1}; find $D -maxdepth 1 -type f -delete
cd $WT
unset T1822_PATH_OUT T1796_STONE_OUT T1792_OUT T1781_OUT T1778_OUT T1770_OUT T1532_EPS T1532_EPS_VIL T1297_BIRTH_FOOD T1306_BIRTH_GRADE T1449_NUDGE T1641_LEAVE_MBMC T1452_SHADOW T1656_OUT T1666_OUT T1666_ARR T1674_OUT
export VILLAGE_CARAVAN_MAX=0 T577_DIR=$D T577_TAG=run T577_PAR=1 T745_VCLOCK=1 T699_ROUTE_CACHE=$R/rc-$MAP-L${LANE:-1} TMPDIR=$D/tmp
export T1449_CURVE_OUT=$D/curve.json T1641_OUT=$D/probe.json.gz
if [ "$DOOR" = on ]; then export T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1; fi
[ "${LEAVE:-0}" != 0 ] && export T1641_LEAVE_MBMC=$LEAVE   # ★[T1694] 1 = 종전 켬 · A = 켬 + 팔 Ⓐ
[ "${LEDGER:-1}" = 1 ] && export T1452_SHADOW=1
REQ="--require $S/t745-vclock.js --require $S/t1449-vil-curve.cjs --require $HERE/t1641-probe.cjs"
[ "${OVER:-0}" = 1 ] && { export T1666_ARR=$D/arr.json.gz; REQ="$REQ --require $HERE/t1666-over.cjs"; }   # ★[T1666 덧붙임] 닿음 줄(넘침 표)
[ "${RECOUNT:-0}" = 1 ] && { export T1666_OUT=$D/recount66.json.gz; REQ="$REQ --require $HERE/t1666-recount.cjs"; }
[ "${LEAVE74:-0}" = 1 ] && { export T1674_OUT=$D/leave74.json.gz; REQ="$REQ --require $HERE/t1674-leave.cjs"; }   # ★[T1674] 떠남 셈 속 칸 · 짐 넣은 넘침
[ "${FOOD70:-0}" = 1 ] && { export T1770_OUT=$D/food70.json.gz; REQ="$REQ --require $HERE/t1770-food.cjs"; }   # ★[T1770] 먹을 것 원천 · 먹은 양 · 빚(읽기만)
[ "${FARM78:-0}" = 1 ] && { export T1778_OUT=$D/farm78.json.gz; REQ="$REQ --require $HERE/t1778-farm.cjs"; }   # ★[T1778] 농부 곱 항 · 도구 · 실제 들여옴(읽기만)
[ "${JOB81:-0}" = 1 ] && { export T1781_OUT=$D/job81.json.gz; REQ="$REQ --require $HERE/t1781-job.cjs"; }   # ★[T1781] 직업을 바꾸는 줄 · 읽은 값 · 옮김 · 도구 캐러밴(읽기만)
[ "${IMP92:-0}" = 1 ] && { export T1792_OUT=$D/imp92.json.gz; REQ="$REQ --require $HERE/t1792-imp.cjs"; }   # ★[T1792] 곳간에 닿은 들여옴 · 길 위 제 짐(읽기만)
[ "${STONE96:-0}" = 1 ] && { export T1796_STONE_OUT=$D/stone96.json.gz; REQ="$REQ --require $HERE/t1796-stone.cjs"; }   # ★[T1796] 곳간 돌이 드나드는 줄 · 돌 목표 항(읽기만)
[ "${PATH22:-0}" = 1 ] && { export T1822_PATH_OUT=$D/path22.json.gz; REQ="$REQ --require $HERE/t1822-path.cjs"; }   # ★[T1822] 돌 짐의 길 · 원정 값(읽기만)
export NODE_OPTIONS="--max-old-space-size=3072 $REQ"
T0=$(date +%s)
node scripts/t577-server-run.js $DAYS $SEED > $D/run.log 2>&1
rc=$?
[ -f $D/curve.json ] && gzip -f $D/curve.json
find $D -maxdepth 1 -name "*.db*" -type f -delete; [ -f $D/run-$SEED.log ] && gzip -f $D/run-$SEED.log
echo "$(date -u +%FT%TZ) $MAP-$SEED-$DOOR-$TAG rc=$rc $(( $(date +%s)-T0 ))s days=$DAYS leave=${LEAVE:-0} ledger=${LEDGER:-1} recount=${RECOUNT:-0} over=${OVER:-0} leave74=${LEAVE74:-0} lane=${LANE:-1}" >> $R/done.txt
find $D/tmp -type f -delete 2>/dev/null
exit $rc
