#!/usr/bin/env bash
# === scripts/pm-land-gate.sh — 착지 게이트 한 줄 명령 [T2267 · PM] =====================================
# (@regress 없음 — 러너 밖 · PM 착지 게이트 · 제품 0 · 합치기 · 푸시 · 족보 쓰기를 하지 않는다)
#
# ★무엇: PM 이 착지마다 손으로 사슬을 엮던 게이트(지시 T2267 "지금 PM 이 손으로 하는 것" 1 ~ 7)를 한 줄로 띄우고,
#   요약 한 장(`<로그 폴더>/gate-summary.md` — 단계마다 한 줄 · ✓ ✗ · 수 · 걸린 초)만 읽게 한다.
# ★쓰는 법:
#   bash scripts/pm-land-gate.sh <착지 나무> --base <main 해시> [--seeds 1020,7,42] [--days 400]
#        [--canon <정본 json>] [--revert 'K=V K2=V2' --old-canon <옛 정본 json>] [--lab]
#        [--e2e-extra a.js,b.js] [--harness a.js,b.js] [--solo t1827,resume-full,…]
#        [--stage A|B|C|ci|after] [--sha <ci 볼 해시>] [--land <착지 해시>] [--log <폴더>] [--redo A|B|C|all]
#        [--opday <운영 하루 기준선 json>] [--no-opday]
#   종료 코드: 모두 ✓ = 0 · ✗ 있음 = 1 · 인자 오류 = 2 · 단계 시간 상한(95분)에 닿아 멈춤 = 3(같은 명령을 다시 띄우면 이어 간다).
# ★단계(한 단계 100분 안 · 기본은 A → B → C 차례로):
#   A  1 손잡이 찾기 · 2 고른 하네스(분류표 core·srv·long 밖 + 만진 것 · 혼자 돌 것은 C 로) 하나씩 · 3 정본(--vclock --plan --par 2). 정본과 하네스가 나란히(무거운 것 둘).
#      3b ★[T2302] opday = 운영 하루 짧은 판(`server-baseline-check --op-day --vclock` · 1020 · 42 × 6날 · 약 5분) — 정본 **뒤**에 같은 줄에서(나란히 아님).
#         정본 판틀(하루 250 ms · 몸 1)은 켬 기본 T1444(남는 시간 일)를 안 겪는다(T2300) — 이 판은 겪는다(`T1422_LEISURE=idle` 이면 ✗ · T2302 미끼).
#         기준선 = `--opday <json>` 또는 착지 나무의 `계측/서버기준선_2026-12-18_opday.json` · 없으면 ⚠(옛 나무) · `--no-opday` 면 안 돈다(요약에 ⚠ 한 줄).
#         --revert 가 있으면 되돌림 env 를 같이 싣지 않는다(정본이 바뀌는 착지는 opday 도 갈릴 수 있다 — ✗ 면 PM 이 읽고 기준선을 다시 굽는다).
#   B  4-0 하네스 규약 lint(`test-harness-lint` · ✗ 면 규약 · 파일을 요약에) · 4 번들 `--check` · 랩 fp200(main 나무 ↔ 착지 나무 · --revert 면 착지 쪽에 되돌림 env) · [--lab: 랩 800날 여덟 수] · 5 e2e 여섯 + 덧 · test-ci-list.
#      --revert + --old-canon 이면 되돌림 env 로 옛 정본을 같은 판으로 견준다(정본과 같이 나란히 · 무거운 것 둘).
#   C  혼자 돌 실제 시계 하네스(t1827 · route-persist · t1970-resume-full · t2097-resume-at-stop 가운데 고른 것 · 또는 --solo 로 준 것) — 아무것도 같이 안 띄운다.
#   ci  6 `gh api` REST check-runs → 빨강 잡 → 로그에서 RC≠0 하네스 이름 · 긴 판 잡이 잘렸으면 못 돈 하네스.   (GraphQL 은 이 상자에서 안 된다)
#   after 7 합친 뒤 main 나무에서(`<착지 나무>` 자리에 main 나무) `git diff HEAD <착지 해시> --stat -- server sim scripts .github lab public` 가 빔. `--land` 필수.
# ★이어 돌기: 끝난 단계(✓ ✗ ⚠ 모두)는 `<로그 폴더>/stamp/` 표지 파일을 남겨 다시 안 돈다. 상자가 다시 떠도 같은 명령으로 이어 간다
#   (정본 한 판이 도는 중에 죽으면 그 판만 처음부터). 다시 재려면 `--redo A` (그 단계 표지를 지운다).
# ★정본 json: `--canon` 으로 주거나, 없으면 착지 나무 `인계/공통.md` 의 "지금 정본" 줄 가운데 "옛 줄" 아닌 첫 줄에서 `계측/서버기준선_*.json` 을 찾는다.
# ★로그 폴더 기본: ${GATE_LOG_ROOT:-/home/user/gate-logs(없으면 $HOME/gate-logs)}/<착지 나무 이름>-<base 앞 9자> (상자 재시작에 살아남는 디스크 쪽).
# ★끊는 곳: 하네스 하나는 TIMEOUT_SEC=3000(t1827 만 6600) · 정본 한 판 6000초 · 그 밖 한 단계는 새 일을 95분 뒤엔 안 띄운다.
# ★dmesg 에 OOM 줄이 새로 보이면 요약에 적는다(못 읽으면 그 말을 적는다).
set -u
export LC_ALL=C.UTF-8   # cut -c 가 한글을 반 토막 내지 않게

