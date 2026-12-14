#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 3
// === scripts/test-t1962-resume-vein.js — 날 한가운데 죽었다 원자 저장에서 다시 뜬 존의 광맥 장부 = 저장 순간 장부(T1962 · S5 T1951 회부 1 · 2026-12-09) ===========
//
// ★왜: 로컬 꼴 세계를 날 72 한가운데 SIGKILL 하고 원자 저장에서 다시 뜨면 광산2 · 광산6 · 임업1 곳간 원석 종류 나눔만 ±0.009 달랐다(보고 T1962).
//   뿌리 둘 — ⓐ 광맥 리젠 시각 오프셋(`_t1001OreOff`)이 종료 저장에만 실려 다시 뜬 순간에 새로 굳었다 ·
//            ⓑ 광맥 장부 DB 줄은 주기 쓰기(T735 `_vein.flush('period')`)라 원자 저장 밖에서 나가, 다시 뜬 판이 저장 순간보다 **뒤의** 셀 재고를 읽었다.
//   고침(존 `t742Bind` 두 줄 · 읽기만 더함 · 안 끊은 판 값 무변 · 늘 켬) — 원자 저장(`checkpoint`)에도 오프셋 · 장부를 싣고, 다시 뜨면 장부를 갈아 끼우고 갈린 셀을 더럽힌다.
//
// 지키는 것(존을 띄우지 않는다 — `server/zone.js` 글자에서 두 bind 문을 그대로 떠서 가짜 문맥에 싣는다):
//   ① 오프셋 칸 — 원자 저장(checkpoint 있음 · 종료 아님)에 값 · 종료 저장에 값 · 둘 다 아니면 null · 되돌림 넣기
//   ② 장부 칸 — 원자 저장에 셀 줄 전부(재고 · 시각 · 타수 · kg) · 종료 저장엔 null(종료 flush 가 DB 를 맞춘다 = 종전) · 그 밖 null
//   ③ 끊고 뜬 장부 = 저장 순간 장부 — 저장 뒤 판 몫(재고 깎임 · 새 셀)을 DB 가 먼저 받아 뜬 장부에 실어도, 메타 칸을 넣으면 저장 순간 장부와 같다 ·
//      갈린 셀(합집합)이 다 더럽혀진다(다음 주기 쓰기에 DB 도 맞춘다) · 렌더 거울도 그 셀마다 다시 적는다(사라진 셀 = 가득)
//   ④ 미끼(글자 한 자리만 바꾼 사본 — 고침 앞 글자): B1 오프셋 칸을 종료 저장에만 ⇒ ① 원자 줄 빨강 · B2 장부 칸을 안 실음(get 이 늘 null) ⇒ ② · ③ 빨강 ·
//      B3 다시 뜰 때 더럽히기를 뺌 ⇒ ③ 더럽힘 줄만 빨강
// 실행: node scripts/test-t1962-resume-vein.js   (1초 안)
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const ZONE = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');

const ORE_A = "if (process.env.T1340_RESUME_EXACT !== '0') SimVillages.t742Bind('zone.t1382OreOff',";
const VEIN_A = "if (process.env.T1340_RESUME_EXACT !== '0') SimVillages.t742Bind('zone.t1962Vein',";
function stmt(src, head) {   // head 로 시작하는 문 하나(줄 끝 `});` 까지 · 한 줄 문은 그 줄)
  const i = src.indexOf(head); if (i < 0) return '';
  const j = src.indexOf('\n});\n', i), k = src.indexOf('\n', i);
  const one = src.slice(i, k); if (/\);\s*$/.test(one) && !/=> \{\s*$/.test(one)) return one;
  return j < 0 ? '' : src.slice(i, j + 4);
}
// 가짜 문맥 — bind 문이 읽는 이름만
function load(src) {
  const B = {};
  const ctx = { minedCells: new Map(), shuttingDown: false, _t1001OreOff: null, dirty: [], mirror: [] };
  const code = stmt(src, ORE_A) + '\n' + stmt(src, VEIN_A);
  const f = new Function('SimVillages', 'process', 'C', 'Soil', 'Specialty',
    'let minedCells = C.minedCells;\n' +
    'const _vein = { mark: (k) => C.dirty.push(k) };\n' +
    code.replace(/shuttingDown/g, 'C.shuttingDown').replace(/_t1001OreOff/g, 'C._t1001OreOff'));
  f.call({}, { t742Bind: (n, get, set) => { B[n] = { get, set }; } }, { env: {} }, ctx,
    { mirrorOre: (cx, cy, s, K) => ctx.mirror.push([cx, cy, s, K]) }, { ORE_K: 1000 });
  return { B, ctx, code };
}
const enc = (x) => JSON.parse(JSON.stringify(x));   // 메타 행(JSON) 왕복
const CK = { at: 1 };   // 원자 저장의 checkpoint(참값이면 된다 — villages `_t1340Ctx`)

