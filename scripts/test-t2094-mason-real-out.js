#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t2094-mason-real-out.js — 석공 수 식이 "석공 1인 하루 석기 0.5" 가정 대신 그 마을이 실제로 낸 양을 읽게 `T2094_MASON_REAL_OUT`(끔 기본) ===
//
// ★왜 [T2094 · S2 T2087]
//   `masonTarget` 의 `perMasonOut = 0.5` ↔ 정본 1020 농촌 석공 하루 순 석기 0.23 · 0.31 · 0.35 — 식이 석공을 30 ~ 50 % 적게 불렀다.
//   켜면 마을 누계 칸 `v._t2094 = [곳간에 든 석기, 석공-날]`(석공 있고 석기 ÷ 도구 쓰는 이 ≤ TOOL_GLUT_X 인 날만)의 비를 `need` 가 읽는다(없으면 0.5).
//
// ★★이 하네스가 지키는 것
//   ⓐ 끔(기본) = 종전: 손잡이 거짓(미설정 · =0) · 30날 뒤 칸 없음(`_t2094` · `_t2094Day`) · 새 줄 셋을 종전 글자로 되돌린 사본과 30날 궤적 같음
//   ⓑ 단위: `t2094Out`(칸 없음 0.5 · [6, 20] → 0.3) · `t2094Close`(석공 둘 · 든 0.7 → [0.7, 2] · 넘친 날 · 석공 없는 날은 안 더하고 그날 칸만 비움)
//   ⓒ 켬: 손잡이 참 · 같은 마을 `masonTarget` 이 누계 [3, 20](0.15)에서 칸 없을 때보다 큼(끔이면 같음) · 30날 판이 누계 칸을 쌓음
//   ⓓ 저장: 켬 30날 마을을 운영 저장 문(`serializeEcon` → `restoreEcon`)으로 왕복 — 누계 칸 · 그날 칸 같음
//   ⓔ 자리: 손잡이 읽기 하나 · 생산 줄 · 틱 머리 닫기 · `need` 줄 · 번들 · 랩 두 벌
//   ⓕ 미끼: 저장 건너뜀 목록에 `_t2094` 를 넣은 villages 사본 → ⓓ 빨강 · `need` 가 0.5 로 되돌린 줄 사본 → ⓒ 빨강
//
// 실행: node scripts/test-t2094-mason-real-out.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const SIM = path.join(ROOT, 'sim', 'economy-sim.js');
const VIL = path.join(ROOT, 'server', 'villages.js');

if (process.env.T2094_CHILD === '1') {
  const Module = require('module'); const _c = Module.prototype._compile;
  const MUT = process.env.T2094_MUT ? JSON.parse(process.env.T2094_MUT) : [];
  Module.prototype._compile = function (content, filename) {
    for (const [f, a, b] of MUT) if (filename === (f === 'sim' ? SIM : VIL)) { const n = content.split(a).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n })); process.exit(0); } content = content.replace(a, b); }
    return _c.call(this, content, filename);
  };
  const log = console.log; console.log = () => {};
  const out = {};
  try {
    const E = require(SIM);
    out.K = E.T2094_MASON_REAL_OUT;
    if (typeof E.t2094Out === 'function') {
      out.o = [E.t2094Out({}), E.t2094Out({ _t2094: [6, 20] }), E.t2094Out({ _t2094: [0, 20] })];
      const mk = (jobs, tool, day) => ({ npcs: jobs.map((j) => ({ currentJob: j })), storage: { tool }, _t2094Day: day });
      const a = mk(['mason', 'mason', 'farmer', 'farmer'], 1, 0.7); E.t2094Close(a);
      const g = mk(['mason', 'farmer'], 100, 0.7); E.t2094Close(g);
      const z = mk(['farmer', 'farmer'], 1, 0.7); E.t2094Close(z);
      out.cl = [a._t2094 || null, a._t2094Day, g._t2094 || null, g._t2094Day, z._t2094 || null, z._t2094Day];
    }
    const v = E.createVillage({ name: '시험', initialPop: 20, fertility: 1, water: 0.5, game: 0.6, wood: 1, ore: 0.5, stone: 0.25 });
    v.storage.tool = 0; v.storage.stone = 50;   // 석기 없이 시작(첫 곳간 석기 133 은 덮음 > 2.5 라 누계가 안 쌓인다)
    for (let d = 100; d < 103; d++) E.tickVillage(v, d);
    { const keep = v._t2094; v._t2094 = [3, 20]; const m1 = E.masonTarget(v); delete v._t2094; const m0 = E.masonTarget(v); if (keep) v._t2094 = keep; out.mt = [m0, m1]; }
    for (let d = 103; d < 130; d++) E.tickVillage(v, d);
    out.traj = [v.npcs.length, +(v.storage.food || 0).toFixed(6), +(v.storage.tool || 0).toFixed(6), JSON.stringify(v.counts)];
    out.has = ['_t2094' in v, '_t2094Day' in v]; out.cum = v._t2094 || null; out.day = v._t2094Day;
    const V = require(VIL);
    const H = V.__p3Bind({ ready: true, zoneId: 't2094', deps: { players: new Map() }, villages: [], byDbId: new Map(), byEcon: new Map(), world: { day: 130 }, routeCache: new Map() });
    const r = H.restoreEcon(H.serializeEcon(v), E); out.rs = [r._t2094 || null, r._t2094Day];
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 400); }
  console.log = log; process.stdout.write(JSON.stringify(out)); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra !== undefined && extra !== '' ? `  ${extra}` : '')); };
