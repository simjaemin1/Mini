#!/usr/bin/env node
'use strict';
// @regress
// @bait 2
// === scripts/test-t2290-skip.js — T2290 µs 무변 줄이기: 한 바퀴 건넘 술어 슬롯 비트(T2306 켬 기본 · 되돌림 =0 · 같은 답) ===
//   (② 커널 준비 캐러밴 슬롯 비트는 T2306 에서 걷었다 — 커널 준비 고리는 종전 글자 · 캐러밴 칸 쓰기는 표지 안 단다)
//   존을 띄우지 않는다 — `server/zone.js` 글자에서 T2290 덩이(슬롯 표 · 술어) · 커널 준비 고리 · 머리 · 한 바퀴 `_sweepOne` · 한 바퀴 문을
//   **그대로 떠서** vm 에 싣고, 몸 60 · 틱 600 대본(술어 칸 쓰기 + 표지 · 캐러밴 되고 풀림 · players 듦 · 빠짐 · 다시 듦 · 계단 생김 · 한 바퀴 걸음 안에서 몸이 빠지고 듦)을
//   세 팔로 돈다: 끔(손잡이 없음 = 종전 글자) ↔ 켬('1') ↔ 견줌('v'). 걸음 함수는 (슬롯 번호 · 몸)만 적는 가짜(게이지만 종전처럼 마을 몸 허기 · 갈증을 꽉 채운다).
//   ① 끔 = 켬 = 견줌 — 틱마다 연 몸 차례 · 슬롯 번호가 다 같다(커널 준비 첫 거름을 지난 몸 · 한 바퀴 다섯 걸음에 든 몸)
//   ② 켬이 실제로 건넜다(한 바퀴 건넌 슬롯 > 0 · 빠른 틱 > 0) · 견줌 판 어긋난 틱 0
//   ③ 술어 칸 쓰기 전수 — server/*.js 에서 술어 칸(floor · onStairId · falling · z · hunger · thirst · handingOff · canadiaVillage · simVillageId)을
//      쓰는 줄은 표지(`T29.d(`)를 달았거나 아래 까닭 표(문 안 걸음 · 몸 아닌 것)에 든다.
//   ④ 존 적재 차례 — 표지 모듈 `T29` 는 zone · villages 머리에서 받는다(마을 init 이 모듈 적재 중 쓰기 자리를 부른다 · 늦으면 TDZ — 첫 판이 그랬다)
//   ★미끼 둘 [T1356 규약]: ⓐ 표지를 받아도 비트를 안 지우는 zone 사본 → ① 빨강 · ⓑ 표지 하나를 뗀 villages 사본 → ③ 빨강.
//   날짜 · 벽시계를 안 쓴다(씨앗 고정 난수 대본).
const path = require('path'), fs = require('fs'), vm = require('vm');
if (require.main === module) require('./lib-port').noCentral();   // [T1288 ⑯d] 존을 띄우지 않는다(zone.js 글자만 읽는다)
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓ ' + m + (d !== undefined ? '  ' + d : '')); } else { fail++; console.log('  ✗ ' + m + (d !== undefined ? '  ' + d : '')); } };
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ZONE = rd('server/zone.js'), MARK = (() => { try { return rd('server/t2290-mark.js'); } catch (e) { return null; } })();   // 옛 코드엔 없다 → 팔이 못 선다(① ② 빨강)
const bait = (src, a, b) => { const n = src.split(a).length - 1; return { src: n === 1 ? src.replace(a, () => b) : null, n }; };

// ── zone 글자 뜨기(표지 사이 그대로)
function cut(src, a, b, incl) {
  const i = src.indexOf(a); if (i < 0) return null;
  const j = src.indexOf(b, i + a.length); if (j < 0) return null;
  return src.slice(i, incl ? j + b.length : j);
}
function pieces(Z) {
  const P = {
    mod: cut(Z, 'const _t29 = {', 'let _wwCut = false;'),
    pre: cut(Z, '  if (T689_GC) { _wwCut = cut; players.forEach(_wwPreOne); }', 'else for (const p of players.values()) _wwPreOne(p);\n', true),
    one: cut(Z, '    const _sweepOne = (p) => {', '\n    };\n', true),
    sw: cut(Z, '    if (T29.SWEEP && T1554_Z && T774_ACTIVE_COL && T1467_STILL', 'else for (const p of players.values()) _sweepOne(p);\n    }', true),
    head: cut(Z, 'function _wwPreOne(p) {', "if (T1241_DES && p._des) return;"),
  };
  return P;
}