SELF_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
usage() { sed -n '4,13p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//' >&2; exit 2; }

TREE=""; BASE=""; SEEDS="1020,7,42"; DAYS=400; CANON=""; REVERT=""; OLDCANON=""; LAB=0
E2E_EXTRA=""; HARN_EXTRA=""; SOLO=""; STAGE=""; SHA=""; LAND=""; LOG=""; REDO=""; OPDAY=""; NO_OPDAY=0
while [ $# -gt 0 ]; do
  case "$1" in
    --base) BASE="${2:-}"; shift 2;; --seeds) SEEDS="${2:-}"; shift 2;; --days) DAYS="${2:-}"; shift 2;;
    --canon) CANON="${2:-}"; shift 2;; --revert) REVERT="${2:-}"; shift 2;; --old-canon) OLDCANON="${2:-}"; shift 2;;
    --lab) LAB=1; shift;; --e2e-extra) E2E_EXTRA="${2:-}"; shift 2;; --harness) HARN_EXTRA="${2:-}"; shift 2;;
    --solo) SOLO="${2:-}"; shift 2;; --stage) STAGE="${2:-}"; shift 2;; --sha) SHA="${2:-}"; shift 2;;
    --land) LAND="${2:-}"; shift 2;; --log) LOG="${2:-}"; shift 2;; --redo) REDO="${2:-}"; shift 2;;
    --opday) OPDAY="${2:-}"; shift 2;; --no-opday) NO_OPDAY=1; shift;;
    -h|--help) usage;; --*) echo "모르는 옵션: $1" >&2; usage;;
    *) if [ -z "$TREE" ]; then TREE="$1"; else echo "나무가 둘이다: $1" >&2; usage; fi; shift;;
  esac
done
[ -n "$TREE" ] && [ -d "$TREE/.git" -o -f "$TREE/.git" ] || { echo "착지 나무가 아니다: '$TREE'" >&2; usage; }
TREE="$(cd "$TREE" && pwd)"
[ "$STAGE" = after ] && [ -z "$BASE" ] && BASE="$(git -C "$TREE" rev-parse HEAD)"
[ -n "$BASE" ] || { echo "--base <main 해시> 필수" >&2; usage; }
BASE="$(git -C "$TREE" rev-parse --verify -q "$BASE^{commit}")" || { echo "--base 를 못 읽는다" >&2; exit 2; }
[ -z "$REVERT" ] || [ -n "$OLDCANON" ] || { echo "--revert 는 --old-canon 과 함께" >&2; exit 2; }
case "$STAGE" in ''|A|B|C|ci|after) ;; *) echo "--stage 는 A|B|C|ci|after" >&2; exit 2;; esac
case "$DAYS" in ''|*[!0-9]*) echo "--days 는 정수" >&2; exit 2;; esac
HEAD_SHA="$(git -C "$TREE" rev-parse HEAD)"
[ -n "$LOG" ] || LOG="${GATE_LOG_ROOT:-$([ -w /home/user ] && echo /home/user || echo "$HOME")/gate-logs}/$(basename "$TREE")-${BASE:0:9}"
mkdir -p "$LOG/stamp" || exit 2
LOG="$(cd "$LOG" && pwd)"; STAMP="$LOG/stamp"
STAGE_BUDGET=$((95 * 60))      # 새 일을 이 초 뒤엔 안 띄운다(한 단계 100분 안)
HARN_TIMEOUT=3000
PLAN="$(echo "$SEEDS" | tr ',' '\n' | sed "s/\$/:$DAYS/" | paste -sd, -)"

# 나무에 node_modules 가 없으면(새 worktree) 이 레포 것을 잇는다(.gitignore `**/node_modules` 가 가린다)
link_nm() { [ -e "$1/node_modules" ] || { [ -d "$SELF_ROOT/node_modules" ] && ln -s "$SELF_ROOT/node_modules" "$1/node_modules"; }; }
link_nm "$TREE"

