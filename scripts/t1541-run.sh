#!/usr/bin/env bash
# (@regress 없음 — 러너 밖 · T1541 판 돌리기 · 제품 무변)
# scripts/t1541-run.sh <tag> <kind> <arm> [K=V …]  — T1527 판 꼴(`t1527-run.sh` 의 fence · sbc)에 길 낡음 귀(`t1541-probe.js`)를 더한다
#   kind  fence = T1512 울타리 판(t577-server-run · 가상 시계 · 봇 8 · 시드 1020 · days=N · T577_ZONE=nippon 등 env)
#         pop   = 사람 판(t577-server-run · 판 자 빠른 시계(하루 250 ms) + 가상 시계 · 봇 0 · seed=S · days=N) — 인구 · 교역 · 품(하루 24분이면 400날이 판마다 네 시간 — 판 자 기본 시계로)
#         rfence = 실시계 울타리 판(가상 시계 없음 · 하루 60초 · days=N 기본 14 · 홀로)
#         sbc   = 서버 기준선 자(`--plan 1020:400` 날 지문)
#   arm   off = T1541_ROUTE_AGE 끔(= 오늘 제품) · on = T1541_ROUTE_AGE=1
#   K=V   diag=1 → T1541_DIAG=1(날마다 캐시 쌍 전부를 새 A* 와 맞댐 — 시간 판과 따로) · days=N · seed=S · plan=… · 나머지는 env
#   끝 표시: $RAW/done/<tag>.done = "<종료코드> <초>" · 자료 $RAW/raw/<tag>/
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 2
RAW="${RAW:-/var/tmp/t1541w}"; tag="$1"; kind="$2"; arm="$3"; shift 3
[ -e "$RAW/done/$tag.done" ] && { echo "skip $tag"; exit 0; }
D="$RAW/raw/$tag"; rm -rf "$D"; mkdir -p "$D" "$RAW/done"
PT="$RAW/tmp-$tag"; rm -rf "$PT"; mkdir -p "$PT"; chmod 1777 "$PT"
plan="1020:400"; base="계측/서버기준선_2026-12-08_land1117.json"; extra=""; days=""; seed="1020"
for kv in "$@"; do case "$kv" in plan=*) plan="${kv#plan=}";; days=*) days="${kv#days=}";; seed=*) seed="${kv#seed=}";; diag=1) extra="$extra T1541_DIAG=1";; *) extra="$extra $kv";; esac; done
case "$arm" in off) ARMENV="";; on) ARMENV="T1541_ROUTE_AGE=1";; *) echo "arm?" >&2; exit 2;; esac
P="--require $ROOT/scripts/t1541-probe.js"
t0=$(date +%s); rc=0
case "$kind" in
  sbc)
    env TMPDIR="$PT" T699_ROUTE_CACHE="$PT/rc" T1541_FP="$D/ap" NODE_OPTIONS="$P" $ARMENV $extra \
      timeout --kill-after=60 120m unshare -p -f --kill-child --mount-proc node scripts/server-baseline-check.js "$base" --plan "$plan" --vclock > "$D/run.log" 2>&1; rc=$?
    cp "$PT"/sbc-*/*.log "$D/" 2>/dev/null;;
  fence)
    env TMPDIR="$PT" T745_VCLOCK=1 VILLAGE_DAY_MS=1440000 T699_ROUTE_CACHE="$PT/rc" T1486_BOTS=8 T577_DIR="$PT" T577_TAG=sbc T577_PAR=1 T1512_OUT="$D/bots.json" T1503_FP="$D/fp" T1541_FP="$D/ap" \
      NODE_OPTIONS="--max-old-space-size=4608 $P --require $ROOT/scripts/t745-vclock.js --require $ROOT/scripts/t1512-bots.js --require $ROOT/scripts/t1503-fence-probe.js" $ARMENV $extra \
      timeout --kill-after=60 120m unshare -p -f --kill-child --mount-proc node scripts/t577-server-run.js "${days:-22}" "$seed" > "$D/run.log" 2>&1; rc=$?
    [ -f "$PT/sbc-$seed.json" ] && cp "$PT/sbc-$seed.json" "$D/sbc.json";;
  rfence)   # 실시계(가상 시계 없음 · 하루 60초) 울타리 판 — 틱 길이(벽시계)를 잰다 · 홀로 돌린다
    env TMPDIR="$PT" VILLAGE_DAY_MS=60000 T699_ROUTE_CACHE="$PT/rc" T1486_BOTS=8 T577_DIR="$PT" T577_TAG=sbc T577_PAR=1 T1512_OUT="$D/bots.json" T1503_FP="$D/fp" T1541_FP="$D/ap" \
      NODE_OPTIONS="--max-old-space-size=4608 $P --require $ROOT/scripts/t1512-bots.js --require $ROOT/scripts/t1503-fence-probe.js" $ARMENV $extra \
      timeout --kill-after=60 120m unshare -p -f --kill-child --mount-proc node scripts/t577-server-run.js "${days:-14}" "$seed" > "$D/run.log" 2>&1; rc=$?
    [ -f "$PT/sbc-$seed.json" ] && cp "$PT/sbc-$seed.json" "$D/sbc.json";;
  pop)
    env TMPDIR="$PT" T745_VCLOCK=1 T699_ROUTE_CACHE="$PT/rc" T577_DIR="$PT" T577_TAG=pop T577_PAR=1 T1541_FP="$D/ap" \
      NODE_OPTIONS="--max-old-space-size=4608 $P --require $ROOT/scripts/t745-vclock.js" $ARMENV $extra \
      timeout --kill-after=60 300m unshare -p -f --kill-child --mount-proc node scripts/t577-server-run.js "${days:-400}" "$seed" > "$D/run.log" 2>&1; rc=$?
    [ -f "$PT/pop-$seed.json" ] && cp "$PT/pop-$seed.json" "$D/pop.json";;
  *) echo "kind?" >&2; exit 2;;
esac
rm -rf "$PT" 2>/dev/null
echo "$rc $(( $(date +%s) - t0 ))" > "$RAW/done/$tag.done"
