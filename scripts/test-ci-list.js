#!/usr/bin/env node
// @regress
// @harness-only
// @bait 9
// === scripts/test-ci-list.js — CI core 목록 = 분류표 (T1350 · 재민 11-17 "CI 체크 표시를 믿을 수 있게") =======================================
//
// ★무엇: `.github/workflows/regress-unit.yml` 의 core 잡 목록(표지 사이 블록 — `ci-class.js --write-yml` 이 쓴다)이 분류표(`scripts/ci-class.json`)의
//   core 줄과 **정확히 같은지**(빠짐 · 더함 · 겹침 0), 표의 core 줄이 올림 규칙(가 · 나 · 다섯 판 다 초록 · 가장 긴 판 60초 이하)을 지키는지,
//   잡마다 합 초가 10분 창 안인지 본다. 손으로 목록을 고치거나 표를 안 고치고 yml 만 고치면 여기서 빨강이다.
// ★미끼(이 파일 안): ⓐ yml 사본에서 목록 한 줄을 뺀다 ⓑ 같은 이름을 다른 잡에 한 번 더 ⓒ 표 사본의 core 줄 하나를 한 판 빨강으로 —
//   셋 다 정확히 한 자리만 바꿨는지 세고, 어느 단언이 빨강이 되는지 단언한다.
// ★[T1367] 서버 잡: yml 의 `SRV_LIST`(표지 `ci-class srv` 사이)가 표의 srv 줄과 같은지 · srv 줄이 올림 규칙(다 · 다섯 판 다 초록 · 60초 이하)을
//   지키는지 · core 와 겹침 0 · 차례로 도는 합 초가 창 안인지. 미끼 ⓓ 서버 목록 한 줄 뺌 · ⓔ 표 사본의 srv 줄 하나를 한 판 빨강.
// ★[T2362] ⑧ 브라우저 잡: `regress-unit.yml` · `webkit.yml` 두 블록(표지 `ci-class brow`)이 표의 brow 줄과 같은지 · brow 줄이 규칙(라 · CI 에서 잰 세 판 넘게 ·
//   다 초록)을 지키는지 · 조각마다 합 초가 13분 안인지 · 문(`gate`)이 브라우저 잡을 보고 웹킷은 안 보는지. 미끼 ⓗ 목록 한 줄 뺌 · ⓘ 표 사본의 한 판 빨강.
// ★[T2406] ⑨ 저장소 받기: 두 워크플로의 받기마다 걸음 시한 + 멎으면 한 번 더 · git 이 멎은 줄을 스스로 끊는 두 env. 미끼 ⓙ 걸음 시한 한 줄 뺌.
// ★[T2326] ⑦ 분류표 밖 test-* 는 얼린 옛 목록(7 · 줄일 수만)에만 — 새 하네스가 표 밖이면 빨강. 미끼 ⓖ 표 사본에서 줄 하나 지움.
// ★제품 부름 0(`@harness-only` — 옛 코드 빨강 단계 건너뜀 · `test-harness-lint` ⑳ 가 확인).
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const C = require('./ci-class.js');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x != null && x !== '' ? '  ' + x : '')); };
const YML = path.join(ROOT, '.github', 'workflows', 'regress-unit.yml');
const TABLE = path.join(ROOT, 'scripts', 'ci-class.json');
const SHARD_BUDGET = 420;   // 잡 하나의 하네스 합 초(설치 · npm ci 약 2분을 더해 10분 창 안) — 판정 자리의 수는 이 하나
const SRV_BUDGET = 420;     // [T1367] 서버 잡 하나(차례로)의 하네스 합 초 — core 와 같은 10분 창(설치 약 2분 · 배수 쉼 몇 초)