# ── 표지 · 요약 ───────────────────────────────────────────────────────────────────
#   표지 한 줄 = 요약 한 줄. 파일 이름 = <순서>_<id> (순서 A10 · B20 … 은 글자순 = 단계 차례)
rebuild() {
  local f="$LOG/gate-summary.md" tmpf="$LOG/.gate-summary.$$"
  { echo "# 착지 게이트 요약 — $(basename "$TREE")"
    echo "- 착지 나무 $TREE · HEAD ${HEAD_SHA:0:9} · base ${BASE:0:9} · 시드 $SEEDS · $DAYS날${CANON:+ · 정본 $CANON}${REVERT:+ · 되돌림 $REVERT}"
    echo "- 갱신 $(date '+%F %T')  (✓ 통과 · ✗ 실패 · ⚠ 유보/멈춤 — 줄 끝은 걸린 초)"
    echo
    for s in "$STAMP"/*_*; do [ -f "$s" ] && cat "$s"; done
    if [ -f "$LOG/notes.md" ]; then echo; cat "$LOG/notes.md"; fi
  } > "$tmpf" && mv -f "$tmpf" "$f"
}
note() { echo "- ⚠ $*" >> "$LOG/notes.md"; }
stamp() { # stamp <순서> <id> <✓|✗|⚠> <이름> <수> <초> — 표지를 쓰고 요약을 바로 고쳐 쓴다(도는 중에도 tail -n 3 으로 본다)
  printf -- '- %s `%s` · %s · %s · %s초\n' "$3" "$2" "$4" "${5:-—}" "$6" > "$STAMP/$1_$2"; rebuild; }
stamped() { [ -f "$STAMP/$1_$2" ]; }

START_TS=$(date +%s)
over_budget() { [ $(( $(date +%s) - START_TS )) -ge "$STAGE_BUDGET" ]; }
CUT=0
cut_note() { if [ "$CUT" = 0 ]; then CUT=1; echo "- ⚠ 단계 시간 상한(95분)에 닿아 멈춤 — 같은 명령을 다시 띄우면 이어 간다 (남은 일: $1)" >> "$LOG/notes.md"; fi; }

# step <순서> <id> <이름> <시한초> <수 세는 함수> <명령…>  — 나무 안에서 돌린다 · 표지가 있으면 건너뛴다
step() {
  local ord="$1" id="$2" label="$3" to="$4" cf="$5"; shift 5
  stamped "$ord" "$id" && return 0
  local lg="$LOG/$id.log" t0 rc sec mark cnt
  t0=$(date +%s)
  ( cd "$TREE" && timeout "$to" "$@" ) > "$lg" 2>&1; rc=$?
  sec=$(( $(date +%s) - t0 ))
  cnt="$($cf "$lg" "$rc")"
  case "$rc" in 0) mark="✓";; 75) mark="⚠"; cnt="$cnt · RC=75 유보";; 124|137) mark="✗"; cnt="$cnt · RC=$rc 시한/죽임";; *) mark="✗"; cnt="$cnt · RC=$rc";; esac
  stamp "$ord" "$id" "$mark" "$label" "$cnt" "$sec"
  return 0
}
# 수 세는 함수들 — (로그 · rc) → 한 줄
cf_none() { echo ""; }
cf_regress() { local p f; p="$(grep -E '^  통과 [0-9]+' "$1" | tail -1 | sed -E 's/^  통과 ([0-9]+).*/\1/')"; f="$(grep -E '^  실패 [0-9]+' "$1" | tail -1 | sed -E 's/^  실패 ([0-9]+): ?(.*)/\1 \2/')"
  [ -z "$p" ] && { echo "러너 요약 없음(크래시) · 끝: $(grep -v '^\s*$' "$1" | tail -n 1 | cut -c1-80)"; return; }
  case "$f" in ''|'0 없음'|0) f=0;; esac
  echo "통과 $p · 실패 $f"; }
cf_sbc() { grep -E '^=== ' "$1" | tail -1 | sed -E 's/^=== (.*) ===$/\1/' | cut -c1-120; }
cf_bundle() { tail -n 1 "$1" | cut -c1-100; }
cf_cmp() { tail -n 1 "$1" | cut -c1-160; }
# lint: 통과 · 실패 수 + ✗ 줄마다 규약 번호와 걸린 파일(덧말) — 셋까지 · 줄마다 110자
cf_lint() { local h x; h="$(grep -E '^=== [0-9]+건 중' "$1" | tail -1 | sed -E 's/^=== (.*) ===$/\1/')"
  [ -z "$h" ] && { echo "결과 줄 없음(크래시) · 끝: $(grep -v '^\s*$' "$1" | tail -n 1 | cut -c1-80)"; return; }
  x="$(grep -E '^  ✗ ' "$1" | head -3 | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{console.log(s.split("\n").filter(Boolean).map(l=>{l=l.replace(/^  ✗ /,"");const i=l.indexOf("  ");const rule=(l.match(/[①-⑳][a-z]?|^[^ ]+/)||[""])[0];const files=i>0?l.slice(i+2):"";return [...(rule+" "+(files||l))].slice(0,110).join("")}).join(" ¦ "))})')"
  echo "$h${x:+ · ✗ $x}"; }

# ── dmesg OOM ─────────────────────────────────────────────────────────────────────
oom_count() { dmesg 2>/dev/null | grep -c -i -E 'out of memory|oom-kill|killed process'; }
OOM0="$(oom_count)"; DMESG_OK=1; dmesg >/dev/null 2>&1 || DMESG_OK=0
oom_check() {
  if [ "$DMESG_OK" = 0 ]; then grep -q 'dmesg 못 읽음' "$LOG/notes.md" 2>/dev/null || note "dmesg 못 읽음 — OOM 줄을 못 봤다(상자 권한)"; return; fi
  local n; n="$(oom_count)"; [ "$n" -gt "$OOM0" ] && note "dmesg OOM 줄 $((n - OOM0))개 새로 보임 ($(date '+%T') · 판이 말없이 죽었을 수 있다 — 해당 단계를 --redo 로 다시)"
  return 0
}

