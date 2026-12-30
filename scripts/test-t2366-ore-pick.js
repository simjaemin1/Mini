#!/usr/bin/env node
// @regress
// @bait 8
// === scripts/test-t2366-ore-pick.js — 「지금 할 일」이 광석 부탁을 고를 때 빨리 캘 수 있는 것부터 · 바위 답은 잠든 땅까지 (T2366) ===
// ★왜 [지시 T2366 · T2364 표] 칸이 광석 부탁끼리는 삯이 큰 것을 골라 어촌1 은 금(54분)을 구리(3분)보다, 임업1 은 은(512분)을 납(33분)보다 먼저 권했다 ·
//   바위 칸 물음은 켜진 땅(손님 둘레 5×5 청크)만 봐 121걸음 앞 바위를 두고 "없음"이라 답했다.
// 클라 칸(vm · 제품 글자 그대로):
//   ① 답이 오면 기대 분 짧은 것 먼저 · 닿는 광맥 없는 것은 닿는 것 뒤 · 답 앞 · 물음 없음 → 종전(삯) · 남은 수 · 걸음 · 이미 캔 분을 셈 · 같은 분이면 삯
//      나무 부탁이 있으면 그것 먼저(묻지도 않음) · 가려낸 금을 가졌으면 납품 · 못 가졌을 땐 가려낸 꼴로 갈라지지 않음
//   ② 60분 넘으면 "여러 날 걸리는 부탁입니다" 한 마디 · 60분 안이면 없음 · ★[T2461] 걸릴 분은 늘 말함(종전 = 안 말함)
//   ③ 다시 묻기 — 칸을 옮겨도 60초 안에는 안 묻고 · 60초 뒤나 부탁이 바뀌면 묻는다 · 둘레 밖 답이 와도 앞 답을 둔다
//   ⑦ 나무 답이 있다가 재료를 모으러 조금 나와 "없음"이 되면 앞 답의 자리를 말한다("다른 부탁을 보십시오"에 3분 서던 것) · 그 자리 가까이에서도 없거나 300걸음 넘게 떠나면 종전
// 존 아이(새 세계):
//   ④ 광석 물음의 걸음 = 광물마다 따로 물은 광맥 답의 걸음 · 하나 캐는 분 = 그 칸의 품위 · 몫으로 따로 셈한 값 · 닿는 광맥 없음 = null · 마을 사람은 안 듦 · 모르는 품목만이면 안 듦
//   ⑤ 캐다 만 칸이 있으면 그 칸까지 · 캔 분이 실림 · 다시 칠 타 수보다 걸음이 더 들면 가장 가까운 칸(광맥 두 걸음 앞에서 152걸음 밖 38/60 칸으로 돌려보내던 것)
//   ⑥ 바위 — 둘레만 켠 답 = 넓게 켠 답 · 셈한 뒤 거둔 바위는 빠짐 · 찾기가 청크를 켜지 않음
// 미끼: ㉠ 분을 안 봄 → ① · ㉡ 한 마디를 뺌 → ② · ㉢ 다시 묻기 박자를 뺌 → ③ · ㉣ 캐다 만 칸을 안 봄 → ⑤ · ㉤ 잠든 청크 바위를 안 봄 → ⑥ · ㉥ 광물 몫을 안 봄 → ④ · ㉦ 걸음을 안 견주고 늘 캐다 만 칸 → ⑤ · ㉧ 앞 나무 답을 안 달아 둠 → ⑦
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm');
const { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ZB = {
  d: ['({ item, dig: _t2365DigCell(p, item), goal:', '({ item, dig: null, goal:'],
  e: ['for (const [x, y, sk, cut] of _farOfChunk(cx, cy).rk) {', 'for (const [x, y, sk, cut] of []) {'],
  g: ['return w * Specialty.MINE_SWING_MS / 1000 * MOVE_SPEED / 32;', 'return 1e6;'],
  f: ["share = m === '*' ? 1 : (+mix[m] || 0)", 'share = 1'],
};
const ORES = ['ore_copper', 'ore_gold', 'ore_lead', 'ore_obsidian', 'ore_silver', 'ore_tin'];

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2366'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39966)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  if (arm !== 'on') {
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) for (const [a, b] of arm.split('').map((k) => ZB[k])) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: 'bait ' + a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE); console.log = _l;
  const H = Zone.__testBind(), SV = H.SimVillages, T = require(path.join(ROOT, 'server/terrain.js')), S = require(path.join(ROOT, 'server/specialty.js')), C = (t) => t * 32 + 16, out = {}, got = [];
  const mk = (id) => ({ playerId: id, id, name: id, x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } });
  const g = mk('t2366'); H.players.set('s1', g);
  const ask = (kind, item, x, y) => { g.x = x; g.y = y; H._t2262Last.delete('t2366|' + kind); const n0 = got.length; H._t2262Ask(g, item ? { kind, item } : { kind }); const inQ = H._t2262Q.length; for (let t = 0; t < 400000 && H._t2262Q.length; t++) H._t2262Tick(50); return { inQ, a: got.slice(n0).filter((m) => m.type === 'reach_hint').pop() || null }; };
  try {
    const V = SV.clientVillages() || [], by = (n) => V.find((v) => v.name === n), at = (a) => a && [a.ok, a.steps, a.dir];
    // ⑥ 바위 — 다른 자리를 켜기 전에 먼저
    out.rock = ['광산4', '어촌1'].map((nm) => {
      const v = by(nm), x = C(v.cx), y = C(v.cy); H._t2182Wake(x, y);
      const cut = [...H.resources.values()].filter((r) => r.type === 'rock' && r.hp > 0).map((r) => [r, r.hp]); for (const [r] of cut) r.hp = 0;   // 산 세계처럼 켜진 둘레의 바위를 다 캔 셈
      const n0 = H.resources.size, a = ask('rock', null, x, y).a, still = H.resources.size === n0;
      let gone = null;
      if (a && a.ok) {   // 답한 바위를 장부에 거둔 것으로 적으면 그 바위는 더는 답이 아님
        const cs = 1024, cx = Math.floor(a.gx / cs), cy = Math.floor(a.gy / cs), k = H._farOfChunk(cx, cy).rk.find((q) => Math.abs(q[0] - a.gx) <= 1 && Math.abs(q[1] - a.gy) <= 1);
        if (k) { const had = H.harvestedSeeds.get(k[2]); H.harvestedSeeds.set(k[2], H.gameDayNow()); const b = ask('rock', null, x, y).a; gone = !(b && b.gx === a.gx && b.gy === a.gy); if (had === undefined) H.harvestedSeeds.delete(k[2]); else H.harvestedSeeds.set(k[2], had); }
      }
      for (let dx = -5120; dx <= 5120; dx += 1024) for (let dy = -5120; dy <= 5120; dy += 1024) H._t2182Wake(x + dx, y + dy);
      const b = ask('rock', null, x, y).a; for (const [r, h] of cut) r.hp = h;
      return { nm, a: at(a), b: at(b), still, gone };
    });
    // ④ 광석 — 마을 셋
    out.ores = ['어촌1', '광산4', '임업1'].map((nm) => {
      const v = by(nm), x = C(v.cx), y = C(v.cy); H._t2182Wake(x, y);
      const A = ask('ores', ORES.join(','), x, y).a, row = { nm, item: A && A.item === ORES.join(','), ok: 0, none: 0, bad: [] };
      for (const k of ORES) {
        const q = ask('vein', k, x, y).a, L = A && A.list && A.list[k];
        if (!q || !q.ok) { if (L === null) row.none++; else row.bad.push([k, 'none']); continue; }
        const m = k.slice(4), p = T.oreProbAt('hanbando', q.ex, q.ey), mix = T.oreMixAt('hanbando', q.ex, q.ey) || {}, one = S.CHUNK_KG / (S.mineChunkKg(0) * p * mix[m]);
        if (L && L.steps === q.steps && Math.abs(L.one - one) <= 0.01 + one * 0.001 && Math.abs(L.walk - q.steps / 2 / 60) < 0.02 && L.dug === 0) row.ok++; else row.bad.push([k, L, q.steps, one]);
      }
      return row;
    });
    const f = by('어촌1'), x0 = C(f.cx), y0 = C(f.cy);
    g.isNpc = true; out.npc = ask('ores', 'ore_gold', x0, y0).inQ; g.isNpc = false; out.junk = ask('ores', 'wood,zzz', x0, y0).inQ;
    // ⑤ 캐다 만 칸 — 가장 가까운 금 칸에서 더 간 칸을 다섯 타
    const n = ask('vein', 'ore_gold', x0, y0).a; let B = null;
    H._t2182Wake(n.ex, n.ey);
    for (let r = 4; r <= 14 && !B; r++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const h = ask('vein', 'ore_gold', n.ex + dx * r * 32, n.ey + dy * r * 32).a; if (h && h.ok && h.here) { B = h; break; } }
    if (B) {
      g.toolItems = [{ id: 'q', type: 'pickaxe', d: 1000, max: 1000 }]; g.equippedTool = g.equipped = 'q'; g.x = B.ex; g.y = B.ey; for (let i = 0; i < 6; i++) { g._mineT = 0; H.mineOreCell(g); }
      const d = ask('vein', 'ore_gold', x0, y0).a, L = ask('ores', 'ore_gold,ore_tin', x0, y0).a.list.ore_gold; out.dig = { vein: d.steps, dig: d.dig, near: n.steps, L };
      const rec = H.minedCells.get(Math.floor(B.ex / 32) + '_' + Math.floor(B.ey / 32)), w = rec.w; rec.w = 2; const d2 = ask('vein', 'ore_gold', x0, y0).a, L2 = ask('ores', 'ore_gold,ore_tin', x0, y0).a.list.ore_gold; rec.w = w;
      out.few = { steps: d2.steps, dig: d2.dig || null, L: L2.steps, dug: L2.dug };   // 두 타 = 네 걸음 몫
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}
if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js');
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();

function clientRun(src) {
  const me = { x: 3216, y: 3216 }, CLK = { t: 1e6 }, sent = [];
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: me.x, y: me.y },
    localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(m), myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(Cx); vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, Cx); vm.runInContext(rd('public/water-e.js'), Cx);
  const ko = { ore_gold: '금 광석', ore_copper: '구리 광석', ore_silver: '은 광석', ore_lead: '납 광석', ore_tin: '주석 광석', gold: '금', pickaxe: '곡괭이', wood: '나무', hide: '가죽', stone: '돌' };
  const TC = { bare: {}, via: { wood: { verb: 'chop', res: 'tree' } }, verbs: { chop: { ok: ['axe'], make: 'crude_axe', act: '나무를 벨' }, attack: { ok: [], make: 'crude_axe', act: '싸울' } } };
  const asked = [];
  const plan = (rows, list, x) => {
    const I = Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', ''], quest: { item: rows[0].item, remain: 1 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null, itemKo: (k) => ko[k] || k, words: (a, b) => '쪽', wordsCell: 32, wordsNear: 10, foodFx: {}, toolCfg: TC, recipes: { pickaxe: { cost: { wood: 3, stone: 5 } } },
      bldRecipes: {}, cookRecipes: {}, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, bag: {}, nearRes: () => null, boardFood: () => null, fishWater: () => null, winterOff: false, day: false, tools: [{ id: 'p', type: 'pickaxe', d: 9 }, { id: 'a', type: 'axe', d: 9 }], held: 'p', boards: () => ({ rows }),
      reach: (k, item) => { asked.push(k); return k === 'ores' ? (list ? { ok: true, item, list } : null) : k === 'vein' ? { ok: true, item, dir: '남쪽', steps: 12, around: false } : null; } }, x || {});
    Cx.__I = I; const p = vm.runInContext('onbNextPlan(__I)', Cx) || {}; return { k: p.qItem, p, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') };
  };
  const R = (item, rew, remain, give) => ({ item, remain: remain || 1, rewQty: rew, give: give || null }), W = (one, walk, dug) => ({ steps: 1, walk: walk || 0, one, dug: dug || 0 });
  const E = [R('ore_copper', 1), R('ore_gold', 9, 1, ['ore_gold', 'gold']), R('ore_silver', 6), R('ore_tin', 20)], EL = { ore_copper: W(3), ore_gold: W(54), ore_silver: W(54), ore_tin: null };
  const r = { a: [] };
  { const rows = E.slice(); while (rows.length) { const q = plan(rows, EL); r.a.push(q.k); if (rows.length === 4) r.first = q; rows.splice(rows.findIndex((z) => z.item === q.k), 1); } }   // 하나씩 채운 셈
  r.old = ((q) => [q.p.oreWait === true, q.k === undefined])(plan(E.slice(0, 3), null)); r.wood = (() => { asked.length = 0; const q = plan(E.concat([R('wood', 1)]), EL); return [q.k, asked.includes('ores')]; })();
  r.many = plan([R('ore_copper', 1, 20), R('ore_gold', 9)], EL).k; r.walk = plan([R('ore_copper', 1), R('ore_lead', 1)], { ore_copper: W(3, 9), ore_lead: W(11) }).k; r.dug = plan([R('ore_gold', 1), R('ore_silver', 9)], { ore_gold: W(54, 0, 1), ore_silver: W(54) }).k;
  r.tie = plan([R('ore_copper', 1), R('ore_lead', 9)], { ore_copper: W(3), ore_lead: W(11) }).k;   // ★[T2461] 둘 다 15분 안 — 층이 아니라 분이 가름
  r.bag = plan(E, EL, { bag: { gold: 1 } }).k; r.hide = plan([R('hide', 9), R('ore_gold', 1, 1, ['ore_gold', 'gold'])], { ore_gold: W(105) });
  const I6 = [R('ore_silver', 3), R('ore_lead', 1)], IL = { ore_silver: W(512, 1), ore_lead: W(33, 1) }; r.i1 = plan(I6, IL); r.i2 = plan(I6.slice(0, 1), IL); r.none = plan([R('ore_tin', 1)], { ore_tin: null });
  // ③ 진짜 물음 · 답 길
  const get = (item, dx) => { Cx.myAbsPredicted.x = me.x + (dx || 0) * 32; Cx.__k = item; const n = sent.length; const A = vm.runInContext("onbReachGet({ meta: {} }, 'ores', __k)", Cx); return [sent.length - n, A && A.list && A.list.v]; };
  const take = (m) => { Cx.__m = Object.assign({ type: 'reach_hint', kind: 'ores', x: me.x, y: me.y, gap: 1000 }, m); vm.runInContext('onbReachTake(__m)', Cx); };
  r.g0 = get('a,b'); take({ item: 'a,b', ok: true, list: { v: 1 } }); CLK.t += 5000; r.g1 = get('a,b', 3); r.g2 = get('a', 3); take({ item: 'a', ok: true, list: { v: 2 } }); CLK.t += 61000; r.g3 = get('a', 5);
  take({ item: 'a', ok: false, out: true, x: me.x + 160 }); r.g4 = get('a', 5);
  // ⑦ 나무 답이 있다가 "없음" — d = 앞 답 끝 칸까지 걸음
  const tree = (d) => { for (const m of [{ ok: true, dir: '쪽', steps: d, ex: me.x - d * 32, ey: me.y }, { ok: false }, { ok: false }]) { Cx.__m = Object.assign({ type: 'reach_hint', kind: 'tree', x: me.x, y: me.y, gap: 1000 }, m); vm.runInContext('onbReachTake(__m)', Cx); }
    const A = vm.runInContext("onbReachGet({ meta: {} }, 'tree')", Cx); Cx.myAbsPredicted.x = me.x;
    return plan([R('ore_copper', 1)], EL, { tools: [{ id: 'a', type: 'axe', d: 9 }], held: 'a', reach: (k, item) => (k === 'tree' ? A : k === 'ores' ? { ok: true, item, list: EL } : null) }).t; };
  r.w139 = tree(139); r.w20 = tree(20); r.w400 = tree(400);
  return r;
}
const T = {
  h: (r) => /걸어서 닿는 나무는 쪽으로 139걸음입니다\./.test(r.w139) && !/다른 부탁을 보십시오/.test(r.w139),
  a: (r) => r.a.join() === 'ore_copper,ore_gold,ore_silver,ore_tin' && r.i1.k === 'ore_lead' && r.tie === 'ore_copper',
  b: (r) => /여러 날 걸리는 부탁입니다\. /.test(r.i2.t) && !/여러 날/.test(r.i1.t + r.first.t),
  c: (r) => r.g0[0] === 1 && r.g1[0] === 0 && r.g1[1] === 1 && r.g2[0] === 1 && r.g3[0] === 1,
};
console.log('\n=== 빨리 캘 수 있는 광석 부탁부터 (T2366) ===');
const R = clientRun(LSRC);
ok(T.a(R), '① 기대 분 짧은 것 먼저 · 같은 분이면 삯 · 닿는 광맥 없는 것은 맨 뒤', `${R.a.join(' → ')} | 임업1 ${R.i1.k}`);
ok(R.old.every(Boolean), '① 답이 오기 전 → 광맥을 찾는 중(★[T2412] 종전 = 삯 큰 것)', JSON.stringify(R.old));
ok(R.wood[0] === 'wood' && R.wood[1] === false, '① 나무 부탁이 있으면 그것 먼저 · 묻지도 않음', JSON.stringify(R.wood));
ok(R.many === 'ore_gold' && R.walk === 'ore_lead' && R.dug === 'ore_gold', '① 남은 수 · 걸음 · 이미 캔 분을 셈', [R.many, R.walk, R.dug].join(' · '));
ok(R.bag === 'gold' && R.hide.k === 'ore_gold', '① 가려낸 금을 가졌으면 납품 먼저 · 칸이 길을 못 말하는 가죽보다 광석 먼저', `${R.bag} · ${R.hide.k}`);
ok(/이 둘레에는 주석 광맥|광맥/.test(R.none.t) && R.none.k === 'ore_tin' && !/여러 날/.test(R.none.t), '① 닿는 광맥 없는 부탁뿐이면 종전대로 그 부탁', R.none.t);
ok(T.b(R) && /여러 날/.test(R.hide.t), '② 60분 넘는 부탁만 "여러 날 걸리는 부탁입니다"', R.i2.t);
ok(/한 개 얻는 데 보통 9시간쯤/.test(R.i2.t) && /한 개 얻는 데 보통 3분쯤/.test(R.first.t), '② ★[T2461] 걸릴 분을 말함');
ok(T.c(R), '③ 칸을 옮겨도 60초 안에는 안 묻고 · 부탁이 바뀌거나 60초 뒤엔 물음', JSON.stringify([R.g0, R.g1, R.g2, R.g3]));
ok(R.g4[1] === 2, '③ 둘레 밖 답이 와도 앞 답을 둠', JSON.stringify(R.g4));
ok(T.h(R), '⑦ 나무 둘레를 조금 벗어나도 앞 답의 자리를 말함', R.w139);
ok(/나무가 없습니다\. 다른 부탁을 보십시오/.test(R.w20) && /나무가 없습니다\. 다른 부탁을 보십시오/.test(R.w400), '⑦ 그 자리 가까이에서도 없음(베임) · 300걸음 밖 → 종전', R.w20);