// ── 씨앗 난수(대본 — 벽시계 0)
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function arm(Z, MK, env, seed) {
  const P = pieces(Z);
  for (const k of Object.keys(P)) if (!P[k]) return { err: '글자 못 뜸: ' + k };
  if (!MK) return { err: '표지 모듈 없음(server/t2290-mark.js)' };
  const mk = { exports: {} };
  vm.runInNewContext(MK, { module: mk, exports: mk.exports, process: { env } });
  const T29m = mk.exports;
  const R = rng(seed), LOG = [];
  let wv = 1;
  class PMap extends Map { set(k, v) { wv++; return super.set(k, v); } delete(k) { const r = super.delete(k); if (r) wv++; return r; } }
  const players = new PMap();
  let nextPid = 1;
  const mkBody = (kind) => {
    const p = { pid: 'b' + (nextPid++), isNpc: kind !== 'h', simVillageId: kind === 'v' || kind === 'c' ? 1 : null, canadiaVillage: undefined, floor: 0, onStairId: null, falling: false, z: 0,
      hunger: 100, thirst: 100, handingOff: false, simCaravan: kind === 'c', simWar: kind === 'w' };
    return p;
  };
  for (let i = 0; i < 60; i++) { const r = R(), k = r < 0.5 ? 'v' : r < 0.75 ? 'c' : r < 0.85 ? 'h' : r < 0.92 ? 'w' : 'n'; const p = mkBody(k); players.set(p.pid, p); }
  const ctx = { console: { log() {}, error() {} }, process: { on() {}, env }, setInterval: () => ({ unref() {} }), require: (m) => { if (m === './t2290-mark') return T29m; throw new Error(m); },
    players, LOG, R, mkBody, Math, Uint8Array, Map, Object, JSON };
  ctx.AW = { wver: () => wv };
  ctx.hook = (p) => {   // 한 바퀴 걸음 안의 일(종전 게이지 + 대본 — 드물게 몸이 빠지고 듦)
    if (p.isNpc) { p.hunger = 100; p.thirst = 100; }
    const r = R();
    if (r < 0.004) players.delete(p.pid);
    else if (r < 0.008) { const q = mkBody('v'); players.set(q.pid, q); }
    else if (r < 0.010) { const ks = [...players.keys()]; players.delete(ks[(R() * ks.length) | 0]); }
  };
  const src = `
    let _t774I = 0; const T1554_Z = true, T774_ACTIVE_COL = true, T1467_STILL = true, T1197_BODY = false, T689_GC = ${seed % 2 === 0}, T1241_DES = false;
    const HUNGER_MAX = 100, THIRST_MAX = 100, ZONE_ID = 'm'; let _stairNone = true; const _t67st = { sweep: 0 };
    function _needAct(p) { return p.isNpc && !p.canadiaVillage; } function _t774Act() { return true; } function isPositionActive() { return true; }
    ${P.head} LOG.push('w' + _si + ':' + p.pid); }
    const T29 = require('./t2290-mark');
    ${P.mod}
    function _pre() { _t774I = 0; let cut = true, _wwCut = false;
${P.pre}
    }
    function _stairStepP(p) {} function _fallStepP(p, a) {} function _hpRegenStep(p, a) {} function _gaugeNetStep(p) {}
    function _gaugeStep(p) { LOG.push('s' + (_t774I - 1) + ':' + p.pid); hook(p); }
    function _sweep(stairs) { _stairNone = !stairs; _t774I = 0;
${P.one}
${P.sw}
    }
    this._pre = _pre; this._sweep = _sweep; this._t29 = typeof _t29 !== 'undefined' ? _t29 : null;`;
  try { vm.runInNewContext(src, ctx); } catch (e) { return { err: 'vm: ' + e.message }; }
  const ticks = [];
  const F = ['floor', 'onStairId', 'falling', 'z', 'hunger', 'thirst', 'handingOff', 'simVillageId', 'simCaravan', 'canadiaVillage'];
  for (let t = 0; t < 600; t++) {
    // 문 밖 일 — 술어 칸 쓰기(표지 · 제품 쓰기 자리 꼴) · 듦 · 빠짐 · 다시 듦
    const vals = [...players.values()];
    const nw = (R() * 4) | 0;
    for (let w = 0; w < nw && vals.length; w++) {
      const p = vals[(R() * vals.length) | 0], f = F[(R() * F.length) | 0], r = R();
      if (f === 'floor') p.floor = r < 0.5 ? 1 : 0; else if (f === 'onStairId') p.onStairId = r < 0.5 ? 's1' : null; else if (f === 'falling') p.falling = r < 0.5;
      else if (f === 'z') p.z = r < 0.5 ? 3 : 0; else if (f === 'hunger') p.hunger = r < 0.5 ? 60 : 100; else if (f === 'thirst') p.thirst = r < 0.5 ? 70 : 100;
      else if (f === 'handingOff') p.handingOff = r < 0.5; else if (f === 'simVillageId') p.simVillageId = r < 0.5 ? undefined : 2;
      else if (f === 'simCaravan') p.simCaravan = r < 0.5; else p.canadiaVillage = r < 0.3 ? 'c' : undefined;
      if (T29m.ON && f !== 'simCaravan') T29m.d(p);   // ★[T2306] 캐러밴 칸 쓰기는 표지를 안 단다(② 걷음 · 술어는 그 칸을 안 읽는다)
    }
    const r = R();
    if (r < 0.03) { const q = mkBody(R() < 0.5 ? 'v' : 'c'); players.set(q.pid, q); }
    else if (r < 0.05 && vals.length) players.delete(vals[(R() * vals.length) | 0].pid);
    else if (r < 0.06 && vals.length) { const p = vals[(R() * vals.length) | 0]; players.delete(p.pid); players.set(p.pid, p); }
    LOG.length = 0;
    ctx._pre();
    ctx._sweep(t % 97 > 90);   // 가끔 계단 있는 존(① 문이 안 선다)
    ticks.push(LOG.join(' '));
  }
  return { ticks, st: ctx._t29 && ctx._t29.st, sweep: 0 };
}
function same(A, B) { if (A.err || B.err) return { ok: false, at: A.err || B.err }; for (let t = 0; t < A.ticks.length; t++) if (A.ticks[t] !== B.ticks[t]) return { ok: false, at: 't' + t }; return { ok: A.ticks.length === B.ticks.length, at: null }; }