function child(env, mut) {
  const e = Object.assign({}, process.env, { T2094_CHILD: '1' });
  for (const k of ['T2094_MASON_REAL_OUT', 'T2094_MUT']) delete e[k];
  Object.assign(e, env); if (mut) e.T2094_MUT = JSON.stringify(mut);
  const r = spawnSync(process.execPath, [__filename], { env: e, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 120000 });
  try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (er) { return { err: (r.stderr || '').slice(-300) }; }
}
const S = fs.readFileSync(SIM, 'utf8'), VS = fs.readFileSync(VIL, 'utf8');
const cnt = (s, x) => s.split(x).length - 1;
const near = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-9;
const J = (x) => JSON.stringify(x);
const KNOB = "process.env.T2094_MASON_REAL_OUT === '0'";   // [T2151] 켬 기본 — 끔 읽기
const PROD_NEW = "      else { v.storage[r] = (v.storage[r] || 0) + (amt - tax); if (T2094_MASON_REAL_OUT && r === 'tool') v._t2094Day = (v._t2094Day || 0) + (amt - tax); }";
const PROD_OLD = '      else v.storage[r] = (v.storage[r] || 0) + (amt - tax);';
const CLOSE = '  if (T2094_MASON_REAL_OUT) t2094Close(v);';
const PICK = '  const _t2094p = T2094_MASON_REAL_OUT ? t2094Out(v) : perMasonOut;';
const NEED_NEW = '  let need = wearPerDay / _t2094p + deficit / (_t2094p * 50);';
const NEED_OLD = '  let need = wearPerDay / perMasonOut + deficit / (perMasonOut * 50);';
const SKIP_LINE = "  '_world',            // world 순환 참조 (복원 시 재부착)";
const lineOf = (src, head) => { const i = src.indexOf(head); return i < 0 ? '' : src.slice(i, src.indexOf('\n', i)); };

console.log('\nⓐ 끔(=0) = 종전 · 미설정 = 켬 [T2151]');
const Z = child({ T2094_MASON_REAL_OUT: '0' }), U = Z, UN = child({});   // [T2151] 켬 기본 — 끔 팔은 '0'
ok(!U.err && U.K === false && Z.K === false, 'ⓐ 손잡이 거짓(=0)', U.err || '');
ok(!UN.err && UN.K === true, 'ⓐ 미설정 = 켬(손잡이 참)', UN.err || '');
ok(!!U.has && U.has[0] === false && U.has[1] === false, 'ⓐ 끔 30날 뒤 마을에 칸 없음(`_t2094` · `_t2094Day`)', J(U.has));
const OLD = child({ T2094_MASON_REAL_OUT: '0' }, [['sim', lineOf(S, PROD_NEW), PROD_OLD], ['sim', lineOf(S, CLOSE) + '\n', ''], ['sim', lineOf(S, PICK) + '\n', ''], ['sim', lineOf(S, NEED_NEW), NEED_OLD]]);
ok(!!OLD.traj && J(OLD.traj) === J(U.traj) && J(OLD.mt) === J(U.mt), 'ⓐ 새 줄 넷을 종전 글자로 되돌린 사본 = 지금 끔(30날 궤적 · 석공 목표)', OLD.err || OLD.mutErr || '');

console.log('\nⓑ 단위');
ok(!!U.o && U.o[0] === 0.5 && near(U.o[1], 0.3) && U.o[2] === 0.5, 'ⓑ t2094Out: 칸 없음 0.5 · [6, 20] → 0.3 · 낸 것 0 → 0.5', J(U.o));
ok(!!U.cl && J(U.cl[0]) === J([0.7, 2]) && U.cl[1] === 0, 'ⓑ t2094Close: 석공 둘 · 석기 1 ÷ 쓰는 이 2 → [0.7, 2] · 그날 칸 0', J(U.cl));
ok(!!U.cl && U.cl[2] === null && U.cl[3] === 0 && U.cl[4] === null && U.cl[5] === 0, 'ⓑ t2094Close: 덮음 > 2.5 날 · 석공 없는 날 = 안 더함 · 그날 칸만 비움');