function run(src, tag) {
  const R = {};
  const { B, ctx, code } = load(src);
  R.found = !!(B['zone.t1382OreOff'] && B['zone.t1962Vein']);
  if (!R.found) return R;
  // ① 오프셋
  ctx._t1001OreOff = 123456.5;
  const o1 = B['zone.t1382OreOff'].get(CK); ctx.shuttingDown = true; const o2 = B['zone.t1382OreOff'].get(null); ctx.shuttingDown = false; const o3 = B['zone.t1382OreOff'].get(null);
  R.oreCk = o1; R.oreShut = o2; R.oreNone = o3;
  ctx._t1001OreOff = 7; B['zone.t1382OreOff'].set(enc(o1)); R.oreBack = ctx._t1001OreOff;
  // ② 장부
  const M = ctx.minedCells; M.clear();
  M.set('2010_220', { s: 842.5284294435794, t: 1767329027530.434, w: 3, kg: 0.5 });
  M.set('223_3078', { s: 922.4235875989375, t: 1767329027530.434, w: 0, kg: 0 });
  M.set('1914_3066', { s: 958.4981339162489, t: 1767327587530.434, w: 1, kg: 0 });
  const snap = B['zone.t1962Vein'].get(CK); R.veinCk = snap;
  ctx.shuttingDown = true; R.veinShut = B['zone.t1962Vein'].get(CK); ctx.shuttingDown = false;
  R.veinNone = B['zone.t1962Vein'].get(null);
  const want = J([...M].map(([k, r]) => [k, r.s, r.t, r.w, r.kg]));
  // ③ 저장 뒤 판 몫이 DB 에 먼저 나갔다 — 다시 뜬 존은 DB 에서 그 장부를 읽는다(재고 깎임 · 새 셀 · 다 판 셀 지움)
  M.clear();
  M.set('2010_220', { s: 839.9584058478689, t: 1767329027530.434, w: 0, kg: 0 });
  M.set('223_3078', { s: 920.1986799046288, t: 1767329027530.434, w: 2, kg: 0.1 });
  M.set('1129_2947', { s: 943.05, t: 1767329027530.434, w: 0, kg: 0 });
  ctx.dirty.length = 0; ctx.mirror.length = 0;
  B['zone.t1962Vein'].set(enc(snap));
  R.after = J([...M].map(([k, r]) => [k, r.s, r.t, r.w, r.kg]));
  R.want = want;
  R.dirty = [...new Set(ctx.dirty)].sort();
  R.mirror = ctx.mirror.map((m) => m.join(',')).sort();
  B['zone.t1962Vein'].set(null); R.nullKeep = J([...M].map(([k, r]) => [k, r.s]));
  return R;
}

console.log('== ① · ② · ③ 지금 글자');
const A = run(ZONE, 'now');
ok(A.found, '① 두 bind 문을 zone.js 글자에서 찾았다(`zone.t1382OreOff` · `zone.t1962Vein`)');
if (A.found) {
  ok(A.oreCk && A.oreCk.o === 123456.5, '① 오프셋 — 원자 저장(checkpoint · 종료 아님)에 값', J(A.oreCk));
  ok(A.oreShut && A.oreShut.o === 123456.5, '① 오프셋 — 종료 저장에 값(종전)', J(A.oreShut));
  ok(A.oreNone === null, '① 오프셋 — 저장 밖 부름은 null', J(A.oreNone));
  ok(A.oreBack === 123456.5, '① 오프셋 — 넣으면 그 값으로 선다', J(A.oreBack));
  ok(Array.isArray(A.veinCk) && A.veinCk.length === 3 && J(A.veinCk) === A.want, '② 장부 — 원자 저장에 셀 줄 셋 전부(재고 · 시각 · 타수 · kg)', J(A.veinCk && A.veinCk.length));
  ok(A.veinShut === null, '② 장부 — 종료 저장은 null(종료 flush 가 DB 를 맞춘다 = 종전)', J(A.veinShut));
  ok(A.veinNone === null, '② 장부 — checkpoint 없는 저장은 null', J(A.veinNone));
  ok(A.after === A.want, '③ 끊고 뜬 장부 = 저장 순간 장부(DB 가 먼저 받은 저장 뒤 판 몫 · 새 셀 · 지운 셀을 다 되돌림)', A.after === A.want ? '' : A.after);
  ok(J(A.dirty) === J(['1129_2947', '1914_3066', '2010_220', '223_3078']), '③ 갈린 셀 합집합 넷이 다 더럽혀짐(다음 주기 쓰기에 DB 도 저장 순간으로)', J(A.dirty));
  ok(A.mirror.length === 4 && A.mirror.includes('1129,2947,1000,1000') && A.mirror.includes('2010,220,842.5284294435794,1000'), '③ 렌더 거울도 셀마다 다시(사라진 셀 = 가득)', J(A.mirror));
  ok(A.nullKeep === J([['2010_220', 842.5284294435794], ['223_3078', 922.4235875989375], ['1914_3066', 958.4981339162489]]), '③ 칸이 null 이면(종료 저장에서 뜸) 장부를 안 건드린다', A.nullKeep);
}

