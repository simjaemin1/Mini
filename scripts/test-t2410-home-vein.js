#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2410-home-vein.js — 부탁을 건 마을에서 걸어서 닿는 광맥은 손님이 어디서 묻든 「있음」 (T2410) ===
// ★왜 [지시 T2410 · 보고/T2407 5절] 광석 물음의 답이 손님이 물은 자리에서 잰 것이라, 광산5 구리(마을 가운데에서 121걸음)를 마을 동쪽 40걸음에서 물으면 "없음" → 칸이 금을 시켰다.
// 존 아이(새 세계 · 광산5):
//   ① 동쪽 40 · 80걸음 — 마을을 안 실으면 구리 없음 · 실으면 있음 · 걸음은 진짜 길(상한 없는 찾기)보다 짧지 않고 1.25배 안
//   ② 광맥 물음도 같은 걸음 · 쪽이 있음 · 그 길을 따라 걸으며 다시 물으면 늘 있음이고 걸음이 줄기만 함 · 끝에서 "여기"
//   ③ 손님 자리에서 닿는 곳은 마을을 실어도 답이 더 느려지지 않음(T2423 앞 = 같음) · 두 물음의 걸음이 같음
//   ④ 먼 이웃 마을 · 둘레 밖 들판 — `back` = 부탁 마을 · 마을을 안 실으면 종전(없음 · 밖)
//   ⑤ 마을 쪽 찾기는 마을 · 광석마다 하루 한 번 · 그 칸을 다 파면 다시 · 없는 마을 번호는 종전 · 끔(`T2410_HOME_VEIN=0`) = 종전
// 클라 칸(vm · 제품 글자):
//   ⑥ 두 물음에 부탁 마을을 싣고 · 구리(걸음 + 20분)가 가까운 금(234분)보다 먼저 · 멀리 있으면 그 마을로 돌아가라고 함
//   ⑦ 마을이 바뀌면 다시 묻고 · 같으면 60초 안에는 안 물음
// 미끼: ㉠ 마을 쪽 답을 안 채움 → ① · ㉡ 물음에 마을을 안 실음 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify;
const BAIT_A = ['if (!q.home) return false;', 'return false;'];