# ── 정본 json 찾기 ────────────────────────────────────────────────────────────────
find_canon() {
  [ -n "$CANON" ] && { echo "$CANON"; return; }
  local l; l="$(grep -n '지금 정본' "$TREE/인계/공통.md" | grep -v '옛 줄' | head -1)"
  echo "$l" | grep -o '계측/서버기준선_[^`* ]*\.json' | head -1
}

# ── 이름 풀기: 접두 · 부분 일치 → scripts/ 아래 한 파일 ──────────────────────────────
resolve_h() { # resolve_h <이름> → 파일 이름(scripts/ 없이) · 못 풀면 빈 줄
  local t="$1" c; [ -f "$TREE/scripts/$t" ] && { echo "$t"; return; }
  for c in "$t.js" "test-$t.js" "e2e-$t.js"; do [ -f "$TREE/scripts/$c" ] && { echo "$c"; return; }; done
  c="$(cd "$TREE/scripts" && ls | grep -E "^(test|e2e)-.*${t}.*\.js$" )"
  [ "$(echo "$c" | grep -c .)" = 1 ] && echo "$c"
}
csv_each() { echo "$1" | tr ',' '\n' | sed '/^$/d'; }

# ═══ 1 · 2 손잡이 → 고른 하네스(A 쪽 · 혼자 돌 쪽) ═══════════════════════════════════
BUILTIN_SOLO="test-t1827-snap-boundary.js test-route-persist.js test-t1970-resume-full.js test-t2097-resume-at-stop.js"
select_harnesses() {
  local t0=$(date +%s); stamped A010 knobs && return 0
  : > "$LOG/knobs.txt"; : > "$LOG/sel-all.txt"
  git -C "$TREE" diff "$BASE" HEAD -- server sim public | grep '^[+-].*process\.env\.' | grep -o 'process\.env\.[A-Za-z0-9_]*' | sed 's/process\.env\.//' | sort -u > "$LOG/knobs.txt"
  local k; : > "$LOG/sel-knob.txt"
  while read -r k; do [ -n "$k" ] && (cd "$TREE" && grep -l -a -w -F -- "$k" scripts/test-*.js 2>/dev/null) | sed 's#^scripts/##'; done < "$LOG/knobs.txt" | sort -u > "$LOG/sel-knob.txt"
  # 분류표(core · srv · long) 밖인 것만 — CI 가 이미 도는 것은 뺀다
  node -e '
    const fs=require("fs");const T=JSON.parse(fs.readFileSync(process.argv[1],"utf8")).rows||{};
    const names=fs.readFileSync(process.argv[2],"utf8").split("\n").filter(Boolean);
    console.log(names.filter(n=>!(T[n]&&(T[n].core||T[n].srv||T[n].long))).join("\n"));' "$TREE/scripts/ci-class.json" "$LOG/sel-knob.txt" > "$LOG/sel-out.txt" 2>>"$LOG/knobs.err"
  git -C "$TREE" diff --name-only --diff-filter=AM "$BASE" HEAD -- 'scripts/test-*.js' | sed 's#^scripts/##' > "$LOG/sel-touched.txt"
  git -C "$TREE" diff --name-only --diff-filter=AM "$BASE" HEAD -- 'scripts/e2e-*.js' | sed 's#^scripts/##' > "$LOG/sel-e2e-touched.txt"
  : > "$LOG/sel-extra.txt"
  local n r; for n in $(csv_each "$HARN_EXTRA"); do r="$(resolve_h "$n")"; [ -n "$r" ] && echo "$r" >> "$LOG/sel-extra.txt" || note "--harness '$n' 을 못 찾음"; done
  cat "$LOG/sel-out.txt" "$LOG/sel-touched.txt" "$LOG/sel-extra.txt" | sed '/^$/d' | sort -u | while read -r n; do [ -f "$TREE/scripts/$n" ] && echo "$n"; done > "$LOG/sel-all.txt"
  # 혼자 돌 쪽: --solo 로 준 것(강제) · 없으면 내장 넷 가운데 고른 것
  : > "$LOG/sel-solo.txt"
  if [ -n "$SOLO" ]; then for n in $(csv_each "$SOLO"); do r="$(resolve_h "$n")"; [ -n "$r" ] && echo "$r" >> "$LOG/sel-solo.txt" || note "--solo '$n' 을 못 찾음"; done
  else for n in $BUILTIN_SOLO; do grep -qxF "$n" "$LOG/sel-all.txt" && echo "$n" >> "$LOG/sel-solo.txt"; done; fi
  sort -u "$LOG/sel-solo.txt" -o "$LOG/sel-solo.txt"
  # A 쪽 = 고른 것 − 혼자 돌 내장 넷(고르지 않았어도 넷은 C 에서만 돈다) − --solo 로 준 것
  grep -vxF -f "$LOG/sel-solo.txt" "$LOG/sel-all.txt" 2>/dev/null | grep -vxF -f <(echo "$BUILTIN_SOLO" | tr ' ' '\n') > "$LOG/sel-A.txt" || true
  [ -s "$LOG/sel-solo.txt" ] || true
  # 내장 넷이 골라졌으면 C 에 넣는다(--solo 가 따로 없을 때 위에서 이미 넣었다)
  stamp A010 knobs "✓" "뒤집힌 손잡이 → 하네스 고름" "손잡이 $(grep -c . "$LOG/knobs.txt") · 만진 하네스 $(grep -c . "$LOG/sel-touched.txt") · 고른 하네스 $(grep -c . "$LOG/sel-all.txt")(A $(grep -c . "$LOG/sel-A.txt") · 혼자 $(grep -c . "$LOG/sel-solo.txt"))" $(( $(date +%s) - t0 ))
}