//   yml 글자 → 잡마다 목록(표지 사이 · `- shard:` 마다 `list: >-` 아래 줄)
function lists(ymlText) {
  const a = ymlText.indexOf(C.MARK_A), b = ymlText.indexOf(C.MARK_B);
  if (a < 0 || b < 0 || b < a) return null;
  const out = []; let cur = null, inList = false;
  for (const l of ymlText.slice(a, b).split('\n')) {
    const s = /^\s*-\s*shard:\s*'([^']+)'/.exec(l); if (s) { cur = { shard: s[1], list: [] }; out.push(cur); inList = false; continue; }
    if (/^\s*list:\s*>-\s*$/.test(l)) { inList = true; continue; }
    const n = /^\s+(test-[\w.-]+\.js)\s*$/.exec(l); if (inList && cur && n) cur.list.push(n[1]);
  }
  return out;
}
function coreOf(T) { return Object.keys(T.rows).filter((n) => T.rows[n].core).sort(); }
function srvOf(T) { return Object.keys(T.rows).filter((n) => T.rows[n].srv).sort(); }
//   yml 글자 → 서버 잡 목록(표지 `ci-class srv` 사이 · `- srv:` 마다 `list: >-` 아래 줄) — 잡마다 [{ srv, list }]
function srvJobs(ymlText) {
  const a = ymlText.indexOf(C.MARK_SA), b = ymlText.indexOf(C.MARK_SB);
  if (a < 0 || b < 0 || b < a) return null;
  const out = []; let cur = null, inList = false;
  for (const l of ymlText.slice(a, b).split('\n')) {
    const s = /^\s*-\s*srv:\s*'([^']+)'/.exec(l); if (s) { cur = { srv: s[1], list: [] }; out.push(cur); inList = false; continue; }
    if (/^\s*list:\s*>-\s*$/.test(l)) { inList = true; continue; }
    const n = /^\s+(test-[\w.-]+\.js)\s*$/.exec(l); if (inList && cur && n) cur.list.push(n[1]);
  }
  return out;
}
function srvList(ymlText) { const J = srvJobs(ymlText); return J ? J.flatMap((x) => x.list) : null; }
function compareSrv(ymlText, T) {
  const L = srvList(ymlText); if (!L) return { L: null, miss: [], extra: [], dup: [] };
  const want = srvOf(T), seen = new Set(), dup = [];
  for (const n of L) { if (seen.has(n)) dup.push(n); seen.add(n); }
  return { L, miss: want.filter((n) => !seen.has(n)), extra: [...seen].filter((n) => !want.includes(n)), dup };
}
function srvBreak(T) {
  const bad = [];
  for (const [n, r] of Object.entries(T.rows)) {
    if (!r.srv) continue;
    const runs = r.runs || [];
    if (r.cls !== '다') bad.push(`${n}: 분류 ${r.cls}`);
    else if (r.core) bad.push(`${n}: core 와 겹침`);
    else if (runs.length < 5) bad.push(`${n}: ${runs.length}판`);
    else if (!runs.every((x) => x.green)) bad.push(`${n}: 빨강 판`);
    else if (Math.max(...runs.map((x) => x.secs)) > C.CORE_MAX_SEC) bad.push(`${n}: ${Math.max(...runs.map((x) => x.secs))}초`);
  }
  return bad;
}
//   표 줄이 올림 규칙을 지키나(표가 스스로 거짓말을 안 하는가)
function ruleBreak(T) {
  const bad = [];
  for (const [n, r] of Object.entries(T.rows)) {
    if (!r.core) continue;
    const runs = r.runs || [];
    if (!['가', '나'].includes(r.cls)) bad.push(`${n}: 분류 ${r.cls}`);
    else if (runs.length < 5) bad.push(`${n}: ${runs.length}판`);
    else if (!runs.every((x) => x.green)) bad.push(`${n}: 빨강 판`);
    else if (Math.max(...runs.map((x) => x.secs)) > C.CORE_MAX_SEC) bad.push(`${n}: ${Math.max(...runs.map((x) => x.secs))}초`);
  }
  return bad;
}
function compare(ymlText, T) {
  const L = lists(ymlText);
  if (!L) return { L: null, miss: [], extra: [], dup: [] };
  const flat = L.flatMap((x) => x.list), seen = new Set(), dup = [];
  for (const n of flat) { if (seen.has(n)) dup.push(n); seen.add(n); }
  const core = coreOf(T);
  return { L, miss: core.filter((n) => !seen.has(n)), extra: [...seen].filter((n) => !core.includes(n)), dup };
}

