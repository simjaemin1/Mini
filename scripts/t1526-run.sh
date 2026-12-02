#!/usr/bin/env bash
# === scripts/t1526-run.sh — T1526 판 한 마디(끝 표시 · /tmp 따로 · 40분 끊김 · 끝 표시 있으면 건너뜀) [계측 카드] ===================
# (@regress 없음 — 러너 밖 · 판 도구 · `t1503-run.sh` rig 갈래를 본떠 새로 씀 · 있던 스크립트 손 0)
#   쓰는 법: [RAW=/var/tmp/t1526w] bash scripts/t1526-run.sh <tag> <arm> [K=V …]
#     arm   off = 손잡이 둘 끔(= main 제품) · on = T1503_DIST_KEEP=1 T1503_CLOSE_SLICE=1
#     K=V   zone=hanbando|nippon · day=<VILLAGE_DAY_MS>(없으면 제품 기본 24분) · series=<이름>(DB 폴더 $RAW/state/<이름> — 마디끼리 이어짐) · seg=<n>
#           secs=<봇 초> · fence=<p@초,r@초> · probe=0|1 · prof=0|1 · needs=<tag>(그 판 끝 표시가 설 때까지 기다림) · 나머지 = 존 env 그대로
#   끝 표시: $RAW/done/<tag>.done = "<종료코드> <초>" · 자료 $RAW/raw/<tag>/ (레포 밖) · 마디 1 은 series 폴더를 비우고 시작(갓 뜬 세계)
#   판이 끝나면 `t1526-prof.js` 가 샘플러 파일을 긴 일마다 "무엇을 불렀나"로 줄이고(longp.jsonl) 원 샘플러 파일은 지운다.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 2
RAW="${RAW:-/var/tmp/t1526w}"; tag="$1"; arm="$2"; shift 2
[ -e "$RAW/done/$tag.done" ] && { echo "skip $tag"; exit 0; }
zone=hanbando; day=""; series="$tag"; seg=1; secs=2100; fence=""; probe=1; prof=1; needs=""; extra=""
for kv in "$@"; do case "$kv" in
  zone=*) zone="${kv#zone=}";; day=*) day="${kv#day=}";; series=*) series="${kv#series=}";; seg=*) seg="${kv#seg=}";;
  secs=*) secs="${kv#secs=}";; fence=*) fence="${kv#fence=}";; probe=*) probe="${kv#probe=}";; prof=*) prof="${kv#prof=}";; needs=*) needs="${kv#needs=}";;
  *) extra="$extra $kv";; esac; done
if [ -n "$needs" ]; then while [ ! -e "$RAW/done/$needs.done" ]; do sleep 20; done; fi
D="$RAW/raw/$tag"; rm -rf "$D"; mkdir -p "$D" "$RAW/done"
S="$RAW/state/$series"; [ "$seg" = 1 ] && rm -rf "$S"; mkdir -p "$S"
PT="$RAW/tmp-$tag"; rm -rf "$PT"; mkdir -p "$PT"; chmod 1777 "$PT"
ARMENV=""
case "$arm" in off) ARMENV="";; on) ARMENV="T1503_DIST_KEEP=1 T1503_CLOSE_SLICE=1";; *) echo "arm?" >&2; exit 2;; esac
DAYENV=""; [ -n "$day" ] && DAYENV="VILLAGE_DAY_MS=$day"
t0=$(date +%s); rc=0
env T1526_OUT="$D" T1526_STATE="$S" T1526_ZONE="$zone" T1526_TAG="$tag" T1526_ARM="$arm" T1526_SEG="$seg" T1526_SECS="$secs" T1526_FENCE="$fence" \
  T1526_PROBE="$probe" T1526_PROF="$prof" T1526_CAP=2280 $ARMENV $DAYENV $extra \
  timeout --kill-after=60 40m unshare -n -p -m -f --kill-child --mount-proc bash -c "
    mount --bind $PT /tmp || exit 96
    python3 $ROOT/scripts/t853/uplo.py || exit 97
    cd $ROOT && TMPDIR=/tmp node scripts/t1526-rig.js" > "$D/run.log" 2>&1; rc=$?
if ls "$D"/prof/*.cpuprofile >/dev/null 2>&1; then
  node --max-old-space-size=6144 scripts/t1526-prof.js "$D" > "$D/prof.log" 2>&1 && rm -f "$D"/prof/*.cpuprofile
fi
gzip -f "$D"/zlog-*.txt 2>/dev/null
rm -rf "$PT" 2>/dev/null
echo "$rc $(( $(date +%s) - t0 ))" > "$RAW/done/$tag.done"