console.log('① 끔 = 켬 = 견줌(연 몸 차례 · 슬롯 번호 — 틱마다)');
const SEEDS = [7, 42, 1020];
const RES = {};
for (const s of SEEDS) {
  const off = arm(ZONE, MARK, { T2290_SWEEP: '0' }, s),   // ★[T2306] 켬 기본 — 끔 팔 = 되돌림 `=0` · 켬 팔 = 손잡이 없음
        on = arm(ZONE, MARK, {}, s), v = arm(ZONE, MARK, { T2290_SWEEP: 'v' }, s);
  RES[s] = { off, on, v };
  const a = same(off, on), b = same(off, v);
  ok(a.ok && b.ok, `① 씨앗 ${s} — 끔 ↔ 켬 · 끔 ↔ 견줌 600틱 같음`, a.ok && b.ok ? `연 몸 ${off.ticks.reduce((n, x) => n + (x ? x.split(' ').length : 0), 0)}` : `갈림 ${a.at || b.at}`);
}
console.log('② 켬이 실제로 건넜다 · 견줌 어긋남 0');
for (const s of SEEDS) {
  const st = RES[s].on.st || {}, sv = RES[s].v.st || {};
  ok(st.skip1 > 0 && st.fast1 > 0 && st.full1 > 0 && st.mid1 > 0, `② 씨앗 ${s} — 켬 건넌 슬롯 ${st.skip1} · 빠른 틱 ${st.fast1} · 몸 전부 틱 ${st.full1} · 걸음 중 바뀜 ${st.mid1}`);
  ok(sv.vt1 > 0 && sv.vbad1 === 0, `② 씨앗 ${s} — 견줌 틱 ${sv.vt1} · 어긋난 틱 ${sv.vbad1}`, (sv.vex || []).join(' '));
}
const OFFST = RES[7].off.st || {};
ok(OFFST.sync === 0 && OFFST.full1 === 0, '② 끔(=0) 판은 T2290 덩이가 한 번도 안 돈다(슬롯 표 · 비트 0)', JSON.stringify({ sync: OFFST.sync, full1: OFFST.full1 }));

