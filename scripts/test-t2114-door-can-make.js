#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t2114-door-can-make.js — 대장장이 · 갑옷장이를 세우는 문과 값 표 붙듦이 "오늘 낼 수 있는가"를 읽게 `T2114_DOOR_CAN_MAKE`(끔 기본) ===
//
// ★왜 [T2114 · S2 T2109]
//   정본 1020: 갑옷장이 놂 58 ~ 94 %(원석 없음 — 생산 줄 투입 문) · 대장장이 놂 94 ~ 99 %(병기고 청동 몫이 참 — 주조 문).
//   세우는 문(`pickDeficitJob_rational` 대장장이 · 갑옷장이 줄)과 값 표(`opportunityCost` 의 `case 'smith'` · `'armorsmith'`)는 목표 수만 본다.
//   켜면 두 곳이 `t2114CanMake(v, job)` — 생산 줄 문을 읽기만 옮긴 함수 — 를 함께 부른다(새 수 · 새 문턱 0).
//
// ★★이 하네스가 지키는 것
//   ⓐ 끔(기본) = 종전: 손잡이 거짓(미설정 · =0) · 새 글자 넷(문 둘 · 값 표 둘)을 종전 글자로 되돌린 사본과 30날 궤적 · 문 값 같음
//   ⓑ 함수: 갑옷장이 — 원석 0 거짓 · 원석 옴 참 · 갑옷 수요-캡 넘음 거짓 / 대장장이 — 금속 있고 병기고 몫 밑 참 · 병기고 몫 참 거짓 · 녹일 원석 옴 참 · 철검 길
//   ⓒ 켬 문(정본 파일의 문 글자 그대로를 모듈 안에서 셈): 원석 0 마을 갑옷장이 문 닫힘 → 원석 오면 열림 · 병기고 찬 마을 대장장이 문 닫힘 → 무기 빠지면 열림(끔은 늘 열림)
//   ⓓ 켬 값 표: 원석 0 갑옷장이 · 병기고 찬 대장장이 = 붙듦 0.005(끔 = 50 × 숙련)
//   ⓔ 자리: 손잡이 읽기 하나 · 문 둘 · 값 표 둘 · 번들 · 랩 두 벌
//   ⓕ 미끼: 갑옷장이 문에서 T2114 항을 뺀 사본 → ⓒ 빨강 · 대장장이 값 표 줄을 종전으로 되돌린 사본 → ⓓ 빨강
//
// 실행: node scripts/test-t2114-door-can-make.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const SIM = path.join(ROOT, 'sim', 'economy-sim.js');

const S = fs.readFileSync(SIM, 'utf8');
const cnt = (s, x) => s.split(x).length - 1;
const lineOf = (src, head) => { const i = src.indexOf(head); if (i < 0) return ''; const a = src.lastIndexOf('\n', i) + 1; return src.slice(a, src.indexOf('\n', i)); };
const DOOR_S = lineOf(S, ") return 'smith';   // ★[T2114]");
const DOOR_A = lineOf(S, ") return 'armorsmith';   // ★[T2114]");
const VAL_S = lineOf(S, "    case 'smith':       return ((v.counts.smith || 0)       > smithTarget(v) || (T2114_DOOR_CAN_MAKE");
const VAL_A = lineOf(S, "    case 'armorsmith':  return ((v.counts.armorsmith || 0)  > armorsmithTarget(v) || (T2114_DOOR_CAN_MAKE");
const TERM_S = " && (!T2114_DOOR_CAN_MAKE || t2114CanMake(v, 'smith'))";
const TERM_A = " && (!T2114_DOOR_CAN_MAKE || t2114CanMake(v, 'armorsmith'))";
const VTERM_S = " || (T2114_DOOR_CAN_MAKE && !t2114CanMake(v, 'smith'))";
const VTERM_A = " || (T2114_DOOR_CAN_MAKE && !t2114CanMake(v, 'armorsmith'))";
const cut = (l) => l.indexOf('   // ★[T2114]') < 0 ? l : l.slice(0, l.indexOf('   // ★[T2114]'));
const OLD_DOOR_S = cut(DOOR_S).replace(TERM_S, '').replace("_t1333ExportCast(v))))) return 'smith';", "_t1333ExportCast(v)))) return 'smith';");
const OLD_DOOR_A = cut(DOOR_A).replace(TERM_A, '');
const OLD_VAL_S = cut(VAL_S).replace(VTERM_S, '') + '   // ★S2 대장장이(청동·철 무기)';
const OLD_VAL_A = cut(VAL_A).replace(VTERM_A, '');

