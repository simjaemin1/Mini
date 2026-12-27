#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2412-fast-vein.js — 광석 답은 가까운 광맥이 아니라 빨리 끝나는 광맥 · 답 전에는 금을 안 말함 · 모아 둔 광석 몫도 짐 (T2412) ===
// ★왜 [지시 T2412 · 보고/T2410 5절] 어촌1 남쪽 80걸음의 구리는 45걸음 · 하나 65분으로 답했는데 마을 한복판에 하나 3분짜리가 있다. 답이 오기 전 첫 0.3분은 삯 큰 금을 말했다. 가려낸 몫은 품목마다 3.4 kg 까지 무게가 없었다.
// 존 아이(새 세계 · 어촌1):
//   ① 남쪽 80걸음 구리 — 걸음 + 캐는 분이 종전의 절반 밑 · 걸음은 진짜 길 그대로 · 광맥 물음도 같은 칸
//   ② 일곱 자리 · 광석 셋 · 모자란 수 1 이나 5 — 어디서도 종전보다 느린 답이 없고 · 두 물음의 걸음이 같음
//   ③ 답한 길을 따라 걸으며 다시 물으면 걸음이 줄기만 하고(딴 광맥으로 안 바뀜) 끝에서 "여기" · 그 칸이 캐다 만 칸이면 그 말도 함
//   ④ 끔(`T2412_FAST_VEIN=0`) = 종전 답(가까운 광맥) · 마을을 안 실은 물음도 종전
//   ⑤ 모아 둔 몫 6.4 kg — 짐 줄 · 캐는 문 · 걷는 빠르기가 같은 수로 무거워짐 · 마을 사람은 0 · 끔(`T2412_PART_KG=0`) = 종전
// 클라 칸(vm · 제품 글자):
//   ⑥ 광석 답 전 = 「광맥을 찾는 중」(품목 이름 없음) · 답이 오면 구리 · 물음을 안 받는 들판(`out`) = 종전 · 광석보다 가까운 부탁(돌)이 있으면 그 부탁
//   ⑦ 두 물음에 모자란 수를 싣는다
// 미끼: ㉠ 마을 쪽과 안 겨룸 → ① · ㉡ 답 전을 모름 → ⑥ · ㉢ 모인 몫을 안 셈 → ⑤
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), CFILE = path.join(ROOT, 'server', 'carry.js'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify;
const BAIT_A = ['if (_t2412Open(q)) return true;', 'if (0) return true;'], BAIT_C = ['kg += orePartKg(p);', ''];

if (process.env.T2412_CHILD) {
  const arm = process.env.T2412_CHILD, TMP = path.join(require('./lib-tmp').dir('t2412'), `w-${arm}-${process.pid}.db`), out = { bait: [0, 0] }, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46240)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '6' });   // 마을 여섯이면 어촌1 까지 선다(존 띄우기 55 → 13초)
  for (const k of ['T2412_FAST_VEIN', 'T2412_PART_KG']) if (arm === 'off') process.env[k] = '0'; else delete process.env[k];
  if (arm === 'bait') process.env.T2423_ALL_VEIN = '0'; else delete process.env.T2423_ALL_VEIN;   // ★[T2423] 켬이면 손님 쪽 찾기가 이미 가장 빠른 칸을 붙들어 겨룸이 빠져도 티가 안 난다 — 미끼는 끔에서
  const M = require('module'), c0 = M.prototype._compile;   // 존 글자 끝에 쓸 함수를 내는 줄만 더한다(제품 0줄) · 미끼 판은 한 곳씩 바꿈
  M.prototype._compile = function (src, f) {
    if (f === ZFILE) { if (arm === 'bait') { const r = LB.swap(src, BAIT_A[0], BAIT_A[1]); out.bait[0] = r.n; src = r.src; } src += '\nglobalThis.__t2412 = { mv: moveMultOf, dig: _t2365Dig };\n'; }
    if (f === CFILE && arm === 'bait') { const r = LB.swap(src, BAIT_C[0], BAIT_C[1]); out.bait[1] = r.n; src = r.src; }
    return c0.call(this, src, f);
  };
  console.log = console.warn = console.error = () => {};
  const H = require(ZFILE).__testBind(), Carry = require(CFILE), X = globalThis.__t2412, C = (t) => t * 32 + 16, IT = ['ore_copper', 'ore_gold', 'ore_silver'];
  const g = { pid: 's1', playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  H.players.set('s1', g);
  const ask = (kind, item, c, vid, n) => { g.x = C(c[0]); g.y = C(c[1]); H._t2262Last.clear(); const m0 = got.length; H._t2262Ask(g, Object.assign({ kind, item }, vid == null ? {} : { vid }, n == null ? {} : { n })); for (let i = 0; i < 4e5 && H._t2262Q.length; i++) H._t2262Tick(50); return got.slice(m0).filter((m) => m.type === 'reach_hint').pop(); };
  const free = (x, y) => { for (let r = 0; r < 20; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !H.isTerrainBlockedLocal(C(x + dx), C(y + dy))) return [x + dx, y + dy]; return null; };
  const real = (c, ex, ey) => { const S = H._t2262Open(C(c[0]), C(c[1]), true, 400, (x, y) => (C(x) === ex && C(y) === ey ? [x, y] : null)); H._t2262Run(S); return S.res; };
  const tot = (q, n) => (q ? q.walk + (q.first >= 0 ? q.first : q.one) + q.one * (n - 1) - q.dug : null);
  try {
    const v = H.SimVillages.clientVillages().find((q) => q.name === '어촌1'), at = (dx, dy) => free(v.cx + dx, v.cy + dy), S80 = at(0, 80);
    const a = ask('ores', IT.join(','), S80, v.id).list.ore_copper, w = ask('vein', 'ore_copper', S80, v.id), R = real(S80, w.ex, w.ey), no = ask('ores', IT.join(','), S80).list.ore_copper;
    out.south = { a, min: tot(a, 1), w: [w.ok, w.steps, w.back], real: R && R.d, no: tot(no, 1) };
    out.rows = []; if (arm !== 'bait') for (const [dx, dy, n] of [[0, 0, 5], [40, 0, 1], [-80, 0, 5], [0, 40, 1], [0, 80, 5], [0, -40, 1], [0, -80, 5]]) {
      const c = at(dx, dy), L = ask('ores', IT.join(','), c, v.id, Object.fromEntries(IT.map((k) => [k, n]))).list; for (const k of IT) { const q = L[k], b = ask('vein', k, c, v.id, n); out.rows.push([`${dx},${dy}`, k, n, q ? tot(q, n) : null, q ? q.steps : 0, b.ok ? b.steps : 0]); } }
    if (arm === 'on') {
      const s = []; for (let i = 0; i < R.path.length; i += 12) { const b = ask('vein', 'ore_copper', R.path[i], v.id); s.push([b.steps, b.ex === w.ex && b.ey === w.ey]); }
      out.walk = s; out.here = ask('vein', 'ore_copper', R.path[R.path.length - 1], v.id).here;
      const key = Math.floor(w.ex / 32) + '_' + Math.floor(w.ey / 32), one = ask('ores', 'ore_copper', S80, v.id).list.ore_copper; H.minedCells.set(key, { s: 1000, w: 30 }); X.dig.set('q', [key]);
      const d = ask('vein', 'ore_copper', S80, v.id), e = ask('ores', 'ore_copper', S80, v.id).list.ore_copper; out.dig = [d.dig, one.dug, e.dug]; H.minedCells.delete(key); X.dig.delete('q');
    }
    //   무게 — 원석 20 kg + 곡괭이 1.2 + 모인 몫 6.4 = 27.6(한도 25)
    const load = (part) => { g.inventory = { ore_chunk: 20 }; g.toolItems = [{ id: 'pk', type: 'pickaxe', d: 1e6, max: 100 }]; g.equipped = 'pk'; g.oreCarry = part; g.kgLedger = {}; g.lots = {}; g._mineT = 0; g._carryStage = 0; g.x = C(S80[0]); g.y = C(S80[1]);
      const c = Carry.payload(g), mv = X.mv(g), m0 = got.length; H.mineOreCell(g); const t = got.slice(m0).filter((m) => m.type === 'notice').map((m) => m.text).join(' '), m = /짐이 가득 찼습니다\(([\d.]+)\/([\d.]+)kg\)/.exec(t); return { kg: c.kg, over: c.over, mv, door: m ? +m[1] : null }; };
    const P = { gold: 3.4, iron_ore: 3 }; out.kg = [load({}), load(P), load({ gold: NaN, copper: -1 })];
    g.oreCarry = P; out.npc = [Carry.npcTotalKg(g), Carry.totalKg(Object.assign({}, g, { isNpc: true }))]; g.oreCarry = {}; out.npc.push(Carry.npcTotalKg(g), Carry.totalKg(g));
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2412_CHILD: arm }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) }); });
});
const LSRC = rd('public/client/70-lobby.js'), VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();
function client(src) {
  const me = { x: 3216, y: 3216 }, asked = [];
  const X = { console, Math, JSON, Map, Set, WeakMap, Date, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), localStorage: { getItem: () => null, setItem() {} }, myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
  const KO = { ore_gold: '금 광석', ore_copper: '구리 광석', pickaxe: '곡괭이', wood: '나무', stone: '돌' }, ROWS = [{ item: 'ore_copper', remain: 3, rewQty: 1 }, { item: 'ore_gold', remain: 1, rewQty: 9 }];
  const plan = (ores, rows, bag) => { X.__I = { state: { vid: 1 }, greet: { vid: 1, lines: ['', ''], quest: { item: 'ore_copper', remain: 3 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: (q) => (q === 1 ? { x: 9, y: 9, name: '어촌1' } : null), itemKo: (k) => KO[k] || k, words: () => '쪽', wordsCell: 32, wordsNear: 10, foodFx: {}, toolCfg: { bare: { stone: ['rock'] }, via: {}, verbs: {} }, recipes: { pickaxe: { cost: { wood: 3, stone: 5 } } },
    bldRecipes: {}, cookRecipes: {}, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, bag: bag || {}, nearRes: () => null, boardFood: () => null, fishWater: () => null, winterOff: false, day: false, tools: [{ id: 'p', type: 'pickaxe', d: 9 }], held: 'p', boards: () => ({ rows: rows || ROWS }),
    reach: (k, item, vid, n) => { asked.push([k, n]); return k === 'ores' ? ores && Object.assign({ item, vid }, ores) : k === 'vein' ? { ok: true, item, vid, dir: '남쪽', steps: 40, around: true } : null; } };
    const p = vm.runInContext('onbNextPlan(__I)', X) || {}; return { k: p.qItem, wait: !!p.oreWait, t: `${p.item} ${(p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('')}` }; };
  const L = { ok: true, list: { ore_copper: { steps: 40, walk: 0.3, one: 3, first: 4.6, dug: 0 }, ore_gold: { steps: 40, walk: 0.3, one: 54, first: 82, dug: 0 } } };
  const r = { none: plan(null), other: plan(Object.assign({}, L, { item: 'ore_tin', list: { ore_tin: null } })) }; asked.length = 0;
  Object.assign(r, { got: plan(L, null, { ore_copper: 1 }), n: ['ores', 'vein'].map((k) => (asked.find((q) => q[0] === k) || [])[1]), out: plan({ ok: false, out: true }), rock: plan(null, ROWS.concat([{ item: 'stone', remain: 1, rewQty: 1 }])) });
  return r;
}
const T = {
  a: (o, f) => !!(o.south && o.south.a && o.south.min < f.south.min / 2 && o.south.w[0] && o.south.w[2] == null && Math.abs(o.south.real - o.south.a.steps) <= 1 && Math.abs(o.south.w[1] - o.south.a.steps) <= 1),
  kg: (o) => !!o.kg && Math.abs(o.kg[1].kg - o.kg[0].kg - 6.4) < 1e-6 && !o.kg[0].over && o.kg[0].door === null && o.kg[1].over && o.kg[1].door === +o.kg[1].kg.toFixed(1) && o.kg[1].mv < o.kg[0].mv && o.kg[2].kg === o.kg[0].kg,
  c: (r) => r.none.wait && r.other.wait && /찾는 중/.test(r.none.t) && !/금|구리/.test(r.none.t),
};
(async () => {
  const [A, F, B] = await Promise.all(['on', 'off', 'bait'].map(run)), R = client(LSRC);
  ok(!A.err && !F.err && T.a(A, F), '① 남쪽 80걸음 구리 — 걸음 + 캐는 분이 종전의 절반 밑 · 걸음 = 진짜 길 · 두 물음이 같은 칸', A.err || F.err || `${F.south.min.toFixed(1)} → ${A.south.min.toFixed(1)}분 · ${F.south.a.steps} → ${A.south.a.steps}걸음(진짜 ${A.south.real.toFixed(1)})`);
  if (!A.err && !F.err) {
    const slow = A.rows.filter((r, i) => (r[3] === null) !== (F.rows[i][3] === null) || r[3] > F.rows[i][3] + 0.02), fast = A.rows.filter((r, i) => r[3] < F.rows[i][3] - 0.02).length;
    ok(A.rows.length === 21 && !slow.length && fast >= 10 && A.rows.every((r) => Math.abs(r[4] - r[5]) <= 1), '② 일곱 자리 · 광석 셋 · 모자란 수 1 · 5 — 종전보다 느린 답 0 · 두 물음의 걸음 같음', `빨라진 답 ${fast}/${A.rows.length} · 느린 답 ${J(slow)}`);
    ok(A.walk.length > 8 && A.walk.every((s, i) => s[1] && (!i || s[0] < A.walk[i - 1][0])) && A.here === true, '③ 길을 따라가며 다시 물어도 같은 칸 · 걸음이 줄기만 함 · 끝에서 "여기"', A.walk.map((s) => s[0]).join(' → '));
    ok(!!A.dig[0] && A.dig[0].w === 30 && A.dig[1] === 0 && A.dig[2] === 0.5, '③ 마을 쪽 칸이 캐다 만 칸이면 캔 몫을 쳐 주고 그 말도 함', J(A.dig));
    ok(F.south.min === F.south.no && A.south.no === F.south.no, '④ 끔 = 가까운 광맥 · 마을을 안 실은 물음은 켬에서도 종전', J([F.south.no, A.south.no]));
    ok(T.kg(A), '⑤ 모인 몫 6.4 kg — 짐 줄 · 캐는 문 · 걷는 빠르기가 같은 수로', J(A.kg));
    ok(A.npc[0] === A.npc[2] && A.npc[1] === A.npc[3], '⑤ 마을 사람 셈은 그대로', J(A.npc));
    ok(F.kg[1].kg === F.kg[0].kg && F.kg[1].door === null && F.kg[1].mv === F.kg[0].mv, '⑤ 끔 = 종전 무게', J(F.kg));
  }
  ok(T.c(R), '⑥ 답 전 — 광맥을 찾는 중 · 품목 이름 없음 · 딴 물음의 답도 답이 아님', R.none.t);
  ok(!R.got.wait && R.got.k === 'ore_copper' && !R.out.wait && R.out.k === 'ore_gold', '⑥ 답이 오면 구리 · 물음을 안 받는 들판은 종전(삯 차례)', `${R.got.t} / ${R.out.k}`);
  ok(!R.rock.wait && R.rock.k === 'stone', '⑥ 더 가까운 부탁(돌)이 있으면 안 기다림', R.rock.t);
  ok(J(R.n) === J([{ ore_copper: 2, ore_gold: 1 }, 2]), '⑦ 두 물음에 모자란 수(3개 가운데 1개 가짐 → 2)', J(R.n));
  console.log('\n미끼');
  ok(!B.err && B.bait[0] === 1 && !F.err && !T.a(B, F), '미끼 ㉠ 마을 쪽과 안 겨룸 → ① 빨강 — 바꾼 자리 1곳', B.err || `${B.south.min.toFixed(1)}분`);
  const s = LB.swap(LSRC, 'if (st) st.wait =', 'if (st) st.no ='), b = s.n === 1 ? client(s.src) : null;
  ok(!!b && !T.c(b) && b.none.k === 'ore_gold', '미끼 ㉡ 답 전을 모름 → ⑥ 빨강(금을 말함) — 바꾼 자리 1곳', b ? b.none.k : `${s.n}`);
  ok(!B.err && B.bait[1] === 1 && !T.kg(B), '미끼 ㉢ 모인 몫을 안 셈 → ⑤ 빨강 — 바꾼 자리 1곳', B.err || J(B.kg && B.kg.map((k) => k.kg)));
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