// ── ③ 술어 칸 쓰기 전수
const FIELDS = 'floor|onStairId|falling|hunger|thirst|handingOff|canadiaVillage|simVillageId|z';
const WR = new RegExp(`\\b[A-Za-z_$][\\w$]*\\.(${FIELDS})\\s*(=(?!=)|\\+=|-=|\\*=|\\+\\+|--)`);
// 까닭 표 — 표지가 필요 없는 쓰기(파일 · 글자 조각 · 까닭)
const WHY = [
  ['server/zone.js', /entity\.(floor|z|onStairId|falling)\b/, '한 바퀴 걸음(계단 · 낙하) 안 — 문이 연 몸만 쓴다'],
  ['server/zone.js', /p\.hunger = HUNGER_MAX; p\.thirst = THIRST_MAX; return; \}/, '한 바퀴 게이지 걸음 안(마을 몸 꽉 채움)'],
  ['server/zone.js', /n\.floor = b\.floor \| 0/, '몹(넘어온 짐승) — players 밖'],
  ['server/zone.js', /FOOD_EFFECTS\[k\]\.hunger/, '먹을거리 표 — 몸 아님'],
  ['server/zone.js', /e\.z = Math\.round\(o\.z\)/, '방송 꾸러미 — 몸 아님'],
  ['server/zone.js', /G\.base = F; G\.z = F\.z;/, '칸 물음 이은 지도(T2433) — 몸 아님'],
  ['server/body.js', /p\.(hunger|thirst) = T508_DECAY_EXP/, '`Body.tick` — 한 바퀴 게이지 걸음 안에서만 불림'],
  ['server/predator-bandit.js', /r\.hunger/, '포식 도적 — players 밖'],
  ['server/villages.js', /sc\.hunger = /, '셈 사본(몸 아님)'],
];
function census(files) {
  const bad = [], why = {};
  for (const [f, src] of files) {
    src.split('\n').forEach((L, i) => {
      const code = L.replace(/\/\/.*$/, ''); if (!WR.test(code) || /^\s*\*/.test(L)) return;
      if (/T29\.d\(/.test(L)) return;
      const w = WHY.find(([wf, re]) => wf === f && re.test(L));
      if (w) { why[w[2]] = (why[w[2]] || 0) + 1; return; }
      bad.push(`${f}:${i + 1}`);
    });
  }
  return { bad, why };
}
console.log('⑤ [T2306] 켬 기본 — 손잡이 없음 = 켬 · `=0` = 종전 글자');
{ const ld = (env) => { if (!MARK) return {}; const m = { exports: {} }; vm.runInNewContext(MARK, { module: m, exports: m.exports, process: { env } }); return m.exports; };
  const d0 = ld({}), z0 = ld({ T2290_SWEEP: '0' });
  ok(d0.SWEEP === 1 && d0.ON === true && !d0.LOUD, '⑤ 손잡이 없음 = 켬(표지 켬 · 머리 줄 안 찍음)', JSON.stringify({ SWEEP: d0.SWEEP, ON: d0.ON, LOUD: d0.LOUD }));
  ok(z0.SWEEP === 0, '⑤ `T2290_SWEEP=0` = 되돌림(끔)', JSON.stringify({ SWEEP: z0.SWEEP }));
  const st = RES[42].on.st || {};
  ok(st.skip1 > 0, '⑤ 손잡이 없는 팔이 실제로 건넜다', `건넌 슬롯 ${st.skip1}`); }
console.log('③ 술어 칸 쓰기 전수(server/*.js)');
const SRV = fs.readdirSync(path.join(ROOT, 'server')).filter((f) => f.endsWith('.js')).map((f) => ['server/' + f, rd('server/' + f)]);
const C = census(SRV);
const nMark = SRV.reduce((n, [, s]) => n + (s.match(/if \(T29\.ON\) T29\.d\(/g) || []).length, 0);
ok(C.bad.length === 0 && nMark >= 30, '③ 표지 없는 술어 칸 쓰기 0(까닭 표 밖)', C.bad.length ? C.bad.join(' ') : `표지 ${nMark} · 까닭 표 ${Object.values(C.why).reduce((a, b) => a + b, 0)}줄`);

console.log('④ 존 적재 차례 — 표지 모듈은 첫 쓰기 자리보다 먼저 받는다(마을 init 이 모듈 적재 중에 쓰기 자리를 부른다 · 늦으면 TDZ 로 마을 시뮬이 안 선다)');
{ const iq = ZONE.search(/^const T29 = require\('\.\/t2290-mark'\);/m), iu = ZONE.indexOf('T29.ON'), ii = ZONE.indexOf('SimVillages.init(');
  ok(iq >= 0 && iq < iu && iq < ii, '④ `const T29 = require` 줄이 첫 `T29.ON` · `SimVillages.init(` 앞', `받음 ${iq} · 첫 쓰기 ${iu} · init ${ii}`); }
const VIL = rd('server/villages.js');
{ const iq = VIL.search(/^const T29 = require\('\.\/t2290-mark'\);/m), iu = VIL.indexOf('T29.ON');
  ok(iq >= 0 && iq < iu, '④ villages.js 도 머리에서 받는다', `받음 ${iq} · 첫 쓰기 ${iu}`); }
console.log('⑥ [T2306] ② 걷음 — 캐러밴 건넘 손잡이 · 문 · 캐러밴 칸 표지가 제품에 없다(커널 준비 고리 = 종전 글자)');
{ const all = SRV.map(([, x]) => x).join('\n');
  const left = ['T2290_CARAVAN', '_t29Pre', 'T29.D2', 'T29.CARAVAN'].filter((k) => all.split(k).length - 1 > (k === 'T2290_CARAVAN' ? 2 : 0));   // 머리말 두 줄(걷었다는 적바림)만 허락
  ok(left.length === 0, '⑥ 걷은 이름이 남지 않음', left.join(' ') || '0');
  const cm = SRV.reduce((n, [, x]) => n + (x.match(/simCaravan = [^;]*; if \(T29\.ON\) T29\.d\(/g) || []).length, 0);
  ok(cm === 0, '⑥ 캐러밴 칸 쓰기에 표지 0', String(cm)); }
console.log('미끼');
{ const b = bait(ZONE, 'for (let k = 0; k < D.length; k++) { const i = S.IX.get(D[k]); if (i !== undefined) sk[i] = 0; }', 'for (let k = 0; k < D.length; k++) { const i = S.IX.get(D[k]); }');
  const B = b.src ? [arm(b.src, MARK, { T2290_SWEEP: '0' }, 7), arm(b.src, MARK, { T2290_SWEEP: '1' }, 7)] : null;
  ok(b.n === 1 && B && !same(B[0], B[1]).ok, '미끼 ⓐ 표지를 받아도 ① 비트를 안 지우는 zone 사본 → ① 빨강', `바꾼 자리 ${b.n} · 갈림 ${B && same(B[0], B[1]).at}`); }
{ const V = rd('server/villages.js'), b = bait(V, 'p.simVillageId = vil.dbId; if (T29.ON) T29.d(p);', 'p.simVillageId = vil.dbId;');
  const C2 = b.src ? census(SRV.map(([f, s]) => [f, f === 'server/villages.js' ? b.src : s])) : null;
  ok(b.n === 1 && C2 && C2.bad.length === 1, '미끼 ⓑ 표지 하나를 뗀 villages 사본 → ③ 빨강', `바꾼 자리 ${b.n} · 잡힌 줄 ${C2 && C2.bad.join(' ')}`); }

console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