if (process.env.T2114_CHILD === '1') {
  const Module = require('module'); const _c = Module.prototype._compile;
  const MUT = process.env.T2114_MUT ? JSON.parse(process.env.T2114_MUT) : [];
  Module.prototype._compile = function (content, filename) {
    if (filename === SIM) {
      for (const [a, b] of MUT) { const n = content.split(a).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n, a: a.slice(0, 80) })); process.exit(0); } content = content.replace(a, b); }
      // 문 글자 그대로를 모듈 안에서 셈(정본 · 사본 파일의 그 줄을 읽는다)
      const ln = (h) => { const i = content.indexOf(h, content.indexOf('function pickDeficitJob_rational(v, world) {')); const a = content.lastIndexOf('\n', i) + 1; return content.slice(a, content.indexOf('\n', i)); };
      const cond = (l, j) => l.slice(l.indexOf('if (') + 4, l.indexOf(") return '" + j + "';"));
      const ls = ln(") return 'smith';"), la = ln(") return 'armorsmith';");
      content += `\nmodule.exports.__t2114Iron = function (v) { return _ironWeaponCapable(v) && (v.storage.iron || 0) >= 0.4 && (v.storage.stone || 0) >= (stoneRealOn() ? 0 : 0.2); };`;
      content += `\nmodule.exports.__t2114Door = function (v, counts, N) { return [${cond(ls, 'smith')}, ${cond(la, 'armorsmith')}]; };\n`;
    }
    return _c.call(this, content, filename);
  };
  const log = console.log; console.log = () => {};
  const out = {};
  try {
    const E = require(SIM);
    out.K = E.T2114_DOOR_CAN_MAKE;
    const v = E.createVillage({ name: '시험', initialPop: 60, fertility: 1, water: 0.5, game: 0.6, wood: 1, ore: 0.5, stone: 0.5, tin: 0.3 });
    for (let d = 100; d < 105; d++) E.tickVillage(v, d);
    const st = v.storage; const oreKeys = Object.keys(st).filter((k) => /^ore/.test(k));
    const zeroOre = () => { for (const k of oreKeys) st[k] = 0; };
    zeroOre(); st.hide = 500; st.stone = 500; st.armor = 0; st.copper = 20; st.tin = 5; st.iron = 0; v.counts.warrior = 10;
    const N = v.npcs.length; const C = () => Object.assign({}, v.counts, { smith: 0, armorsmith: 0 });
    const npc = v.npcs[0]; const job0 = npc.currentJob;
    const val = (job) => { npc.currentJob = job; const keep = v.counts[job]; v.counts[job] = 0; const r = E.opportunityCost(npc, v); v.counts[job] = keep; npc.currentJob = job0; return r; };
    const row = () => ({ door: E.__t2114Door(v, C(), N), cs: E.t2114CanMake(v, 'smith'), ca: E.t2114CanMake(v, 'armorsmith'), vs: val('smith'), va: val('armorsmith'), ts: E.smithTarget(v), ta: E.armorsmithTarget(v) });
    st.weapon = 5; out.low = row();                       // 원석 0 · 무기 적음(병기고 몫 밑)
    st.weapon = 80; out.full = row();                     // 원석 0 · 병기고 몫 참
    st.ore_copper = 5; out.oreIn = row();                 // 원석 옴(금속 과잉 → 녹일 것 아님 · 갑옷 투입은 됨)
    st.armor = 1e6; out.armorCap = row(); st.armor = 0;   // 갑옷 수요-캡 넘음
    zeroOre(); st.copper = 0; st.tin = 0; st.weapon = 80; st.ore_copper = 3; const _om = v.land.oreMix; v.land.oreMix = { copper: 1 }; out.smelt = row(); v.land.oreMix = _om; zeroOre();   // 녹일 원석 옴(금속 적음)
    st.copper = 0; st.iron = 5; out.iron = [E.t2114CanMake(v, 'smith'), E.__t2114Iron(v)];
    // 30날 궤적(문 · 값 표가 실제로 돌 때)
    st.copper = 20; st.tin = 5; st.iron = 0;
    for (let d = 105; d < 135; d++) E.tickVillage(v, d);
    out.traj = [v.npcs.length, +(v.storage.food || 0).toFixed(6), +(v.storage.weapon || 0).toFixed(6), +(v.storage.armor || 0).toFixed(6), JSON.stringify(v.counts)];
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 500); }
  console.log = log; process.stdout.write(JSON.stringify(out)); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra !== undefined && extra !== '' ? `  ${extra}` : '')); };