console.log('\nⓒ 켬 — `need` 가 실제 값을 읽는다');
const ON = child({ T2094_MASON_REAL_OUT: '1' });
ok(!ON.err && ON.K === true, 'ⓒ 손잡이 참(=1)', ON.err || '');
ok(!!UN.traj && !!ON.traj && J(UN.traj) === J(ON.traj), 'ⓒ 미설정 = =1(30날 궤적) [T2151]', J(UN.traj));
ok(!!ON.mt && ON.mt[1] > ON.mt[0] && !!U.mt && U.mt[1] === U.mt[0], 'ⓒ 누계 [3, 20](0.15) — 켬 석공 목표 > 칸 없을 때(0.5) · 끔은 같음', `켬 ${J(ON.mt)} · 끔 ${J(U.mt)}`);
ok(!!ON.cum && ON.cum[1] > 0 && ON.cum[0] >= 0 && ON.has[1] === true, 'ⓒ 켬 30날 판이 누계 칸을 쌓음', J(ON.cum));

console.log('\nⓓ 저장 → 되살림');
ok(!!ON.rs && !!ON.cum && J(ON.rs[0]) === J(ON.cum) && ON.rs[1] === ON.day, 'ⓓ 운영 저장 문(`serializeEcon` → `restoreEcon`) 왕복 — 누계 칸 · 그날 칸 같음', `${J(ON.rs)} ↔ ${J([ON.cum, ON.day])}`);
ok(cnt(VS, SKIP_LINE) === 1 && !/'_t2094/.test(VS.slice(VS.indexOf('const SERIALIZE_SKIP'), VS.indexOf(']);', VS.indexOf('const SERIALIZE_SKIP')))), 'ⓓ 저장 건너뜀 목록에 `_t2094` 칸 없음');

console.log('\nⓔ 자리');
ok(cnt(S, KNOB) === 1, 'ⓔ 손잡이 읽기 하나');
ok(cnt(S, PROD_NEW) === 1 && cnt(S, CLOSE) === 1 && cnt(S, PICK) === 1 && cnt(S, NEED_NEW) === 1 && cnt(S, NEED_OLD) === 0, 'ⓔ 생산 줄 · 틱 머리 닫기 · 고르기 · `need` 줄 하나씩(종전 `need` 글자 0)');
ok(S.indexOf(CLOSE) > S.indexOf('function tickVillage(v, day) {') && S.indexOf(CLOSE) < S.indexOf('  if (v.npcs.length === 0) return;', S.indexOf('function tickVillage(v, day) {')), 'ⓔ 닫기는 tickVillage 머리(빈 마을 돌아섬 앞)');
const BUN = fs.readFileSync(path.join(ROOT, 'sim', 'economy-engine.browser.js'), 'utf8');
ok(cnt(BUN, PROD_NEW) === 1 && cnt(BUN, CLOSE) === 1 && cnt(BUN, NEED_NEW) === 1, 'ⓔ 번들이 같은 줄을 싣는다');
for (const lab of ['마을실험실.html', '전쟁실험실.html']) { const p = path.join(ROOT, 'lab', lab); const L = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; ok(cnt(L, PROD_NEW) === 1 && cnt(L, NEED_NEW) === 1, `ⓔ 랩 ${lab} 인라인 = 번들`); }

console.log('\nⓕ 미끼');
//   ★바꾼 자리 = 찾을 글자가 정본 파일에 있는 수(1 이 아니면 사본이 엉뚱한 줄을 바꾼다)
const nSkip = cnt(VS, SKIP_LINE), nPick = cnt(S, PICK);
const B1 = child({ T2094_MASON_REAL_OUT: '1' }, [['vil', SKIP_LINE, SKIP_LINE.replace("'_world',", "'_world', '_t2094',")]]);
ok(nSkip === 1 && !!B1.cum && !(B1.rs && J(B1.rs[0]) === J(B1.cum)), 'ⓕ 미끼 [자명 통과 금지] 누계 칸을 저장에서 뺀 villages 사본 — 되살린 칸이 다름 ⇒ ⓓ 빨강', `바꾼 자리 ${nSkip} · ${J(B1.rs)} ↔ ${J(B1.cum)}`);
const B2 = child({ T2094_MASON_REAL_OUT: '1' }, [['sim', PICK, '  const _t2094p = perMasonOut;']]);
ok(nPick === 1 && !!B2.mt && B2.mt[1] === B2.mt[0], 'ⓕ 미끼 [자명 통과 금지] `need` 가 0.5 로 되돌린 줄 사본 — 켬에도 석공 목표 같음 ⇒ ⓒ 빨강', `바꾼 자리 ${nPick} · ${J(B2.mt)}`);

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
