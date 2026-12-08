#!/usr/bin/env node
// @regress
// @bait 3   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
// === scripts/test-t1734-cut-cap.js — T1734: 그날 벨 몫의 상한이 숲 하루 양을 읽는다(손잡이 `T1734_CUT_CAP` · 끔 기본) ===
//   식(sim/economy-sim.js `T1734` 머리 주석): 켬 = `t1650Labor` 의 cut = min(want, 오늘 서 있는 그루, 숲 하루 양 `t1710ForestDay(v)`)
//     · 끔 = 종전 cut = min(want, 서 있는 그루 ÷ D). 숲 하루 양 = 연료 칸 `t1710FuelWood` 이 읽는 그 함수(한 정본).
//   ① 순수 식 — dayCap 없음(null · undefined) = 종전 식(하네스가 따로 셈) · dayCap 있음 = min(want, stand, dayCap) ÷ per · 빈 일손 min
//   ② 숲 하루 양 = 연료 칸이 일손 상한 없이 읽는 값(마을마다 · per 0) = 독립 재계산 Σ종 그루 × 19.5 ÷ 성목 해 × k ÷ 3 ÷ 365
//   ③ 랩 판(`scripts/t17-metrics.js` 3날 · `-r` 로 `t1650Plan` 의 L 줄을 감싸 넘긴 인자를 잡음 · 제품 글자 무변):
//      끔(손잡이 없음 · '0' · 'yes') = 그날 L 이 종전 식 · 넘긴 dayCap null · 켬 = 넘긴 dayCap = 숲 하루 양 · L = 하루 양 상한 식
//   ④ null 길 — 켬이어도 k 0(땔감 고증 끔 · k 없음)이면 숲 하루 양 null → 종전 식
//   ⑤ 미끼 셋(사본 · 메모리 안 글자 바꿈) — (가) 끔이 샘 → ③ 끔 빨강 / (나) dayCap 무시 → ① 빨강 / (다) 서 있는 그루 min 을 뺌 → ① 빨강
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), SIM = path.join(ROOT, 'sim', 'economy-sim.js');

const BAITS = {
  ga: ["stand, T1734_CUT_CAP ? ((T1746_SAPLING_VALUE", "stand, true ? ((T1746_SAPLING_VALUE"],   // ★[T1746] 부르는 줄이 T1746 문을 품게 됨 — 같은 문(T1734 켬/끔)의 새 글자
  na: ["const cut = Math.min(want, dayCap != null ?", "const cut = Math.min(want, false ?"],
  da: ["Math.min(_st, Math.max(0, dayCap))", "Math.max(0, dayCap)"],
};
function patched(bait) {
  let s = fs.readFileSync(SIM, 'utf8');
  const sub = (a, b) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0) throw new Error('t1734 하네스: 자리 못 찾음/둘 — ' + a.slice(0, 60)); s = s.replace(a, () => b); };
  const b = bait && BAITS[bait]; if (b) sub(b[0], b[1]);
  return { get s() { return s; }, sub };   // s 는 sub 가 바꾼 뒤의 글자(게터)
}
if (process.env.T1734_H_CHILD === '1' && require.main !== module) {
  const Module = require('module'), orig = Module._extensions['.js'];
  const AT = "  v._t1642L = L; v._t1642Per = per; v._t1642Rest = free > 0 ? 1 - L / free : 1; v._t1642NeedLast = R; v._t1650S = Sstar;";
  Module._extensions['.js'] = function (m, fn) {
    if (fn === SIM) {
      const P = patched(process.env.T1734_BAIT);
      P.sub("  const L = t1650Labor(R.need, Sstar, store, R.days, per, free, stand, ", "  const L = global.__T1734W(t1650Labor, R.need, Sstar, store, R.days, per, free, stand, ");   // 넘긴 인자를 그대로 잡는다
      P.sub(AT, "  if (global.__T1734L) global.__T1734L(v, [R.need, Sstar, store, R.days, per, free, stand, L, T1734_CUT_CAP, t1710ForestDay(v), global.__T1734A]);\n" + AT);
      return m._compile(P.s, fn);
    }
    return orig(m, fn);
  };
  const OUT = process.env.T1734_H_OUT, rows = [];
  global.__T1734L = (v, a) => { rows.push(a); };
  global.__T1734W = (fn, ...a) => { global.__T1734A = a.length > 7 ? (a[7] === undefined ? null : a[7]) : null; return fn(...a); };
  process.on('exit', () => { fs.writeFileSync(OUT, JSON.stringify({ rows })); });
  return;
}