console.log('\n=== CI core 목록 = 분류표 (T1350) ===');
const Y = fs.readFileSync(YML, 'utf8');
const T = JSON.parse(fs.readFileSync(TABLE, 'utf8'));
const R = compare(Y, T);
const tests = fs.readdirSync(path.join(ROOT, 'scripts')).filter((f) => /^test-.*\.js$/.test(f));
const core = coreOf(T);
ok(!!R.L && R.L.length >= 2, '① [전제] yml 에 core 블록(표지 사이)이 있고 잡이 둘 이상이다', R.L ? `잡 ${R.L.length}개` : '표지 없음');
ok(core.length >= 50, '① [전제] 분류표 core 가 실제로 여럿이다(0 이면 아래가 자명 통과다)', `${core.length}종 · 표 ${Object.keys(T.rows).length}줄`);
ok(R.miss.length === 0, '★★② 표의 core 가 yml 에 다 있다(빠짐 0)', R.miss.join(' ') || `${core.length}/${core.length}`);
ok(R.extra.length === 0, '★★② yml 에 표 밖 이름 0(손으로 더한 줄 0)', R.extra.join(' ') || '0');
ok(R.dup.length === 0, '★② 한 하네스는 한 잡에만(겹침 0)', R.dup.join(' ') || '0');
const rb = ruleBreak(T);
ok(rb.length === 0, '★③ 표의 core 줄은 올림 규칙을 지킨다(가 · 나 · 다섯 판 다 초록 · 가장 긴 판 60초 이하)', rb.slice(0, 4).join(' | ') || `${core.length}/${core.length}`);
if (R.L) {
  const sums = R.L.map((x) => x.list.reduce((a, n) => a + ((T.rows[n] && T.rows[n].maxSec) || 0), 0));
  ok(sums.every((s) => s <= SHARD_BUDGET), `③ 잡마다 하네스 합 초 ≤ ${SHARD_BUDGET}(가장 긴 판 기준 · 설치 약 2분을 더해 10분 창)`, sums.map((s) => Math.round(s)).join(' · '));
}
console.log('\n⑤ 서버 잡(차례로 · T1367)');
const RS = compareSrv(Y, T), srv = srvOf(T);
ok(!!RS.L && srv.length >= 10, '⑤ [전제] yml 에 서버 잡 블록(표지 사이)이 있고 표의 srv 가 실제로 여럿이다(0 이면 아래가 자명 통과다)', RS.L ? `yml ${RS.L.length}종 · 표 ${srv.length}종` : '표지 없음');
ok(RS.miss.length === 0 && RS.extra.length === 0 && RS.dup.length === 0, '★★⑤ 서버 잡 목록 = 표의 srv 줄(빠짐 · 더함 · 겹침 0)', [RS.miss.length ? '빠짐 ' + RS.miss.join(' ') : '', RS.extra.length ? '더함 ' + RS.extra.join(' ') : '', RS.dup.length ? '겹침 ' + RS.dup.join(' ') : ''].filter(Boolean).join(' · ') || `${srv.length}/${srv.length}`);
const sb = srvBreak(T);
ok(sb.length === 0, '★⑤ 표의 srv 줄은 올림 규칙을 지킨다(다 · core 밖 · 다섯 판 다 초록 · 가장 긴 판 60초 이하)', sb.slice(0, 4).join(' | ') || `${srv.length}/${srv.length}`);
{ const J = srvJobs(Y) || [], sums = J.map((x) => x.list.reduce((a, n) => a + ((T.rows[n] && T.rows[n].maxSec) || 0), 0));
  ok(J.length >= 1 && sums.every((v) => v <= SRV_BUDGET), `⑤ 서버 잡마다 하네스 합 초 ≤ ${SRV_BUDGET}(잡 안은 차례로 · 가장 긴 판 기준)`, `잡 ${J.length} · ${sums.map((v) => Math.round(v)).join(' · ')}`); }