console.log('== ④ 미끼(바꾼 자리 하나 · 고침 앞 글자)');
function bait(src, a, b) { const i = src.indexOf(a); return i >= 0 && src.indexOf(a, i + 1) < 0 ? src.replace(a, b) : null; }   // 한 번만 나오는 자리
const B1 = bait(ZONE, "(checkpoint) => ((shuttingDown || checkpoint) && Number.isFinite(_t1001OreOff)", "(checkpoint) => ((shuttingDown) && Number.isFinite(_t1001OreOff)");
const B2 = bait(ZONE, '(checkpoint) => (checkpoint && !shuttingDown ? [...minedCells]', '(checkpoint) => (false && !shuttingDown ? [...minedCells]');
const B3 = bait(ZONE, 'for (const k of keys) { if (_vein) _vein.mark(k);', 'for (const k of keys) { if (false) _vein.mark(k);');
ok(!!B1 && !!B2 && !!B3, '④ 고침 앞 글자로 되돌릴 자리 셋을 글자에서 한 번씩 찾았다', J([!!B1, !!B2, !!B3]));
if (B1) { const R = run(B1); ok(!(R.oreCk && R.oreCk.o === 123456.5) && R.oreShut && R.oreShut.o === 123456.5, '④ 미끼 B1(오프셋 칸 종료 저장에만 · 바꾼 자리 = 원자 저장 조건) ⇒ ① 원자 줄만 빨강', J([R.oreCk, R.oreShut])); }
if (B2) { const R = run(B2); ok(R.veinCk === null && R.after !== R.want, '④ 미끼 B2(장부 칸 안 실음 · 바꾼 자리 = get) ⇒ ② · ③ 빨강(뜬 장부가 저장 뒤 재고)', J([R.veinCk, R.after === R.want])); }
if (B3) { const R = run(B3); ok(R.after === R.want && R.dirty.length === 0, '④ 미끼 B3(다시 뜰 때 더럽히기 뺌 · 바꾼 자리 = mark) ⇒ ③ 장부는 같고 더럽힘 줄만 빨강', J([R.after === R.want, R.dirty.length])); }

// ⑤ [T1970] 시계 꼴 둘 — 길 닳음 오프셋(`zone.t1382RoadOff`) · 어장 번짐 시계(`zone.t1382Fish`)도 원자 저장에 값 · 종료 저장에 값 · 그 밖 null · 넣기 되돌림
for (const [nm, v, back] of [['zone.t1382RoadOff', '_t1001RoadOff', (o) => o.o], ['zone.t1382Fish', '_fishTickAt', (o) => o.at]]) {
  const code = stmt(ZONE, "if (process.env.T1340_RESUME_EXACT !== '0') SimVillages.t742Bind('" + nm + "',");
  const C = { shuttingDown: false, _t2132J0: 0 }; C[v] = 1767329027530.5; const B = {};
  try { new Function('SimVillages', 'process', 'C', code.replace(/shuttingDown/g, 'C.shuttingDown').replaceAll(v, 'C.' + v).replaceAll('_t2132Jumped()', '0').replaceAll('_t2132J0', 'C._t2132J0'))({ t742Bind: (n, get, set) => { B[n] = { get, set }; } }, { env: {} }, C); } catch (e) {}
  const b = B[nm]; if (!b) { ok(false, `⑤ ${nm} 묶음 문 찾음`); continue; }
  const ck = b.get(CK); C.shuttingDown = true; const sh = b.get(null); C.shuttingDown = false; const no = b.get(null);
  C[v] = 5; if (ck) b.set(enc(ck));
  ok(ck && back(ck) === 1767329027530.5 && sh && back(sh) === 1767329027530.5 && no === null && C[v] === 1767329027530.5, `⑤ ${nm} — 원자 저장 · 종료 저장에 값 · 그 밖 null · 다시 뜨면 되돌림`, J([ck, sh, no, C[v]]));
}

console.log(`\n=== T1962 끊고 뜬 광맥 장부: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