function child(env, mut) {
  const e = Object.assign({}, process.env, { T2114_CHILD: '1' });
  for (const k of ['T2114_DOOR_CAN_MAKE', 'T2114_MUT']) delete e[k];
  Object.assign(e, env); if (mut) e.T2114_MUT = JSON.stringify(mut);
  const r = spawnSync(process.execPath, [__filename], { env: e, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 180000 });
  try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (er) { return { err: (r.stderr || '').slice(-300) }; }
}
const J = (x) => JSON.stringify(x);
const KNOB = "process.env.T2114_DOOR_CAN_MAKE === '1'";

console.log('\nⓐ 끔(기본) = 종전');
const U = child({}), Z = child({ T2114_DOOR_CAN_MAKE: '0' });
ok(!U.err && U.K === false && Z.K === false, 'ⓐ 손잡이 거짓(미설정 · =0)', U.err || '');
ok(!!U.traj && J(U.traj) === J(Z.traj), 'ⓐ 미설정 = =0(30날 궤적)', J(U.traj));
const OLD = child({}, [[DOOR_S, OLD_DOOR_S], [DOOR_A, OLD_DOOR_A], [VAL_S, OLD_VAL_S], [VAL_A, OLD_VAL_A]]);
ok(!!OLD.traj && J(OLD.traj) === J(U.traj) && ['low', 'full', 'oreIn', 'armorCap', 'smelt'].every((k) => J([OLD[k].door, OLD[k].vs, OLD[k].va]) === J([U[k].door, U[k].vs, U[k].va])),
  'ⓐ 새 글자 넷을 종전 글자로 되돌린 사본 = 지금 끔(30날 궤적 · 다섯 자리 문 · 값 표)', OLD.err || OLD.mutErr || '');
ok(!!U.low && U.low.door[0] && U.low.door[1] && U.full.door[0] && U.full.door[1], 'ⓐ 끔 문은 원석 0 · 병기고 참에도 열림(종전 — 목표 수만 봄)', J([U.low.door, U.full.door]));

console.log('\nⓑ 함수 `t2114CanMake`');
ok(!!U.low && U.low.ca === false && U.oreIn.ca === true && U.armorCap.ca === false, 'ⓑ 갑옷장이: 원석 0 거짓 · 원석 옴 참 · 갑옷 수요-캡 넘음 거짓', J([U.low.ca, U.oreIn.ca, U.armorCap.ca]));
ok(!!U.low && U.low.cs === true && U.full.cs === false && U.smelt.cs === true, 'ⓑ 대장장이: 병기고 몫 밑 참 · 병기고 참 거짓 · 녹일 원석 옴 참', J([U.low.cs, U.full.cs, U.smelt.cs]));
ok(!!U.iron && U.iron[0] === U.iron[1], 'ⓑ 대장장이 철검 길 = 생산 줄 철검 문(`_ironWeaponCapable` · 철 0.4 · 돌)', J(U.iron));