console.log('\n⑦ 표 밖 새 test-* 0(T2326 — 얼린 옛 목록만 남음)');
//   ★[T2326] 분류표에 없는 test-* 는 CI 잡 어디에도 안 돈다(12-21 착지 다섯의 새 하네스가 그렇게 샜다). 얼린 옛 목록(줄일 수만 · 새 이름을 넣지 않음)
//     밖의 표 밖 test-* 는 빨강 — 새 하네스는 `ci-class --measure [--server] --only <이름>` 로 표에 넣는다(CI 밖이어도 표에 까닭이 선다).
const OUT_OLD = new Set(['test-t1970-resume-full.js']);   // [T2335] 셋 → 하나(세계 tgz 가 CI 에 없다 · 까닭 = 보고/T2335)
const outNew = (names, rows) => names.filter((f) => !rows[f] && !OUT_OLD.has(f));
{ const missing = tests.filter((f) => !T.rows[f]), nw = outNew(tests, T.rows), gone = [...OUT_OLD].filter((f) => !missing.includes(f));
  ok(tests.length >= 400, '⑦ [전제] scripts/ 의 test-* 를 다 읽었다(0 이면 아래가 자명 통과다)', `${tests.length}종 · 표 밖 ${missing.length}(얼린 옛 ${missing.length - nw.length})`);
  ok(nw.length === 0, '★★⑦ 얼린 옛 목록 밖의 표 밖 test-* 0 — 새 하네스는 `node scripts/ci-class.js --measure [--server] --only <이름>` 로 표에', nw.join(' ') || '0');
  if (gone.length) console.log(`    (참고 · 판정 밖) 얼린 옛 목록 가운데 이제 표에 있거나 없어진 이름 ${gone.length} — OUT_OLD 에서 지워도 됨: ${gone.join(' ')}`);
  //   미끼 ⓖ — 표 사본에서 core 첫 줄 하나를 지운다 → ⑦ 이 그 이름 하나로 빨강
  const Tg = JSON.parse(JSON.stringify(T)), vg = core[0]; const ng = Tg.rows[vg] ? 1 : 0; delete Tg.rows[vg];
  const rg = outNew(tests, Tg.rows);
  ok(ng === 1 && rg.length === 1 && rg[0] === vg, '★⑦ⓖ [미끼] 표 사본에서 줄 하나를 지움 — ⑦ "표 밖 새 test-* 0" 이 그 이름 하나로 빨강', `바꾼 자리 ${ng} · 표 밖 새 ${rg.join(' ')}`); }

