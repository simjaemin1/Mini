#!/usr/bin/env bash
# === scripts/t1551-run.sh — `t1543-run.sh` 사본 · 팔 off = T1551_PAIR_SLICE=0 · on = =1 [T1551](끝 표시 · /tmp 따로 · 40분 끊김 · 끝 표시 있으면 건너뜀) [계측 카드] ============
# (@regress 없음 — 러너 밖 · 판 도구 · `t1526-run.sh` 를 본떠 새로 씀 · 있던 스크립트 손 0)
#   쓰는 법: [RAW=/var/tmp/t1543w] bash scripts/t1543-run.sh <tag> <arm> src=<체크포인트 날> [K=V …]
#     arm   off = 손잡이 둘 끔(= main 제품) · on = T1503_DIST_KEEP=1 T1503_CLOSE_SLICE=1
#     src=<날>   $RAW/save/d<날>/ck 의 DB 를 이 판 일터로 복사해 되살린다(저장본은 안 바뀐다)
#     K=V   day=<VILLAGE_DAY_MS>(없으면 제품 기본 24분) · jump=<날>(서버를 그만큼 내려 둔 듯 벽시계를 민다 · 기본 0) · ndays=<기다릴 도적 하루 수 · 기본 1>
#           cap=<초 · 기본 1500> · fence=1(봇이 T1526 같은 자리에 울타리 하나) · keep=<이름>(끝 저장을 $RAW/save/d<이름> 으로 남김) · ear=0(길 찾기 귀 없이) · 나머지 = 존 env 그대로
#   끝 표시: $RAW/done/<tag>.done = "<종료코드> <초>" · 자료 $RAW/raw/<tag>/ (레포 밖)
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
RAW="${RAW:-/var/tmp/t1551}"; tag="$1"; arm="$2"; shift 2
[ -e "$RAW/done/$tag.done" ] && { echo "skip $tag"; exit 0; }
src=""; day=""; jump=0; ndays=1; cap=1500; fence=0; keep=""; ear=1; extra=""
for kv in "$@"; do case "$kv" in
  src=*) src="${kv#src=}";; day=*) day="${kv#day=}";; jump=*) jump="${kv#jump=}";; ndays=*) ndays="${kv#ndays=}";; cap=*) cap="${kv#cap=}";; fence=*) fence="${kv#fence=}";; keep=*) keep="${kv#keep=}";; ear=*) ear="${kv#ear=}";;
  *) extra="$extra $kv";; esac; done
D="$RAW/raw/$tag"; rm -rf "$D"; mkdir -p "$D" "$RAW/done"
S="$RAW/state/$tag"; rm -rf "$S"; mkdir -p "$S"
PT="$RAW/tmp-$tag"; rm -rf "$PT"; mkdir -p "$PT"; chmod 1777 "$PT"
ARMENV=""
case "$arm" in off) ARMENV="T1551_PAIR_SLICE=0";; on) ARMENV="T1551_PAIR_SLICE=1";; *) echo "arm?" >&2; exit 2;; esac
DAYENV=""; [ -n "$day" ] && DAYENV="VILLAGE_DAY_MS=$day"
t0=$(date +%s); rc=0
env T1543_OUT="$D" T1543_STATE="$S" T1543_SRC="$RAW/save/d$src/ck" T1543_TAG="$tag" T1543_ARM="$arm" T1543_JUMP="$jump" T1543_NDAYS="$ndays" T1543_CAP="$cap" T1543_FENCE="$fence" T1543_KEEP="$keep" T1543_EAR_OFF="$([ "$ear" = 0 ] && echo 1 || echo 0)" \
  $ARMENV $DAYENV $extra \
  timeout --kill-after=60 60m unshare -n -p -m -f --kill-child --mount-proc bash -c "
    mount --bind $PT /tmp || exit 96
    python3 $ROOT/scripts/t853/uplo.py || exit 97
    cd $ROOT && TMPDIR=/tmp node 계측/T1572_2026-12-03/q3/q3-rig.js" > "$D/run.log" 2>&1; rc=$?
gzip -f "$D"/zlog-*.txt 2>/dev/null
rm -rf "$PT" "$S" 2>/dev/null
echo "$rc $(( $(date +%s) - t0 ))" > "$RAW/done/$tag.done"