harness_to() { case "$1" in test-t1827-snap-boundary.js) echo 6600;; *) echo "$HARN_TIMEOUT";; esac; }
run_harness() { # run_harness <순서> <파일> — run-regress 로 하나씩(-j 1) · 표지는 하네스마다
  local ord="$1" n="$2" to; to="$(harness_to "$n")"
  step "$ord" "h-${n%.js}" "하네스 $n" $((to + 300)) cf_regress env TIMEOUT_SEC="$to" bash scripts/run-regress.sh -j 1 "$n"
}

# ═══ 단계 A ══════════════════════════════════════════════════════════════════════
canon_job() { # 3 정본
  local c; c="$(find_canon)"
  if [ -z "$c" ] || [ ! -f "$TREE/$c" -a ! -f "$c" ]; then stamped A030 canon || stamp A030 canon "✗" "정본" "정본 json 을 못 찾음('$c') — --canon 으로 줘라" 0; return; fi
  [ -f "$TREE/$c" ] || c="$(cd "$(dirname "$c")" && pwd)/$(basename "$c")"
  step A030 canon "정본 $(basename "$c") 시드 $SEEDS" 6000 cf_sbc node scripts/server-baseline-check.js "$c" --vclock --plan "$PLAN" --par 2
}
OPDAY_DEFAULT="계측/서버기준선_2026-12-18_opday.json"
opday_job() { # 3b ★[T2302] 운영 하루 짧은 판(정본 뒤 · 같은 줄) — 기준선의 시드 · 날 그대로(--plan 없이)
  if [ "$NO_OPDAY" = 1 ]; then stamped A031 opday || stamp A031 opday "⚠" "운영 하루 짧은 판(opday)" "--no-opday — 안 돎(T1444 갈래를 못 봄)" 0; return; fi
  local o="${OPDAY:-$OPDAY_DEFAULT}"
  [ -f "$TREE/$o" ] && o="$TREE/$o"
  if [ ! -f "$o" ]; then stamped A031 opday || stamp A031 opday "⚠" "운영 하루 짧은 판(opday)" "기준선 '$o' 없음(옛 나무?) — --opday 로 주거나 --no-opday" 0; return; fi
  o="$(cd "$(dirname "$o")" && pwd)/$(basename "$o")"
  step A031 opday "운영 하루 짧은 판 $(basename "$o")(--op-day · T1444 무는 판)" 1800 cf_sbc node scripts/server-baseline-check.js "$o" --op-day --vclock --par 2
}
harness_job() {
  local n i=1000
  while read -r n; do [ -z "$n" ] && continue; i=$((i + 1))
    stamped "A$i" "h-${n%.js}" && continue
    if over_budget; then cut_note "하네스 $n …"; return 3; fi
    run_harness "A$i" "$n"
  done < "$LOG/sel-A.txt"
}
stage_A() {
  select_harnesses
  canon_job_bg=""; ( canon_job; opday_job ) & canon_pid=$!   # 무거운 것 ① 정본(--par 2 = 두 코어) → 그 뒤 opday(T2302 · 같은 줄 · 나란히 아님)
  ( harness_job ) & hj=$!                              # 무거운 것 ② 고른 하네스(차례로)
  wait "$hj"; local hr=$?; wait "$canon_pid"
  return $hr
}