console.log('\n⑥ 긴 판 조각(T2266 — 만진 긴 판을 K 조각에 · 조각마다 45분 밑)');
//   yml 글자 → 긴 판 조각 목록(표지 `ci-class long` 사이 `long: ['1/K', …]`)
function longMatrix(ymlText) {
  const a = ymlText.indexOf(C.MARK_LA), b = ymlText.indexOf(C.MARK_LB);
  if (a < 0 || b < 0 || b < a) return null;
  const m = /^\s*long:\s*\[([^\]]*)\]/m.exec(ymlText.slice(a, b)); if (!m) return null;
  return m[1].split(',').map((x) => x.trim().replace(/^'|'$/g, '')).filter(Boolean);
}
function longCheck(ymlText, T) {
  const M = longMatrix(ymlText); if (!M) return { M: null };
  const K = M.length, want = Array.from({ length: K }, (_, i) => `${i + 1}/${K}`);
  const names = C.longNames(T), parts = C.longShardsOf(T, names, K), flat = parts.flatMap((b) => b.list);
  return { M, K, kOk: K === C.longK(T), seqOk: M.join() === want.join(), cover: flat.length === names.length && new Set(flat).size === names.length && names.every((n) => flat.includes(n)), worst: C.longWorstMin(T, K), names };
}
const LC = longCheck(Y, T);
ok(!!LC.M && LC.names.length >= 10, '⑥ [전제] yml 에 긴 판 조각 블록(표지 사이)이 있고 표의 long 이 실제로 여럿이다', LC.M ? `조각 ${LC.K} · 긴 판 ${LC.names.length}종` : '표지 없음');
if (LC.M) {
  ok(LC.kOk && LC.seqOk, '★⑥ 조각 수 = 표에서 정한 K(`--long-k`) · 조각 이름 1/K … K/K', `yml ${LC.M.join(' ')} · 표 K=${C.longK(T)}`);
  ok(LC.cover, '★⑥ 긴 판 전부가 조각 하나에 하나씩(빠짐 · 겹침 0)', `${LC.names.length}종`);
  ok(LC.worst * 60 <= C.LONG_BUDGET_SEC, `★⑥ 다 만졌을 때 가장 긴 조각 ≤ ${C.LONG_BUDGET_SEC / 60}분(가장 긴 판 합 × ${C.LONG_CI_FACTOR} + 설치 ${C.LONG_SETUP_SEC / 60}분)`, `${LC.worst.toFixed(1)}분`);
  //   미끼 ⓕ — 조각 하나를 뺀 yml 사본(K-1) → ⑥ 조각 수가 빨강
  const a = Y.indexOf(C.MARK_LA), b = Y.indexOf(C.MARK_LB), blk = Y.slice(a, b), K1 = LC.K - 1;
  const blk2 = blk.replace(/^(\s*long:\s*)\[[^\]]*\]/m, (m0, p1) => `${p1}[${Array.from({ length: K1 }, (_, i) => `'${i + 1}/${K1}'`).join(', ')}]`);
  const Lf = longCheck(Y.slice(0, a) + blk2 + Y.slice(b), T);
  ok(blk2 !== blk && Lf.M && Lf.K === K1 && !Lf.kOk, '★④ⓕ [미끼] 조각 하나 뺀 yml 사본 — ⑥ "조각 수 = K" 가 빨강', `사본 조각 ${Lf.M ? Lf.K : '?'}`);
}

