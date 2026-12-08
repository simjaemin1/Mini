#!/usr/bin/env bash
# (@regress 없음 — 러너 밖 · T1527 판 돌리기 · 제품 무변)
# scripts/t1527-run.sh <tag> <kind> <arm> [K=V …]  — T1503 판 꼴(`t1503-run.sh` 의 fence · sbc)에 길 상자 귀(`t1527-probe.js`)를 더한다
#   kind  fence = T1512 울타리 판(t577-server-run · 가상 시계 · 봇 8 · 시드 1020 · days=N · T577_ZONE=nippon 등 env)
#         sbc   = 서버 기준선 자(`--plan 1020:400` 날 지문)
#   arm   off = T1527_ROUTE_KEEP 끔(= 오늘 제품) · keep = T1527_ROUTE_KEEP=1
#   K=V   full=1 → T1527_FULL=1(날마다 전수 맞댐 · 시간 판과 따로 돈다) · days=N · plan=… · 나머지는 env
#   끝 표시: $RAW/done/<tag>.done = "<종료코드> <초>" · 자료 $RAW/raw/<tag>/
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 2
RAW="${RAW:-/var/tmp/t1527w}"; tag="$1"; kind="$2"; arm="$3"; shift 3
[ -e "$RAW/done/$tag.done" ] && { echo "skip $tag"; exit 0; }
D="$RAW/raw/$tag"; rm -rf "$D"; mkdir -p "$D" "$RAW/done"
PT="$RAW/tmp-$tag"; rm -rf "$PT"; mkdir -p "$PT"; chmod 1777 "$PT"
plan="1020:400"; base="계측/서버기준선_2026-12-08_land1117.json"; extra=""; days=""
for kv in "$@"; do case "$kv" in plan=*) plan="${kv#plan=}";; days=*) days="${kv#days=}";; full=1) extra="$extra T1527_FULL=1";; *) extra="$extra $kv";; esac; done
case "$arm" in off) ARMENV="";; keep) ARMENV="T1527_ROUTE_KEEP=1";; *) echo "arm?" >&2; exit 2;; esac
P="--require $ROOT/scripts/t1503-probe.js --require $ROOT/scripts/t1527-probe.js"
t0=$(date +%s); rc=0
case "$kind" in
  sbc)
    env TMPDIR="$PT" T699_ROUTE_CACHE="$PT/rc" T1503_OUT="$D/probe" T1527_FP="$D/rk" NODE_OPTIONS="$P" $ARMENV $extra \
      timeout --kill-after=60 90m unshare -p -f --kill-child --mount-proc node scripts/server-baseline-check.js "$base" --plan "$plan" --vclock > "$D/run.log" 2>&1; rc=$?
    cp "$PT"/sbc-*/*.log "$D/" 2>/dev/null;;
  fence)
    env TMPDIR="$PT" T745_VCLOCK=1 VILLAGE_DAY_MS=1440000 T699_ROUTE_CACHE="$PT/rc" T1486_BOTS=8 T577_DIR="$PT" T577_TAG=sbc T577_PAR=1 T1512_OUT="$D/bots.json" T1503_FP="$D/fp" T1503_OUT="$D/probe" T1527_FP="$D/rk" \
      NODE_OPTIONS="--max-old-space-size=4608 $P --require $ROOT/scripts/t745-vclock.js --require $ROOT/scripts/t1512-bots.js --require $ROOT/scripts/t1503-fence-probe.js" $ARMENV $extra \
      timeout --kill-after=60 90m unshare -p -f --kill-child --mount-proc node scripts/t577-server-run.js "${days:-22}" 1020 > "$D/run.log" 2>&1; rc=$?
    [ -f "$PT/sbc-1020.json" ] && cp "$PT/sbc-1020.json" "$D/sbc.json";;
  *) echo "kind?" >&2; exit 2;;
esac
rm -rf "$PT" 2>/dev/null
echo "$rc $(( $(date +%s) - t0 ))" > "$RAW/done/$tag.done"