if (process.env.T2410_CHILD) {
  const arm = process.env.T2410_CHILD, TMP = path.join(require('./lib-tmp').dir('t2410'), `w-${arm}-${process.pid}.db`), out = { baitN: 0 }, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46210)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  if (arm === 'off') process.env.T2410_HOME_VEIN = '0'; else delete process.env.T2410_HOME_VEIN;
  if (arm === 'bait') { const M = require('module'), c0 = M.prototype._compile; M.prototype._compile = function (src, f) { if (f === ZFILE) { const r = LB.swap(src, BAIT_A[0], BAIT_A[1]); out.baitN = r.n; src = r.src; } return c0.call(this, src, f); }; }
  console.log = console.warn = console.error = () => {};
  const H = require(ZFILE).__testBind(), C = (t) => t * 32 + 16, IT = 'ore_copper,ore_gold,ore_silver';
  const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  H.players.set('s1', g);
  const ask = (kind, item, c, vid) => {
    g.x = C(c[0]); g.y = C(c[1]); H._t2262Last.clear(); const n = got.length; H._t2262Ask(g, Object.assign({ kind, item }, vid == null ? {} : { vid }));
    const q = H._t2262Q[0]; for (let i = 0; i < 4e5 && H._t2262Q.length; i++) H._t2262Tick(50);
    return Object.assign({ homeAsk: q && q.homeAsk ? q.homeAsk.length : null }, got.slice(n).filter((m) => m.type === 'reach_hint').pop());
  };
  const free = (x, y) => { for (let r = 0; r < 20; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !H.isTerrainBlockedLocal(C(x + dx), C(y + dy))) return [x + dx, y + dy]; return null; };
  const real = (c, ex, ey) => { const S = H._t2262Open(C(c[0]), C(c[1]), true, 500, (x, y) => (C(x) === ex && C(y) === ey ? [x, y] : null)); H._t2262Run(S); return S.res; };
  try {
    const V = H.SimVillages.clientVillages(), v = V.find((q) => q.name === '광산5'), at = (dx, dy) => free(v.cx + dx, v.cy + dy);
    out.east = [40, 80].map((d) => { const c = at(d, 0), no = ask('ores', IT, c).list.ore_copper, a = ask('ores', IT, c, v.id), k = a.list.ore_copper, w = ask('vein', 'ore_copper', c, v.id), R = w.ok ? real(c, w.ex, w.ey) : null;
      return { no, k, vid: a.vid === v.id, asked: a.homeAsk, w: [w.ok, w.steps, !!w.dir, !!w.pack], real: R && R.d }; });
    if (arm === 'on') {
      { const c = at(80, 0), w0 = ask('vein', 'ore_copper', c, v.id), P = real(c, w0.ex, w0.ey).path, s = []; for (let i = 0; i < P.length; i += 12) { const a = ask('vein', 'ore_copper', P[i], v.id); s.push(a.ok ? a.steps : -1); } const e = ask('vein', 'ore_copper', P[P.length - 1], v.id); out.walk = s; out.here = e.here === true; }
      { const c = at(-40, 0), a = ask('ores', IT, c), b = ask('ores', IT, c, v.id), p = ask('vein', 'ore_gold', c), q = ask('vein', 'ore_gold', c, v.id), min = (o) => o && +(o.walk + o.first - o.dug).toFixed(2), T = IT.split(',').map((k) => [min(a.list[k]), min(b.list[k])]); out.same = [T.every(([x, y]) => (x === null || x === undefined ? true : y <= x + 0.02)), Math.abs(q.steps - b.list.ore_gold.steps) <= 1, !!(a.list.ore_copper && p.ok), T]; }   // ★[T2423] 마을을 실으면 온 광맥 칸을 견주므로 "답이 같음" 대신 "더 느리지 않음"
      { const u = V.filter((q) => q.id !== v.id).map((q) => [Math.hypot(q.cx - v.cx, q.cy - v.cy), q]).sort((a, b) => a[0] - b[0]).filter((q) => q[0] > 420).slice(0, 12).map((q) => q[1]).find((q) => ask('vein', 'ore_copper', free(q.cx, q.cy)).ok === false), c = free(u.cx, u.cy), a = ask('vein', 'ore_copper', c, v.id), b = ask('ores', IT, c, v.id); out.far = [a.ok, a.back === v.id, a.steps > Math.hypot(c[0] - v.cx, c[1] - v.cy), !!b.list.ore_copper]; }
      { let o = null; for (let d = 200; d < 900 && !o; d += 20) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = [v.cx + a * d, v.cy + b * d]; if (c[0] > 0 && c[1] > 0 && !H.isTerrainBlockedLocal(C(c[0]), C(c[1])) && H._t2262Known(C(c[0]), C(c[1])) == null) { o = c; break; } }
        const a = ask('vein', 'ore_copper', o, v.id), b = ask('ores', IT, o, v.id), n = ask('vein', 'ore_copper', o), no = ['tin', 'lead', 'jade', 'obsidian', 'jade_nephrite', 'silver'].map((k) => 'ore_' + k).find((k) => ask('vein', k, at(0, 0), v.id).ok === false), t = ask('vein', no, o, v.id); out.out = [a.ok, a.back === v.id, !a.out, !!b.list.ore_copper, n.ok, n.out, t.ok, t.out];
        const z = ask('ores', no, o, v.id); out.none = [z.ok, z.out, z.list && z.list[no]]; }   // ★[T2427] 마을에서도 안 닿는 광석뿐인 「광석」 물음 — 종전은 존이 통째로 죽었다
      { const c = at(40, 0), w = ask('vein', 'ore_copper', c, v.id), key = Math.floor(w.ex / 32) + '_' + Math.floor(w.ey / 32), n1 = w.homeAsk; H.minedCells.set(key, { s: 0, w: 0 }); const b = ask('vein', 'ore_copper', c, v.id); H.minedCells.delete(key); out.dug = [n1, b.homeAsk, b.ok, b.ex !== w.ex || b.ey !== w.ey];
        const z = ask('ores', IT, c, 999999); out.bad = [z.list.ore_copper, z.vid]; }
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2410_CHILD: arm }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) }); });
});
const LSRC = rd('public/client/70-lobby.js'), VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();
function client(src) {
  const me = { x: 3216, y: 3216 }, CLK = { t: 1e6 }, sent = [], asked = [];
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: { x: me.x, y: me.y },
    localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(m), myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
  const KO = { ore_gold: '금 광석', ore_copper: '구리 광석', pickaxe: '곡괭이', wood: '나무', stone: '돌' }, rows = [{ item: 'ore_copper', remain: 1, rewQty: 1 }, { item: 'ore_gold', remain: 1, rewQty: 9 }], GO = { steps: 85, walk: 0.7, one: 233.8, dug: 0 };
  const plan = (vein) => { X.__I = { state: { vid: 1 }, greet: { vid: 1, lines: ['', ''], quest: { item: 'ore_copper', remain: 1 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: (q) => (q === 1 ? { x: 9, y: 9, name: '광산5' } : null), itemKo: (k) => KO[k] || k, words: () => '쪽', wordsCell: 32, wordsNear: 10, foodFx: {}, toolCfg: { bare: {}, via: {}, verbs: {} }, recipes: { pickaxe: { cost: { wood: 3, stone: 5 } } },
      bldRecipes: {}, cookRecipes: {}, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, bag: {}, nearRes: () => null, boardFood: () => null, fishWater: () => null, winterOff: false, day: false, tools: [{ id: 'p', type: 'pickaxe', d: 9 }], held: 'p', boards: () => ({ rows }),
      reach: (k, item, vid) => { asked.push([k, item, vid]); return k === 'ores' ? { ok: true, item, vid, list: { ore_copper: vid === 1 ? { steps: 240, walk: 2, one: 19.7, dug: 0 } : null, ore_gold: GO } } : k === 'vein' ? Object.assign({ ok: true, item, vid, dir: '남쪽', steps: 240, around: true }, vein) : null; } };
    const p = vm.runInContext('onbNextPlan(__I)', X) || {}; return { k: p.qItem, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join(''), at: p.target }; };
  const r = { near: plan({}), back: plan({ back: 1 }) }; r.vids = ['ores', 'vein'].map((k) => (asked.find((q) => q[0] === k) || [])[2]);
  const get = (vid) => { X.__v = vid; const n = sent.length; vm.runInContext("onbReachGet({ meta: {} }, 'ores', 'a,b', __v)", X); return sent.slice(n).map((m) => m.vid); };
  const take = (vid) => { X.__m = { type: 'reach_hint', kind: 'ores', item: 'a,b', vid, ok: true, list: {}, x: me.x, y: me.y, gap: 1000 }; vm.runInContext('onbReachTake(__m)', X); };
  r.g = [get(1)]; take(1); CLK.t += 5000; X.myAbsPredicted.x += 96; r.g.push(get(1), get(2)); take(2); CLK.t += 5000; r.g.push(get(2));
  return r;
}
const near = (e) => e.k && e.real > 155 && e.k.steps >= Math.round(e.real) - 1 && e.k.steps <= e.real * 1.25;
const T = { a: (o) => Array.isArray(o.east) && o.east.length === 2 && o.east.every((e) => e.no === null && near(e) && e.vid && e.k.one > 0), c: (r) => r.near.k === 'ore_copper' && r.vids.join() === '1,1' };
(async () => {
  const [A, OFF, B] = await Promise.all(['on', 'off', 'bait'].map(run)), R = client(LSRC);
  ok(!A.err && T.a(A), '① 동쪽 40 · 80걸음에서 구리 — 마을을 실으면 있음 · 걸음은 진짜 길의 1 ~ 1.25배', A.err || J(A.east));
  if (!A.err) {
    ok(A.east.every((e) => e.w[0] && Math.abs(e.w[1] - e.k.steps) <= 1 && e.w[2] && e.w[3]), '② 광맥 물음도 같은 걸음 · 쪽 · 짐 문턱', J(A.east.map((e) => e.w)));
    ok(A.walk.length > 8 && A.walk.every((s, i) => s > 0 && (!i || s < A.walk[i - 1])) && A.here, '② 길을 따라가며 다시 물어도 늘 있음 · 걸음이 줄기만 함 · 끝에서 "여기"', A.walk.join(' → '));
    ok(A.same.every(Boolean), '③ 손님 자리에서 닿으면 마을을 실어도 더 느려지지 않음 · 두 물음의 걸음 같음', J(A.same));
    ok(A.far.every(Boolean), '④ 먼 이웃 마을에서 — 부탁 마을로(`back`) · 광석 표에도 있음', J(A.far));
    ok(J(A.out) === J([true, true, true, true, false, true, false, true]), '④ 둘레 밖 들판 — 마을을 실으면 있음 · 안 실으면 종전 「밖」 · 마을에서도 안 닿는 광석은 「밖」', J(A.out));
    ok(J(A.none) === J([false, true, null]), '④ ★[T2427] 둘레 밖에서 마을에서도 안 닿는 광석뿐인 「광석」 물음 — 「밖」으로 답함(종전은 존이 죽음)', J(A.none));
    ok(A.east[0].asked === 3 && A.east[1].asked === 0 && A.dug[0] === 0 && A.dug[1] === 1 && A.dug[2] && A.dug[3], '⑤ 마을 쪽 찾기는 하루 한 번 · 다 판 칸이면 다시 재서 딴 칸', J([A.east.map((e) => e.asked), A.dug]));
    ok(A.bad[0] === null && A.bad[1] === 999999, '⑤ 없는 마을 번호 = 종전 답', J(A.bad));
  }
  ok(!OFF.err && OFF.east.every((e) => e.no === null && e.k === null && !e.w[0] && e.vid), '⑤ 끔 = 종전 답', OFF.err || J(OFF.east));
  ok(T.c(R), '⑥ 두 물음에 부탁 마을을 싣고 · 구리가 금보다 먼저', `${R.near.k} · ${J(R.vids)}`);
  ok(/구리 광맥은 광산5 마을에서 걸어서 닿습니다\. 먼저 그 마을로 돌아가십시오\./.test(R.back.t) && !!R.back.at && /240걸음/.test(R.near.t), '⑥ 멀리 있으면 부탁 마을로 돌아가라고 함', R.back.t);
  ok(J(R.g) === J([[1], [], [2], []]), '⑦ 같은 마을이면 60초 안에 안 묻고 · 마을이 바뀌면 묻는다', J(R.g));
  console.log('\n미끼');
  ok(B.baitN === 1 && !B.err && !T.a(B) && B.east.every((e) => e.k === null), '미끼 ㉠ 마을 쪽 답을 안 채움 → ① 빨강 — 바꾼 자리 1곳', B.err || J(B.east.map((e) => e.k)));
  const s = LB.swap(LSRC, "ks.join(','), vid, need)", "ks.join(','), undefined, need)"), b = s.n === 1 ? client(s.src) : null;
  ok(!!b && !T.c(b) && b.near.k === 'ore_gold', '미끼 ㉡ 물음에 마을을 안 실음 → ⑥ 빨강(금을 시킴) — 바꾼 자리 1곳', b ? b.near.k : `${s.n}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