console.log('\n⑧ 브라우저 잡(e2e · 크로미움 필수 · 웹킷은 문 밖 · T2362)');
function browJobs(ymlText) {
  const a = ymlText.indexOf(C.MARK_BA), b = ymlText.indexOf(C.MARK_BB);
  if (a < 0 || b < 0 || b < a) return null;
  const out = []; let cur = null, inList = false;
  for (const l of ymlText.slice(a, b).split('\n')) {
    const s = /^\s*-\s*brow:\s*'([^']+)'/.exec(l); if (s) { cur = { brow: s[1], list: [] }; out.push(cur); inList = false; continue; }
    if (/^\s*list:\s*>-\s*$/.test(l)) { inList = true; continue; }
    const n = /^\s+(e2e-[\w.-]+\.js)\s*$/.exec(l); if (inList && cur && n) cur.list.push(n[1]);
  }
  return out;
}
function compareBrow(ymlText, T) {
  const J = browJobs(ymlText); if (!J) return { J: null, miss: ['표지 없음'], extra: [], dup: [] };
  const want = C.browOf(T), seen = new Set(), dup = [];
  for (const n of J.flatMap((x) => x.list)) { if (seen.has(n)) dup.push(n); seen.add(n); }
  return { J, miss: want.filter((n) => !seen.has(n)), extra: [...seen].filter((n) => !want.includes(n)), dup };
}
function browBreak(T) {
  const bad = [];
  for (const n of C.browOf(T)) { const r = T.rows[n], runs = r.runs || [];
    if (r.cls !== '라') bad.push(`${n}: 분류 ${r.cls}`);
    else if (r.core || r.srv) bad.push(`${n}: core · 서버 잡과 겹침`);
    else if (runs.length < C.BROW_RUNS_MIN) bad.push(`${n}: ${runs.length}판`);
    else if (!runs.every((x) => x.green)) bad.push(`${n}: 빨강 판`); }
  return bad;
}
{ const Yw = fs.readFileSync(C.YML_WK, 'utf8'), brow = C.browOf(T), RB = compareBrow(Y, T), RW = compareBrow(Yw, T);
  ok(!!RB.J && brow.length >= 6, '⑧ [전제] yml 에 브라우저 잡 블록이 있고 표의 brow 가 착지 게이트 여섯 이상이다', RB.J ? `조각 ${RB.J.length} · e2e ${brow.length}종` : '표지 없음');
  for (const [nm, r] of [['regress-unit.yml', RB], ['webkit.yml', RW]]) ok(r.miss.length + r.extra.length + r.dup.length === 0, `★★⑧ ${nm} 브라우저 목록 = 표의 brow 줄(빠짐 · 더함 · 겹침 0)`, [...r.miss, ...r.extra, ...r.dup].join(' ') || `${brow.length}/${brow.length}`);
  const bb = browBreak(T); ok(bb.length === 0, `★⑧ 표의 brow 줄은 규칙을 지킨다(라 · CI 에서 잰 ${C.BROW_RUNS_MIN}판 넘게 · 다 초록)`, bb.join(' | ') || `${brow.length}/${brow.length}`);
  const sums = (RB.J || []).map((x) => x.list.reduce((a, n) => a + ((T.rows[n] && T.rows[n].maxSec) || 0), 0));
  ok(sums.length === C.browK(T) && sums.every((s) => s <= C.BROW_BUDGET_SEC), `★⑧ 조각 수 = 표에서 정한 K · 조각마다 합 초 ≤ ${C.BROW_BUDGET_SEC}(설치 2분을 더해 15분)`, sums.map((s) => Math.round(s)).join(' · '));
  const gate = Y.slice(Y.indexOf('\n  gate:'), Y.indexOf('\n  watch:'));
  ok(/needs: \[[^\]]*\bbrowser\b[^\]]*\]/.test(gate) && /case "\$R_BROW" in success\|skipped\)/.test(gate) && !/webkit/.test(gate), '★⑧ `CI 문` 이 브라우저 잡(크로미움)을 보고 웹킷 판은 안 본다');
  //   ⓗ 브라우저 목록 한 줄 뺌
  const v = brow[0], a = Y.indexOf(C.MARK_BA), b = Y.indexOf(C.MARK_BB), blk = Y.slice(a, b), re = new RegExp(`^\\s+${v.replace(/[.]/g, '\\.')}\\s*$\\n`, 'm');
  const hits = (blk.match(new RegExp(re.source, 'gm')) || []).length, rh = compareBrow(Y.slice(0, a) + blk.replace(re, '') + Y.slice(b), T);
  ok(hits === 1 && rh.miss.length === 1 && rh.miss[0] === v && rh.extra.length === 0, '★④ⓗ [미끼] 브라우저 목록 한 줄 뺀 yml 사본 — ⑧ "빠짐 0" 이 그 이름 하나로 빨강', `바꾼 자리 ${hits} · 빠짐 ${rh.miss.join(' ')}`);
  //   ⓘ 표 사본 — brow 줄 하나의 첫 판을 빨강으로
  const Ti = JSON.parse(JSON.stringify(T)), run0 = (Ti.rows[v].runs || [])[0]; if (run0) run0.green = false;
  const ri = browBreak(Ti);
  ok(!!run0 && ri.length === 1 && ri[0] === `${v}: 빨강 판`, '★④ⓘ [미끼] 표 사본의 brow 줄 하나를 한 판 빨강 — ⑧ 규칙이 그 줄로 빨강', `바꾼 자리 ${run0 ? 1 : 0} · ${ri.join(' | ')}`); }