function run(arm) {
  return new Promise((res) => {
    const c = spawn(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT }); let o = '', e = '';
    c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { e += d; });
    const kill = setTimeout(() => c.kill('SIGKILL'), 900000);
    c.on('close', (rc) => { clearTimeout(kill); try { res(JSON.parse(o.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2))); } catch (x) { res({ err: `rc=${rc} ${e.slice(-300)}` }); } });
  });
}
(async () => {
const O = {}; await Promise.all(['on', 'def', 'g'].map(async (a) => { O[a] = await run(a); }));   // 'def' = 서로 안 겹치는 세 미끼를 한 아이에
const S = O.on;
const TS = {
  d: (o) => !!(o.dig && o.dig.dig && o.dig.L && o.dig.vein !== o.dig.near && o.dig.L.steps === o.dig.vein && o.dig.L.dug === 0.1),
  g: (o) => !!(o.few && o.few.steps === o.dig.near && !o.few.dig && o.few.L === o.dig.near && o.few.dug === 0),
  e: (o) => Array.isArray(o.rock) && o.rock.length === 2 && o.rock.every((q) => q.a && q.a[0] === true && JSON.stringify(q.a) === JSON.stringify(q.b)),
  f: (o) => Array.isArray(o.ores) && o.ores.length === 3 && o.ores.every((q) => q.item && !q.bad.length) && o.ores.reduce((a, q) => a + q.ok, 0) >= 6,
};
ok(!S.err, '[전제] 존 아이가 다 돌았다', S.err);
ok(TS.f(S) && S.ores.some((q) => q.none > 0), '④ 광물마다 걸음 = 광맥 답 · 캐는 분 = 품위 · 몫으로 따로 셈한 값 · 없으면 null', JSON.stringify(S.ores));
ok(S.npc === 0 && S.junk === 0, '④ 마을 사람 · 광석 아닌 품목은 줄에 안 듦');
ok(TS.d(S), '⑤ 캐다 만 칸까지의 걸음 · 캔 분(6타 = 0.1분)', JSON.stringify(S.dig));
ok(TS.g(S), '⑤ 두 타만 친 먼 칸이면 가장 가까운 칸(광맥 답 · 광석 답 둘 다)', JSON.stringify(S.few));
ok(TS.e(S), '⑥ 바위 — 둘레만 켠 답 = 넓게 켠 답', JSON.stringify(S.rock));
ok((S.rock || []).length === 2 && S.rock.every((q) => q.still && q.gone === true), '⑥ 찾기가 청크를 안 켬 · 셈한 뒤 거둔 바위는 빠짐');

console.log('\n미끼');
const CB = {
  a: ['(c.m < best.m || (c.m === best.m && c.rw > best.rw))', '(c.rw > best.rw)', ['const F = no && ctx && q && ', 'const F = 0 && ']],   // ★[T2474] 총 분 견줌(`onbAskFast`)이 같은 광석을 다시 바로잡으므로 그것도 끄고 본다
  b: ["${pk.long ? '여러 날 걸리는 부탁입니다. ' : ''}", ''],
  c: ['  if (!old && (!A || A.cell', '  if ((!A || A.cell'],
  h: ['return (d >= 40 && d <= 300) ? w : null;', 'return null;'],
};
const bait = (k) => { const X2 = CB[k][2], n = LB.count(LSRC, CB[k][0]) * (X2 ? LB.count(LSRC, X2[0]) : 1); let red = false; if (n === 1) { try { const s1 = LSRC.split(CB[k][0]).join(CB[k][1]); red = !T[k](clientRun(X2 ? s1.split(X2[0]).join(X2[1]) : s1)); } catch (e) { red = false; } } return { n, red }; };
const ZSRC = rd('server/zone.js'), zb = (k) => { const n = LB.count(ZSRC, ZB[k][0]), o = n === 1 ? (k === 'g' ? O.g : O.def) : { err: 'n' }; return { n, red: !o.err && !TS[k](o), e: o.err || '' }; };
const ba = bait('a'), bb = bait('b'), bc = bait('c'), bd = zb('d'), be = zb('e'), bf = zb('f'), bg = zb('g'), bh = bait('h');
ok(ba.n === 1 && ba.red, '미끼 ㉠ 분을 안 보고 삯만 → ① 빨강 — 바꾼 자리 1곳', `${ba.n}`);
ok(bb.n === 1 && bb.red, '미끼 ㉡ 한 마디를 뺌 → ② 빨강 — 바꾼 자리 1곳', `${bb.n}`);
ok(bc.n === 1 && bc.red, '미끼 ㉢ 다시 묻기 박자를 뺌 → ③ 빨강 — 바꾼 자리 1곳', `${bc.n}`);
ok(bd.n === 1 && bd.red, '미끼 ㉣ 캐다 만 칸을 안 봄 → ⑤ 빨강 — 바꾼 자리 1곳', `${bd.n} ${bd.e}`);
ok(be.n === 1 && be.red, '미끼 ㉤ 잠든 청크 바위를 안 봄 → ⑥ 빨강 — 바꾼 자리 1곳', `${be.n} ${be.e}`);
ok(bf.n === 1 && bf.red, '미끼 ㉥ 광물 몫을 안 봄 → ④ 빨강 — 바꾼 자리 1곳', `${bf.n} ${bf.e}`);
ok(bg.n === 1 && bg.red, '미끼 ㉦ 걸음을 안 견줌 → ⑤ 빨강 — 바꾼 자리 1곳', `${bg.n} ${bg.e}`);
ok(bh.n === 1 && bh.red, '미끼 ㉧ 앞 나무 답을 안 달아 둠 → ⑦ 빨강 — 바꾼 자리 1곳', `${bh.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
})();