console.log('\nⓒ 켬 — 문');
const ON = child({ T2114_DOOR_CAN_MAKE: '1' });
ok(!ON.err && ON.K === true && !!ON.traj, 'ⓒ 손잡이 참(=1) · 30날 판 돎', ON.err || '');
ok(!!ON.low && ON.low.door[1] === false && ON.oreIn.door[1] === true, 'ⓒ 원석 0 마을 갑옷장이 문 닫힘 → 원석 오면 열림', J([ON.low.door, ON.oreIn.door]));
ok(!!ON.full && ON.full.door[0] === false && ON.low.door[0] === true && ON.smelt.door[0] === true, 'ⓒ 병기고 찬 마을 대장장이 문 닫힘 → 무기 적으면 · 녹일 원석 오면 열림', J([ON.full.door, ON.low.door, ON.smelt.door]));
ok(!!ON.full && ON.full.ts > 0 && ON.low.ta > 0, 'ⓒ 닫힌 자리의 목표 수는 0 이 아님(문이 목표가 아니라 낼 수 있음으로 닫혔다)', J([ON.full.ts, ON.low.ta]));

console.log('\nⓓ 켬 — 값 표 붙듦');
ok(!!ON.low && ON.low.va === 0.005 && U.low.va > 0.005, 'ⓓ 원석 0 갑옷장이 = 0.005(끔 = 50 × 숙련)', J([ON.low.va, U.low.va]));
ok(!!ON.full && ON.full.vs === 0.005 && U.full.vs > 0.005 && ON.low.vs === U.low.vs, 'ⓓ 병기고 찬 대장장이 = 0.005 · 낼 수 있으면 끔과 같음', J([ON.full.vs, U.full.vs, ON.low.vs]));

console.log('\nⓔ 자리');
ok(cnt(S, KNOB) === 1, 'ⓔ 손잡이 읽기 하나');
ok(cnt(S, TERM_S) === 1 && cnt(S, TERM_A) === 1 && cnt(S, VTERM_S) === 1 && cnt(S, VTERM_A) === 1, 'ⓔ 문 둘 · 값 표 둘에 한 항씩');
ok(S.indexOf(DOOR_S) > S.indexOf('function pickDeficitJob_rational(v, world) {') && S.indexOf(VAL_S) > S.indexOf('function opportunityCost(npc, v, w) {') && S.indexOf(VAL_S) < S.indexOf('function pickDeficitJob_rational(v, world) {'), 'ⓔ 문은 `pickDeficitJob_rational` 안 · 값 표는 `opportunityCost` 안');
const BUN = fs.readFileSync(path.join(ROOT, 'sim', 'economy-engine.browser.js'), 'utf8');
ok(cnt(BUN, TERM_S) === 1 && cnt(BUN, TERM_A) === 1 && cnt(BUN, VTERM_S) === 1 && cnt(BUN, KNOB) === 1, 'ⓔ 번들이 같은 줄을 싣는다');
for (const lab of ['마을실험실.html', '전쟁실험실.html']) { const p = path.join(ROOT, 'lab', lab); const L = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; ok(cnt(L, TERM_A) === 1 && cnt(L, VTERM_A) === 1, `ⓔ 랩 ${lab} 인라인 = 번들`); }

console.log('\nⓕ 미끼');
//   ★바꾼 자리 = 찾을 글자가 정본 파일에 있는 수(1 이 아니면 사본이 엉뚱한 줄을 바꾼다)
const nA = cnt(S, DOOR_A), nV = cnt(S, VAL_S);
const B1 = child({ T2114_DOOR_CAN_MAKE: '1' }, [[DOOR_A, OLD_DOOR_A]]);
ok(nA === 1 && !!B1.low && B1.low.door[1] === true, 'ⓕ 미끼 [자명 통과 금지] 갑옷장이 문에서 T2114 항을 뺀 사본 — 켬에도 원석 0 마을 문 열림 ⇒ ⓒ 빨강', `바꾼 자리 ${nA} · ${J(B1.low && B1.low.door)}`);
const B2 = child({ T2114_DOOR_CAN_MAKE: '1' }, [[VAL_S, OLD_VAL_S]]);
ok(nV === 1 && !!B2.full && B2.full.vs > 0.005, 'ⓕ 미끼 [자명 통과 금지] 대장장이 값 표 줄을 종전으로 되돌린 사본 — 켬에도 병기고 찬 대장장이 값 50 × 숙련 ⇒ ⓓ 빨강', `바꾼 자리 ${nV} · ${J(B2.full && B2.full.vs)}`);

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