//   ⑨ ★[T2406] 저장소 받기가 멎으면 — 걸음마다 { 시한 8분 · 이어 감 · 다시 받기 } 짝 · env 둘
{ const W = [['regress-unit', Y], ['webkit', fs.readFileSync(C.YML_WK, 'utf8')]];
  const coBreak = (y) => { const out = [], st = y.split(/^(?=      - )/m), at = st.map((x, i) => [x, i]).filter(([x]) => /^      - uses: actions\/checkout@/.test(x)).map(([, i]) => i);
    const withOf = (x) => (x.match(/^ {10}[a-z-]+: [^\s#]+/gm) || []).join('|');
    for (let k = 0; k < at.length; k += 2) { const a = st[at[k]], b = st[at[k + 1]] || '';
      if (!/^ {8}timeout-minutes: 8$/m.test(a) || !/^ {8}continue-on-error: true$/m.test(a) || !/^ {8}id: co$/m.test(a)) out.push(`받기 ${k / 2 + 1}: 시한 · 이어 감 · id 가운데 빠짐`);
      if (at[k + 1] !== at[k] + 1 || !/^ {8}if: steps\.co\.outcome == 'failure'/m.test(b) || withOf(a) !== withOf(b)) out.push(`받기 ${k / 2 + 1}: 다시 받기가 없거나 다름`); }
    if (!/^  GIT_HTTP_LOW_SPEED_LIMIT: '\d+'$/m.test(y) || !/^  GIT_HTTP_LOW_SPEED_TIME: '\d+'$/m.test(y)) out.push('env 둘 가운데 빠짐');
    return { n: at.length / 2, out }; };
  const jobsN = (y) => (y.match(/^      - uses: actions\/setup-node@/gm) || []).length;
  for (const [n, y] of W) { const r = coBreak(y); ok(r.n >= jobsN(y) && r.n > 0 && !r.out.length, `★⑨ ${n}.yml — 저장소 받기마다 시한 8분 + 멎으면 한 번 더 · git 이 멎은 줄을 끊는 env`, `받기 ${r.n} · ${r.out.join(' | ') || '어긋남 0'}`); }
  const one = '        timeout-minutes: 8\n', i = Y.lastIndexOf(one), rj = coBreak(i < 0 ? Y : Y.slice(0, i) + Y.slice(i + one.length));
  ok(i >= 0 && rj.out.length === 1 && /시한/.test(rj.out[0]), '★④ⓙ [미끼] 받기 걸음 하나의 시한을 뺀 yml 사본 — ⑨ 가 그 걸음으로 빨강', `바꾼 자리 ${i >= 0 ? 1 : 0} · ${rj.out.join(' | ')}`); }

console.log('\n④ 미끼 — 한 자리만 바꾼 사본 셋');
if (R.L && core.length) {
  //   ⓐ 목록 한 줄 뺌 — core 첫 이름이 선 줄 하나를 지운다(그 줄이 정확히 하나인지 센다)
  const victim = core[0], lineRe = new RegExp(`^\\s+${victim.replace(/[.]/g, '\\.')}\\s*$`, 'm');
  const hits = (Y.match(new RegExp(lineRe.source, 'gm')) || []).length;
  const Ya = Y.replace(lineRe, '').replace(/\n\n/, '\n');
  const ra = compare(Ya, T);
  ok(hits === 1 && ra.miss.length === 1 && ra.miss[0] === victim && ra.extra.length === 0 && ra.dup.length === 0,
    '★④ⓐ [미끼] 목록 한 줄 뺀 yml 사본 — ② "빠짐 0" 이 그 이름 하나로 빨강', `바꾼 자리 ${hits} · 빠짐 ${ra.miss.join(' ')}`);
  //   ⓑ 같은 이름을 다른 잡 목록에 한 번 더 — 겹침
  const otherShard = R.L.find((x) => !x.list.includes(victim));
  let Yb = Y, nb = 0;
  if (otherShard) { const anchor = new RegExp(`(^\\s+${otherShard.list[0].replace(/[.]/g, '\\.')}\\s*$)`, 'm'); nb = (Y.match(new RegExp(anchor.source, 'gm')) || []).length;
    Yb = Y.replace(anchor, (m) => `${m}\n${m.replace(otherShard.list[0], victim)}`); }
  const rbb = compare(Yb, T);
  ok(nb === 1 && rbb.dup.length === 1 && rbb.dup[0] === victim && rbb.miss.length === 0,
    '★④ⓑ [미끼] 같은 이름을 다른 잡에 한 번 더 — ② "겹침 0" 이 그 이름으로 빨강', `바꾼 자리 ${nb} · 겹침 ${rbb.dup.join(' ')}`);
  //   ⓒ 표 사본 — core 줄 하나의 셋째 판을 빨강으로
  const Tc = JSON.parse(JSON.stringify(T)); const rr = Tc.rows[victim]; const before = (rr.runs || []).filter((x) => !x.green).length;
  rr.runs[2].green = false;
  const nc = JSON.stringify(Tc.rows).split('"green":false').length - JSON.stringify(T.rows).split('"green":false').length;   // 바꾼 자리(빨강 판이 는 수)
  const rc = ruleBreak(Tc);
  ok(before === 0 && nc === 1 && rc.length === 1 && rc[0].startsWith(victim), '★④ⓒ [미끼] 표 사본의 core 줄 하나를 한 판 빨강 — ③ 올림 규칙이 그 줄로 빨강', `바꾼 자리 ${nc} · ${rc.join(' | ')}`);
}

if (RS.L && srv.length) {
  //   ⓓ 서버 목록 한 줄 뺌 — srv 첫 이름이 선 줄 하나(서버 블록 안에서 센다)
  const v2 = srv[0], a = Y.indexOf(C.MARK_SA), b = Y.indexOf(C.MARK_SB), blk = Y.slice(a, b);
  const re = new RegExp(`^\\s+${v2.replace(/[.]/g, '\\.')}\\s*$\\n`, 'm');
  const hits = (blk.match(new RegExp(re.source, 'gm')) || []).length;
  const Yd = Y.slice(0, a) + blk.replace(re, '') + Y.slice(b);
  const rd = compareSrv(Yd, T), rcore = compare(Yd, T);
  ok(hits === 1 && rd.miss.length === 1 && rd.miss[0] === v2 && rd.extra.length === 0 && rcore.miss.length === 0,
    '★④ⓓ [미끼] 서버 목록 한 줄 뺀 yml 사본 — ⑤ "빠짐 0" 이 그 이름 하나로 빨강(core 비교는 그대로)', `바꾼 자리 ${hits} · 빠짐 ${rd.miss.join(' ')}`);
  //   ⓔ 표 사본 — srv 줄 하나의 넷째 판을 빨강으로
  const Te = JSON.parse(JSON.stringify(T)); Te.rows[v2].runs[3].green = false;
  const ne = JSON.stringify(Te.rows).split('"green":false').length - JSON.stringify(T.rows).split('"green":false').length;
  const re2 = srvBreak(Te);
  ok(ne === 1 && re2.length === 1 && re2[0].startsWith(v2), '★④ⓔ [미끼] 표 사본의 srv 줄 하나를 한 판 빨강 — ⑤ 올림 규칙이 그 줄로 빨강', `바꾼 자리 ${ne} · ${re2.join(' | ')}`);
}

console.log(`\n=== test-ci-list 결과: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