# ═══ 단계 B ══════════════════════════════════════════════════════════════════════
BASETREE=""
make_basetree() {
  BASETREE="$LOG/base-tree"
  [ -d "$BASETREE" ] && [ "$(git -C "$BASETREE" rev-parse HEAD 2>/dev/null)" = "$BASE" ] && { link_nm "$BASETREE"; return 0; }
  rm -rf "$BASETREE"; git -C "$TREE" worktree prune
  git -C "$TREE" worktree add -q --detach "$BASETREE" "$BASE" >>"$LOG/base-tree.log" 2>&1 || return 1
  link_nm "$BASETREE"
}
# 두 나무에서 같은 판 — step 은 TREE 안에서 도니 나무를 바꿔 부르는 얇은 감싸개
step_in() { local tree="$1"; shift; local save="$TREE"; TREE="$tree"; step "$@"; TREE="$save"; }
lab_job() {
  local sim_touched=0; git -C "$TREE" diff --quiet "$BASE" HEAD -- sim server || sim_touched=1
  # 4-0 ★[T2286] 하네스 규약 lint 맨 앞(CI "하네스 규약" 잡과 같은 것 — land1163 · land1164 에서 PM 이 게이트 밖에서 손으로 잡던 빨강) · ✗ 면 어느 규약 · 어느 파일
  step B001 harness-lint "하네스 규약 lint(test-harness-lint)" 600 cf_lint node scripts/test-harness-lint.js
  # 4 번들
  step B010 bundle "econ 번들 --check" 900 cf_bundle node sim/build-econ-bundle.js --check
  # 랩 fp200 — 서버 · sim 을 만졌거나 --lab 일 때(만지지 않았으면 바이트 같음이 자명)
  if [ "$sim_touched" = 1 ] || [ "$LAB" = 1 ]; then
    if make_basetree; then
      local fb="$LOG/fp-base.json" fl="$LOG/fp-land.json"
      step_in "$BASETREE" B020 fp-base "랩 fp200 main 나무(base)" 3000 cf_none env T1420_EQ=1 T1420_FP="$fb" node scripts/t17-metrics.js 200 1020
      step B021 fp-land "랩 fp200 착지 나무${REVERT:+ (되돌림 $REVERT)}" 3000 cf_none env ${REVERT:-X_GATE_NONE=1} T1420_EQ=1 T1420_FP="$fl" node scripts/t17-metrics.js 200 1020
      stamped B022 fp-cmp || if [ -s "$fb" ] && [ -s "$fl" ]; then step B022 fp-cmp "랩 fp200 견줌(lib-eq-lab cmp)" 300 cf_none node scripts/lib-eq-lab.js cmp "$fb" "$fl"; fixup_cmp; else stamp B022 fp-cmp "✗" "랩 fp200 견줌" "지문 파일 없음(앞 두 판 실패)" 0; fi
    else stamp B020 fp-base "✗" "랩 fp200" "main 나무(base) worktree 를 못 만듦" 0; fi
  else stamp B020 fp-skip "✓" "랩 fp200" "server·sim 무변 — 건너뜀(바이트 같음 자명)" 0; fi
  # 5 e2e 여섯 + 덧 + 만진 e2e
  local n i=1000 list="e2e-next-step.js e2e-onboarding.js e2e-move.js e2e-nature.js e2e-thirst.js e2e-verbs.js"
  for n in $(csv_each "$E2E_EXTRA"); do local r; r="$(resolve_h "$n")"; [ -n "$r" ] && list="$list $r" || note "--e2e-extra '$n' 을 못 찾음"; done
  [ -f "$LOG/sel-e2e-touched.txt" ] && list="$list $(cat "$LOG/sel-e2e-touched.txt" | tr '\n' ' ')"
  for n in $(echo $list | tr ' ' '\n' | awk '!s[$0]++'); do i=$((i + 1))
    stamped "B$i" "h-${n%.js}" && continue
    over_budget && { cut_note "e2e $n …"; return 3; }
    run_harness "B$i" "$n"
  done
  stamped B200 h-test-ci-list || run_harness B200 test-ci-list.js
  # 랩 800날 세 줄 — --lab 일 때만
  if [ "$LAB" = 1 ] && make_basetree; then
    local s j=3000
    for s in $(csv_each "$SEEDS"); do j=$((j + 1))
      over_budget && { cut_note "랩 800날 시드 $s"; return 3; }
      step_in "$BASETREE" "B${j}a" "lab800-base-$s" "랩 800날 base 시드 $s" 5400 cf_eight node scripts/t17-metrics.js 800 "$s"
      step "B${j}b" "lab800-land-$s" "랩 800날 착지 시드 $s${REVERT:+ (되돌림)}" 5400 cf_eight env ${REVERT:-X_GATE_NONE=1} node scripts/t17-metrics.js 800 "$s"
      stamped "B${j}c" "lab800-cmp-$s" || {
        local a b; a="$(grep -a '여덟 수' "$LOG/lab800-base-$s.log" 2>/dev/null | tail -1)"; b="$(grep -a '여덟 수' "$LOG/lab800-land-$s.log" 2>/dev/null | tail -1)"
        if [ -n "$a" ] && [ "$a" = "$b" ]; then stamp "B${j}c" "lab800-cmp-$s" "✓" "랩 800날 여덟 수 견줌 시드 $s" "같음 · $(echo "$a" | sed 's/^ *//' | cut -c1-90)" 0
        else stamp "B${j}c" "lab800-cmp-$s" "✗" "랩 800날 여덟 수 견줌 시드 $s" "다름 또는 줄 없음 · base[$(echo "$a" | sed 's/^ *//' | cut -c1-60)] 착지[$(echo "$b" | sed 's/^ *//' | cut -c1-60)]" 0; fi; }
    done
  fi
}
cf_eight() { grep -a '여덟 수' "$1" | tail -1 | sed 's/^ *//' | cut -c1-110; }
# lib-eq-lab cmp 는 JSON 한 줄(n · same · first) — 같음이면 ✓ · 다르면 ✗ 로 표지를 고친다(의도한 변화면 PM 이 읽는다)
fixup_cmp() {
  local st="$STAMP/B022_fp-cmp" j; j="$(tail -n 1 "$LOG/fp-cmp.log")"
  local r; r="$(echo "$j" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const o=JSON.parse(s);console.log(o.n>0&&o.same===o.n?"SAME "+o.n:"DIFF "+o.same+"/"+o.n+" 첫 갈림 날 "+o.first)}catch(e){console.log("ERR")}})')"
  local sec; sec="$(sed -E 's/.* · ([0-9]+)초$/\1/' "$st")"
  case "$r" in SAME*) stamp B022 fp-cmp "✓" "랩 fp200 견줌" "날 지문 ${r#SAME } 날 같음" "$sec";;
    DIFF*) stamp B022 fp-cmp "✗" "랩 fp200 견줌" "${r#DIFF } (의도한 변화면 정상 — PM 이 읽는다)" "$sec";;
    *) stamp B022 fp-cmp "✗" "랩 fp200 견줌" "견줌 결과를 못 읽음" "$sec";; esac
}
revert_job() { # 정본이 바뀌는 착지 — 되돌림 env 팔을 옛 정본과(같아야 한다)
  [ -n "$REVERT" ] || return 0
  local oc="$OLDCANON"; [ -f "$oc" ] || oc="$TREE/$OLDCANON"; [ -f "$oc" ] || { stamped B005 revert-canon || stamp B005 revert-canon "✗" "되돌림 팔 ↔ 옛 정본" "옛 정본 json 을 못 찾음('$OLDCANON')" 0; return; }
  step B005 revert-canon "되돌림 팔($REVERT) ↔ 옛 정본 $(basename "$oc")" 6000 cf_sbc env $REVERT node scripts/server-baseline-check.js "$oc" --vclock --plan "$PLAN" --par 2
}
stage_B() {
  select_harnesses
  ( revert_job ) & rj=$!        # 무거운 것 ① (되돌림 팔이 있을 때만)
  ( lab_job ) & lj=$!           # 무거운 것 ② 번들 · 랩 · e2e · ci-list 를 차례로
  wait "$lj"; local r=$?; wait "$rj"
  [ -d "$LOG/base-tree" ] && ! ls "$STAMP"/B*lab800* >/dev/null 2>&1 && [ "$LAB" = 0 ] && true
  return $r
}