let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; bad.push(m); console.log('  ✗ ' + m); } };
const rel = (a, b) => Math.abs(a - b) / Math.max(1e-12, Math.abs(b));
const near = (a, b) => a === b || rel(a, b) < 1e-12 || Math.abs(a - b) < 1e-15;
// 하네스 쪽 식(제품과 따로)
function oldL(need, S, store, days, per, free, stand) {
  if (!(per > 0)) return 0;
  const D = Math.max(1, days), use = Math.max(0, need - store), rest = Math.max(0, store - need), want = (use + Math.max(0, (S || 0) - rest)) / D;
  return Math.min(Math.min(want, Math.max(0, stand == null ? Infinity : stand) / D) / per, Math.max(0, free));
}
function capL(need, S, store, days, per, free, stand, cap) {
  if (!(per > 0)) return 0;
  const D = Math.max(1, days), use = Math.max(0, need - store), rest = Math.max(0, store - need), want = (use + Math.max(0, (S || 0) - rest)) / D;
  return Math.min(Math.min(want, Math.max(0, stand == null ? Infinity : stand), Math.max(0, cap)) / per, Math.max(0, free));
}
function loadSim(bait) {   // 사본 모듈(미끼) — 메모리 안
  const P = patched(bait), M = new (require('module'))(SIM, module); M.filename = SIM; M.paths = require('module')._nodeModulePaths(path.dirname(SIM));
  M._compile(P.s, SIM); return M.exports;
}
function pureCheck(V) {
  let n = 0, good0 = 0, good1 = 0, rnd = 12345; const r = () => (rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 4000; i++) {
    const need = r() * 5000, S = r() < 0.3 ? 0 : r() * 3000, store = r() * 4000, days = 1 + Math.floor(r() * 365), per = r() < 0.05 ? 0 : 1 + r() * 300, free = Math.floor(r() * 200), stand = r() < 0.05 ? null : r() * 20000, cap = r() * 3000;
    n++;
    if (near(V.t1650Labor(need, S, store, days, per, free, stand), oldL(need, S, store, days, per, free, stand)) && near(V.t1650Labor(need, S, store, days, per, free, stand, null), oldL(need, S, store, days, per, free, stand))) good0++;
    if (near(V.t1650Labor(need, S, store, days, per, free, stand, cap), capL(need, S, store, days, per, free, stand, cap))) good1++;
  }
  // 서 있는 그루가 하루 양보다 작은 자리(물리 한도) 한 줄
  const phys = V.t1650Labor(1e6, 0, 0, 1, 1, 1e9, 50, 1e4) === 50;
  return { old: good0 === n, cap: good1 === n && phys, msg: `종전 ${good0}/${n} · 켬 ${good1}/${n} · 물리 한도 ${phys}` };
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't1734-'));
const CACHE = path.join(os.tmpdir(), 't1734-seedcache.json');
const BASE = { T1617_WOOD_DAY: '2', T1642_WOOD_SHARE: '1', T1650_WOOD_VALUE: '1', T1135_FUEL_EQ: '1', T1135_REGROW_K: '32', T1710_FUEL_FOREST: '1' };
function child(tag, env, bait) {
  const out = path.join(TMP, tag + '.json');
  const e = Object.assign({}, process.env, { T1734_H_CHILD: '1', T1734_H_OUT: out, LAB_SEEDCACHE: CACHE, T17_JSON: path.join(TMP, tag + '.t17.json') }, env);
  for (const k of ['T1734_CUT_CAP', 'T1107_REGROW_K', 'T1734_BAIT']) if (!(k in env)) delete e[k];
  for (const k of Object.keys(env)) if (env[k] === null) delete e[k];
  if (bait) e.T1734_BAIT = bait;
  const r = cp.spawnSync(process.execPath, ['-r', __filename, path.join(ROOT, 'scripts', 't17-metrics.js'), '3', '1020'], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (!fs.existsSync(out)) { console.log((r.stderr || '').slice(-2000)); throw new Error('자식 판 실패: ' + tag); }
  return JSON.parse(fs.readFileSync(out, 'utf8')).rows;
}
function runCheck(rows, wantOn) {   // rows: [need,S,store,days,per,free,stand,L,on,하루 양,넘긴 dayCap]
  let same = 0, diff = 0, capd = 0, passNull = 0, passDay = 0;
  for (const a of rows) {
    const o = oldL(a[0], a[1], a[2], a[3], a[4], a[5], a[6]);
    if (near(a[7], o)) same++; else diff++;
    if (a[9] != null && near(a[7], capL(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[9]))) capd++;
    if (a[10] === null) passNull++; else if (a[9] != null && a[10] === a[9]) passDay++;
  }
  const flag = rows.length > 0 && rows.every((a) => a[8] === wantOn);
  return { n: rows.length, same, diff, capd, flag, passNull, passDay };
}

console.log('T1734 — 그날 벨 몫의 상한이 숲 하루 양을 읽는다(손잡이 `T1734_CUT_CAP`)');
const V = require(SIM);
console.log('\n① 순수 식 `t1650Labor`');
{ const c = pureCheck(V); ok(c.old, 'dayCap 없음 = 종전 식(하네스 셈) — ' + c.msg); ok(c.cap, 'dayCap 있음 = min(want, 서 있는 그루, 하루 양) ÷ per · 빈 일손 min — ' + c.msg); }

console.log('\n② 숲 하루 양 = 연료 칸이 일손 없이 읽는 값 = 독립 재계산');
{ const TREES = require(path.join(ROOT, 'server', 'trees.json')).trees, MAT = {}; for (const [k, t] of Object.entries(TREES)) MAT[k] = +t.mature;
  const F = require(path.join(ROOT, 'sim', 't1650-forest.json')).villages;
  const r = cp.spawnSync(process.execPath, ['-e', `const V=require(${JSON.stringify(SIM)});const F=require(${JSON.stringify(path.join(ROOT, 'sim', 't1650-forest.json'))}).villages;const o={};for(const n of Object.keys(F))o[n]=[V.t1710ForestDay({name:n}),V.t1710FuelWood({name:n,npcs:[],_t1642Per:0})];o.__none=V.t1710ForestDay({name:'__없는마을__'});console.log(JSON.stringify(o));`], { cwd: ROOT, env: Object.assign({}, process.env, BASE), encoding: 'utf8' });
  const o = JSON.parse(r.stdout); let good = 0, n = 0;
  for (const name of Object.keys(F)) { const e = F[name]; if (!(e.S0 > 0)) continue; n++; let y = 0; for (const [s, c] of Object.entries(e.sp || {})) y += c * 19.5 / MAT[s]; const want = y * 32 / 3 / 365; if (o[name][0] != null && o[name][0] === o[name][1] && rel(o[name][0], want) < 1e-9) good++; }
  ok(good === n && n > 0, '마을마다 하루 양 = 연료 칸(일손 상한 없이) = Σ종 그루 × 19.5 ÷ 성목 해 × 32 ÷ 3 ÷ 365 — ' + good + '/' + n);
  ok(o.__none === null, '표에 없는 마을 = null'); }

console.log('\n③ 랩 3날 — 끔 = 종전 · 켬 = 하루 양 상한');
const R = {};
R.none = runCheck(child('off_none', BASE), false);
R.zero = runCheck(child('off_zero', Object.assign({}, BASE, { T1734_CUT_CAP: '0' })), false);
R.yes = runCheck(child('off_yes', Object.assign({}, BASE, { T1734_CUT_CAP: 'yes' })), false);
R.on = runCheck(child('on', Object.assign({}, BASE, { T1734_CUT_CAP: '1' })), true);
for (const t of ['none', 'zero', 'yes']) ok(R[t].flag && R[t].same === R[t].n && R[t].passNull === R[t].n, `끔(${t === 'none' ? '손잡이 없음' : t === 'zero' ? "'0'" : "'yes'"}) — L = 종전 식 ${R[t].same}/${R[t].n} · 넘긴 dayCap null ${R[t].passNull}/${R[t].n} 마을-날`);
ok(R.on.flag && R.on.capd === R.on.n, '켬 — L = 하루 양 상한 식 ' + R.on.capd + '/' + R.on.n);
ok(R.on.passDay === R.on.n, '켬 — 넘긴 dayCap = 연료 칸과 같은 숲 하루 양 ' + R.on.passDay + '/' + R.on.n + '(3날은 want 가 묶어 L 은 종전과 같음 — 상한이 닿는 꼴은 ① 순수 식)');

console.log('\n④ null 길 — 켬이어도 k 0 이면 종전');
{ const k0 = runCheck(child('on_k0', Object.assign({}, BASE, { T1734_CUT_CAP: '1', T1135_FUEL_EQ: null, T1135_REGROW_K: null })), true);
  ok(k0.n > 0 && k0.same === k0.n, 'k 0 · 하루 양 null = 종전 식 ' + k0.same + '/' + k0.n); }

console.log('\n⑤ 미끼 셋 — 사본이 빨강이어야 한다(바뀐 곳 정확히 한 곳)');
{ const b = runCheck(child('bait_ga', BASE, 'ga'), false); ok(!(b.same === b.n && b.passNull === b.n), '미끼 (가) 끔이 샘 — 바꾼 자리 1 · ③ 끔 넘긴 dayCap null ' + b.passNull + '/' + b.n + ' 빨강'); }
{ const c = pureCheck(loadSim('na')); ok(!c.cap, '미끼 (나) dayCap 무시 — 바꾼 자리 1 · ① ' + c.msg + ' 빨강'); }
{ const c = pureCheck(loadSim('da')); ok(!c.cap, '미끼 (다) 서 있는 그루 min 을 뺌 — 바꾼 자리 1 · ① ' + c.msg + ' 빨강'); }

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* 남아도 무해 */ }
console.log(`\n=== T1734: 통과 ${pass} · 실패 ${fail} ===`);
if (fail) { console.log('실패: ' + bad.join(' | ')); process.exit(1); }