# ═══ 단계 C — 혼자 돌 하네스(아무것도 같이 안 띄운다) ════════════════════════════════
stage_C() {
  select_harnesses
  local n i=1000
  if [ ! -s "$LOG/sel-solo.txt" ]; then stamped C010 solo-none || stamp C010 solo-none "✓" "혼자 돌 하네스" "고른 것 0 (손잡이 · 만짐에 걸린 실제 시계 하네스 없음)" 0; return 0; fi
  while read -r n; do [ -z "$n" ] && continue; i=$((i + 1))
    stamped "C$i" "h-${n%.js}" && continue
    over_budget && { cut_note "혼자 $n …"; return 3; }
    run_harness "C$i" "$n"
  done < "$LOG/sel-solo.txt"
}

# ═══ 6 · ci — check-runs REST ═══════════════════════════════════════════════════
stage_ci() {
  local t0=$(date +%s) repo sha runs
  repo="$(git -C "$TREE" remote get-url origin 2>/dev/null | sed -E 's#.*github\.com[:/]##; s#\.git$##')"; [ -n "$repo" ] || repo="simjaemin1/Mini"
  sha="${SHA:-$HEAD_SHA}"; runs="$LOG/ci-runs.tsv"
  rm -f "$STAMP"/D*_* 2>/dev/null
  if ! gh api "repos/$repo/commits/$sha/check-runs?per_page=100" --jq '.check_runs[] | [.id,.status,(.conclusion // "-"),.name] | @tsv' > "$runs" 2> "$LOG/ci.err"; then
    stamp D010 ci "✗" "CI check-runs ${sha:0:9}" "gh api 실패: $(head -c 120 "$LOG/ci.err")" $(( $(date +%s) - t0 )); return 1; fi
  local total red pend; total=$(grep -c . "$runs"); pend=$(awk -F'\t' '$2!="completed"' "$runs" | grep -c .)
  red=$(awk -F'\t' '$2=="completed" && $3 ~ /^(failure|timed_out|cancelled|action_required)$/' "$runs" | grep -c .)
  local mark="✓"; [ "$red" -gt 0 ] && mark="✗"; [ "$pend" -gt 0 ] && [ "$red" = 0 ] && mark="⚠"
  [ "$total" = 0 ] && mark="⚠"
  stamp D010 ci "$mark" "CI check-runs ${sha:0:9}" "잡 $total · 빨강 $red · 진행 중 $pend" $(( $(date +%s) - t0 ))
  local id st cc name i=1000 lg names planned
  # 만진 긴 판 후보(잘림 점검용): 분류표 long ∩ base..sha 에서 만진 하네스
  planned="$(git -C "$TREE" diff --name-only --diff-filter=AM "$BASE" "$sha" -- 'scripts/test-*.js' 2>/dev/null | sed 's#^scripts/##' | node -e '
    const fs=require("fs");let T={};try{T=JSON.parse(fs.readFileSync(process.argv[1],"utf8")).rows||{}}catch(e){}
    const l=fs.readFileSync(0,"utf8").split("\n").filter(Boolean);console.log(l.filter(n=>T[n]&&T[n].long).join("\n"))' "$TREE/scripts/ci-class.json" 2>/dev/null)"
  while IFS=$'\t' read -r id st cc name; do
    [ "$st" = completed ] || continue
    case "$cc" in failure|timed_out|cancelled|action_required) ;; *) continue;; esac
    i=$((i + 1)); lg="$LOG/ci-job-$id.log"
    gh api "repos/$repo/actions/jobs/$id/logs" > "$lg" 2>"$LOG/ci-job-$id.err" || { stamp "D$i" "ci-job-$id" "✗" "빨강 잡 $name" "$cc · 로그를 못 받음: $(head -c 80 "$LOG/ci-job-$id.err")" 0; continue; }
    names="$(sed -E 's/^[0-9T:.Z-]+ //' "$lg" | awk '/^##### .* #####$/{n=$2} /✗ RC=[0-9]+/{ match($0,/RC=[0-9]+/); if(n!="") print n" ("substr($0,RSTART,RLENGTH)")"}' | awk '!s[$0]++' | head -20 | paste -sd';' -)"
    local missed=""
    if echo "$name" | grep -q '긴 판'; then
      local h; for h in $planned; do grep -q "##### $h #####" "$lg" || missed="$missed $h"; done
      [ "$cc" = cancelled -o "$cc" = timed_out ] && missed="${missed:+$missed }(잡이 $cc — 목록 뒤쪽 못 돌았을 수)"
    fi
    stamp "D$i" "ci-job-$id" "✗" "빨강 잡 $name" "$cc · 실패 하네스: ${names:-로그에서 RC≠0 줄 못 찾음(로그 $lg)}${missed:+ · 못 돈:$missed}" 0
  done < "$runs"
}

# ═══ 7 · after — 합친 뒤 main 나무에서 착지 해시와 diff 가 빔 ══════════════════════════
stage_after() {
  local t0=$(date +%s); [ -n "$LAND" ] || { echo "--stage after 는 --land <착지 해시> 필수" >&2; return 2; }
  rm -f "$STAMP"/E*_* 2>/dev/null
  if ! git -C "$TREE" cat-file -e "$LAND^{commit}" 2>/dev/null; then stamp E010 after "✗" "main 나무 ↔ 착지 ${LAND:0:9}" "착지 해시가 이 나무에 없다(fetch 필요)" 0; return 1; fi
  local out; out="$(git -C "$TREE" diff HEAD "$LAND" --stat -- server sim scripts .github lab public 2>&1)"
  if [ -z "$out" ]; then stamp E010 after "✓" "main 나무 HEAD ${HEAD_SHA:0:9} ↔ 착지 ${LAND:0:9}" "diff 비었음" $(( $(date +%s) - t0 ))
  else echo "$out" > "$LOG/after-diff.txt"; stamp E010 after "✗" "main 나무 HEAD ${HEAD_SHA:0:9} ↔ 착지 ${LAND:0:9}" "diff 있음 — $(echo "$out" | tail -n 1 | sed 's/^ *//') (전체 $LOG/after-diff.txt)" $(( $(date +%s) - t0 )); fi
}

# ═══ 본체 ═══════════════════════════════════════════════════════════════════════
if [ -n "$REDO" ]; then
  case "$REDO" in all) rm -f "$STAMP"/*_*;; A|B|C) rm -f "$STAMP/${REDO}"[0-9]*_*;; *) echo "--redo 는 A|B|C|all" >&2; exit 2;; esac
  [ "$REDO" = all -o "$REDO" = A -o "$REDO" = B ] && rm -f "$LOG/notes.md"
fi
trap 'rebuild' EXIT
rc=0
run_stage() { local s="$1"; START_TS=$(date +%s); CUT=0; "stage_$s"; local r=$?; oom_check; rebuild; [ "$r" = 3 ] && rc=3; return 0; }
if [ -z "$STAGE" ]; then for s in A B C; do run_stage "$s"; [ "$rc" = 3 ] && break; done
else run_stage "$STAGE"; fi
rebuild
if [ "$rc" != 3 ]; then grep -q -E '^- ✗' "$LOG/gate-summary.md" && rc=1; fi
echo "요약: $LOG/gate-summary.md"; grep -c -E '^- ✓' "$LOG/gate-summary.md" | sed 's/^/  ✓ /'; grep -c -E '^- ✗' "$LOG/gate-summary.md" | sed 's/^/  ✗ /'
exit $rc
