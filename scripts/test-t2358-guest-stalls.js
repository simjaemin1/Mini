#!/usr/bin/env node
// @regress
// @bait 9
// === scripts/test-t2358-guest-stalls.js — 새 손님 남은 멈춤 다섯: 덮인 단추 · 물 건너 잔가지 · 광맥 방향 · 낮 불 곁 · 늦은 갈대 답 (T2358) ===
// ★왜 [지시 T2358 · T2353 손님 판] 겨울 어촌1 은 모닥불 창이 「먹기」 단추를 덮어 허기 0 · 돌괭이 잔가지 칸은 물 건너 덤불만 보고 "조금 걸어 보십시오" ·
//   광석 부탁은 곡괭이를 든 뒤 광맥 방향이 없어 26분 · 봄 낮에 빈 가방으로 불 곁 8 ~ 9분 · 철 밖 농촌10 갈대 답 103 ~ 120초.
// 클라 칸(vm · 제품 글자 그대로):
//   ① `onbNextUnder` — 열린 왼쪽 창과 겹치면 그 창 밑 · 자리가 없으면 화면 아래 끝 | 안 겹침 · 창 없음 → null / 그리기까지: 게시판 + 모닥불 창이 열린 1100 × 800 에서 칸이 창과 안 겹치거나 위에 섬(`.over`)
//   ② 도구 재료 잔가지 — 보이는 덤불이 물 건너 · 안 보임 → 서버 길(쪽 · 걸음) · 답의 칸이면 "여기서" | 곧게 닿음 · 답 없음 · 마을 땅 안 → 종전 글
//   ③ 곡괭이를 가진 광석 부탁 — 손에 들기 → 광맥 쪽 · 걸음 → "여기가" → 없으면 다른 부탁 | 답 앞 · 둘레 밖 · 다른 품목의 답 → 종전 한 줄 · 물음에 품목이 실림
//   ④ 배고픔 1단계 · 안 추움 → 사다리(낚시 · 보이는 먹을 것) | 추위 무들 → 불 곁 그대로([T2400] 밤이어도 안 추우면 안 세움)
// 존 아이(새 세계 · 철 밖 달):
//   ⑤ 벽 질의를 건너뛰는 찾기(`_t2358Bare`) = 안 건너뛰는 찾기: 마을 여덟 × 물 · 갈대(155 · 650걸음)의 걸음 · 길 · 도는 칸 수가 다 같음 · 농촌10 먼 갈대 찾기 조각의 절반 넘게 들판
//   ⑥ 광맥 물음: 금이 나는 광맥 위 칸으로 답 · 품목 되돌림 · 그 칸에 서면 `here` · 거기서 곡괭이 E(`mineOreCell`)가 캠 | 닿는 광맥 없음 → ok false | 모르는 품목 · 마을 사람 → 물음 안 듦
//   ③′ [T2390] 삯 곡식으로 무거운 가방 → 곡식과 둘 곳(제 집터)을 말함 · 집터 없음 → 버려도 되는 것 → 없으면 다음 할 일
// 미끼: ㉨ 앞 답의 광맥을 안 붙듦 → ③′ · ㉧ 먹을 것을 안 셈 → ③′ · ㉠ 창 비킴을 뺌 → ① · ㉡ 도구 잔가지 길을 뺌 → ② · ㉢ 광맥 걸음을 뺌 → ③ · ㉣ 낮 사다리를 뺌 → ④ · ㉤ 벽 있는 조각도 들판이라 함 → ⑤ 같음 · ㉥ 늘 벽을 물음 → ⑤ 들판 몫 · ㉦ 광물 가름을 뺌 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ZB = {
  e: ["if (t === 'wall' || t === 'door' || t === 'fence' || t === 'stair') return false;", ''],
  f: ['v = !S.stay.has(k) && _t2358Empty(bx, by);', 'v = false;'],
  g: ['return n ? D[m] > 0 : (o.mineral || \'iron\') === m; };', 'return true; };'],
};

// ── 존 아이 ─────────────────────────────────────────────────────────────────
async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2358'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39958)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T2261_BERRY_SEASON: '1' });
  if (arm !== 'on') {   // 'eg' = 서로 안 겹치는 두 미끼를 한 아이에(존 띄우기 한 번 아낌)
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) for (const [a, b] of arm.split('').map((k) => ZB[k])) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: 'bait ' + a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE); console.log = _l;
  const H = Zone.__testBind(), SV = H.SimVillages, T = require(path.join(ROOT, 'server/terrain.js')), C = (t) => t * 32 + 16;
  const out = {};
  const got = [], g = { playerId: 't2358', id: 't2358', name: 't2358', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  H.players.set('sess-t2358', g);
  const ask = (item, x, y) => { g.x = x; g.y = y; H._t2262Last.delete('t2358|vein'); const n0 = got.length; H._t2262Ask(g, { kind: 'vein', item }); const inQ = H._t2262Q.length; for (let t = 0; t < 400000 && H._t2262Q.length; t++) H._t2262Tick(50); return { inQ, a: got.slice(n0).filter((m) => m.type === 'reach_hint').pop() || null }; };
  try {
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await new Promise((q) => setTimeout(q, 600)); }
    const V = SV.clientVillages() || [], far = V.find((v) => v.name === '농촌10');
    const pick = [far].concat(V.filter((v) => v !== far && SV.shelterOf(v.id)).slice(0, 7)).slice(0, arm !== 'f' ? 8 : 1);   // 미끼 아이는 제 판정에 드는 것만 잰다
    // ⑤ 같은 답 — 같은 자리 · 같은 목표를 건너뛰기 켬 / 안 켬(S.bare 가 늘 "아님")으로
    const one = (x, y, cap, goal, skip) => { const S = H._t2262Open(x, y, true, cap, goal); if (!skip) { S.bare = { get: () => false }; } H._t2262Run(S, Infinity); return S; };
    const sig = (S) => JSON.stringify([S.pops, S.res && S.res.d, S.res && S.res.w, S.res && S.res.path]);
    let n = 0, diff = 0, walls = 0, bare = 0; const share = {};
    for (const v of pick) {
      const sh = SV.shelterOf(v.id) || { x: C(v.cx), y: C(v.cy) }; H._t2182Wake(sh.x, sh.y); g.x = sh.x; g.y = sh.y;
      for (const [kind, cap] of [['none', 60], ['water', 155], ['reed', 155]].concat(v === far ? [['reed', 650]] : [])) {
        const goal = () => (kind === 'water' ? null : kind === 'reed' ? H._t2304ReedGoal(g) : () => null);
        const A = one(sh.x, sh.y, cap, goal(), true), B = one(sh.x, sh.y, cap, goal(), false);
        n++; if (sig(A) !== sig(B)) diff++;
        let b = 0; for (const q of A.bare.values()) if (q) b++; bare += b; walls += A.bare.size - b;
        if (cap === 650) share.far = { bare: b, all: A.bare.size, steps: B.res && Math.round(B.res.d) };
      }
    }
    out.same = { n, diff, bare, walls, far: share.far };
    // ⑥ 광맥
    const gv = V.find((v) => v.name === '어촌1'), x = C(gv.cx), y = C(gv.cy); H._t2182Wake(x, y);
    const mix = (a) => (a && a.ok ? T.oreMixAt('hanbando', a.ex, a.ey) : null);
    const r1 = ask('ore_gold', x, y), a1 = r1.a; out.gold = { a: a1, mix: mix(a1) };
    const sv = V.find((v) => v.name === '임업1'); H._t2182Wake(C(sv.cx), C(sv.cy)); const r2 = ask('ore_silver', C(sv.cx), C(sv.cy)); out.silver = { a: r2.a, mix: mix(r2.a) };
    if (arm === 'on') {
    if (a1 && a1.ok) {
      H._t2182Wake(a1.ex, a1.ey); const h = ask('ore_gold', a1.ex, a1.ey).a; out.here = h && { ok: h.ok, here: h.here, pack: h.pack };
      g.toolItems = [{ id: 'pk', type: 'pickaxe', d: 100, max: 100 }]; g.equippedTool = 'pk'; g.equipped = 'pk';
      const n0 = got.length; out.mine = H.mineOreCell(g); out.mineTxt = got.slice(n0).filter((m) => m.type === 'notice').map((m) => m.text).join(' | ');
      //   짐 문턱 — 답의 `pack` 이 말한 kg 에서 돌 하나 안팎으로 서버 E 가 캐고 안 캐는 것이 갈림
      { const P = (out.here || {}).pack || { max: 0, w: {} }, inv0 = g.inventory, tryAt = (st) => { g.inventory = { stone: st }; g._mineT = 0; const n1 = got.length; H.mineOreCell(g); return /캐는 중/.test(got.slice(n1).filter((m) => m.type === 'notice').map((m) => m.text).join(' ')); };
        g.inventory = {}; const w = require(path.join(ROOT, 'server/specialty.js')).itemWeight('stone'), k = Math.floor((P.max - require(path.join(ROOT, 'server/carry.js')).totalKg(g)) / w);   // [T2396] 든 곡괭이도 짐이다(짐 줄과 같은 수)
        out.pack = { max: P.max, k, fit: tryAt(k), over: tryAt(k + 1) }; g.inventory = inv0; }
    }
    out.no = null; for (const v of V) { for (const m of ['ore_gold', 'ore_tin', 'ore_jade_raw', 'ore_silver']) { const q = ask(m, C(v.cx), C(v.cy)); if (q.a && !q.a.ok && !q.a.out) { out.no = { v: v.name, m, a: q.a }; break; } } if (out.no) break; }
    out.bad = ask('berry', x, y).inQ; g.isNpc = true; out.npc = ask('ore_gold', x, y).inQ; g.isNpc = false;
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}
if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js'), CSS = rd('public/style.css');
const DW = require(path.join(ROOT, 'public/dir-word.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
const FG = require(path.join(ROOT, 'server/fish-grill.js')), CR = FG.cookMap(), KOF = FG.labelMap();
const FX = { food: { hunger: 40 }, berry: { hunger: 6 } }; for (const id of Object.keys(CR)) FX[id] = { hunger: 3.2 };

// ── 클라(vm) ────────────────────────────────────────────────────────────────
function rect(l, t, w, h) { return { left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }; }
function fakeDom(rects) {
  const byId = new Map();
  const mk = (tag) => { const cls = new Set(); const el = { tagName: tag, id: '', className: '', style: {}, dataset: {}, children: [], textContent: '', innerHTML: '',
    classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) },
    appendChild(c) { this.children.push(c); if (c.id) byId.set(c.id, c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect() { return rects[this.id] || rect(0, 0, 0, 0); } }; return el; };
  const doc = { getElementById: (id) => { if (!byId.has(id) && rects.__all) { const e = mk('div'); e.id = id; byId.set(id, e); } return byId.get(id) || null; }, createElement: (t) => mk(t), body: null, byId }; doc.body = mk('body'); return doc;
}
function clientRun(src) {
  const CELL = 32, me = { x: 100.5 * CELL, y: 100.5 * CELL }, VW = 1100, VH = 800, sent = [];
  const H0 = 200, rects = { __all: true, minimap: rect(748, 12, 340, 200), boardPane: rect(600, 64, 484, 592), sidePanel: rect(60, 80, 462, 640), onbNext: rect(0, 0, 340, H0), moodles: rect(0, 0, 0, 0) };
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, parseFloat, document: fakeDom(rects), innerWidth: VW, innerHeight: VH, uiCfg: { firstJoin: {} }, window: {}, conns: new Map([['hanbando', { meta: { worldOffsetX: 0, worldOffsetY: 0 }, ws: { readyState: 1 } }]]), primaryZoneId: 'hanbando', myAbsPredicted: { x: me.x, y: me.y },
    getComputedStyle: () => ({ marginTop: '8px' }), sendPrimary: (m) => sent.push(m), uiIcon: () => '' };
  vm.createContext(Cx);
  vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' });
  vm.runInContext(VVJ, Cx); vm.runInContext(rd('public/water-e.js'), Cx);
  Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false; Cx.isWaterAtAbs = () => false;
  const ko = Object.assign({ food: '곡식', berry: '열매', berry_bush: '덤불', twig: '잔가지', fiber: '풀', pebble: '자갈', stone: '돌', wood: '나무', rock: '바위', tree: '나무', ore_gold: '금 광석', ore_silver: '은 광석', pickaxe: '곡괭이', crude_pick: '조잡한 돌괭이', crude_axe: '조잡한 돌도끼', crude_rod: '막대 낚싯대' }, KOF);
  const TC = { bare: { berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } },
    verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
  const RC = { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, pickaxe: { cost: { wood: 3, stone: 5 } }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } };
  const at = (dx, dy) => ({ x: me.x + dx * CELL, y: me.y + dy * CELL }), asked = [];
  const RH = (a) => (k, it) => { asked.push([k, it]); return a[k] === undefined ? (k === 'ores' ? { ok: false, item: it, list: {} } : null) : a[k]; };
  const base = (x) => Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', ''], quest: { item: 'ore_gold', remain: 1 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null, itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10,
    foodFx: FX, toolCfg: TC, recipes: RC, cookRecipes: CR, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, bag: {}, nearRes: () => null, boardFood: () => null, tools: [], held: null, fishWater: () => null, winterOff: false, reach: RH({}), day: false }, x || {});
  const plan = (I) => { Cx.__I = I; const p = vm.runInContext('onbNextPlan(__I)', Cx); if (!p) return { t: '(칸 없음)', p: {} }; return { p, item: p.item, stage: p.stage, tgt: p.target, reach: p.reach || null, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const r = {};
  // ① 자리 — 순수 함수 · 그리기
  const und = (...a) => { Cx.__a = a; try { return vm.runInContext('onbNextUnder(...__a)', Cx); } catch (e) { return 'err'; } };
  r.und = [und(rects.sidePanel, { left: 252, right: 592, top: 212, h: 208 }, VH), und(rect(60, 80, 462, 300), { left: 252, right: 592, top: 212, h: 208 }, VH), und(rects.sidePanel, { left: 560, right: 900, top: 212, h: 208 }, VH), und(null, { left: 252, right: 592, top: 212, h: 208 }, VH)];
  const D = Cx.document; for (const id of ['game', 'minimap', 'boardPane', 'sidePanel']) D.getElementById(id).id = id;
  Cx.__onb = { state: { vid: 1 }, on: true };
  const draw = (side) => { const sp = D.getElementById('sidePanel'); if (side) sp.classList.add('open'); else sp.classList.remove('open');
    vm.runInContext('onbNextOn = () => true; onbNextInputs = () => ({}); onbNextPlan = () => ({ stage: "eat", place: "", item: "먹을 것 먹기", guide: ["x"], btn: "eat", eatLot: { item: "a" }, target: null }); for (const f of ["onbBoardPeek","onbFoodCutNote","onbSelfLadderNote"]) globalThis[f] = () => {}; onbCarryLine = () => "";', Cx);
    const keep = vm.runInContext('onbNextRender()', Cx); const el = D.getElementById('onbNext'), s = el.style, right = VW - parseFloat(s.right), top = parseFloat(s.top) + 8;
    return { ok: !!keep, box: { left: right - 340, right, top, bottom: top + H0 }, over: el.classList.contains('over') }; };
  const hold = { p: vm.runInContext('[onbNextPlan, onbNextInputs, onbNextOn, onbCarryLine]', Cx) };
  try { r.drawOpen = draw(true); r.drawShut = draw(false); } catch (e) { r.drawErr = String(e && e.stack || e).slice(0, 300); }
  Cx.__h = hold.p; vm.runInContext('[onbNextPlan, onbNextInputs, onbNextOn, onbCarryLine] = __h', Cx);
  // ② 도구 재료 잔가지 — 첫 부탁 광석 → 돌도끼 재료(자갈 · 풀은 있음)
  const bush = (x) => (t) => (t.indexOf('berry_bush') >= 0 ? Object.assign({ type: 'berry_bush', d: 160 }, at(5, 0), x) : null);
  const TW = { ok: true, dir: '북쪽', steps: 41, around: true };
  const A = (x) => base(Object.assign({ bag: { pebble: 2, fiber: 2 } }, x));
  r.twCut = plan(A({ nearRes: bush({ cut: true }), reach: RH({ twig: TW }) }));
  r.twNone = plan(A({ reach: RH({ twig: TW }) }));
  r.twHere = plan(A({ nearRes: bush({ cut: true }), reach: RH({ twig: Object.assign({ here: true }, TW) }) }));
  r.twSee = plan(A({ nearRes: bush({}), reach: RH({ twig: TW }) }));
  r.twWait = plan(A({ nearRes: bush({ cut: true }) }));
  r.twNo = plan(A({ nearRes: bush({ cut: true }), reach: RH({ twig: { ok: false } }) }));
  r.twLand = plan(A({ nearRes: bush({ land: at(0, 9) }), reach: RH({ twig: TW }) }));
  // ③ 광맥
  const PK = { tools: [{ id: 'p', type: 'pickaxe', d: 9 }], held: 'p' }, VN = { ok: true, dir: '남쪽', steps: 71, around: false, item: 'ore_gold' };
  const Q = (a, x) => { asked.length = 0; return plan(base(Object.assign({}, PK, { reach: RH(a === undefined ? {} : { vein: a }) }, x))); };
  r.vHold = Q(VN, { held: null }); r.vGo = Q(VN); r.vAsk = JSON.stringify(asked.filter((q) => q[0] === 'vein')[0] || null);
  r.vHere = Q(Object.assign({ here: true }, VN)); r.vNo = Q({ ok: false, item: 'ore_gold' });
  r.vWait = Q(undefined); r.vOut = Q({ ok: false, out: true, item: 'ore_gold' }); r.vOther = Q(Object.assign({}, VN, { item: 'ore_silver' }));
  const PW = { max: 24.5, w: { ore_chunk: 1, stone: 3, wood: 2.5 } }, HV = Object.assign({ here: true, pack: PW }, VN);
  r.pHeavy = Q(HV, { bag: { stone: 10, wood: 2 } }); r.pFar = Q(Object.assign({ pack: PW }, VN), { bag: { stone: 10, wood: 2 } }); r.pFit = Q(HV, { bag: { stone: 6, wood: 2 } }); r.pRock = Q(HV, { bag: { ore_chunk: 26 } });
  r.pTwig = Q(Object.assign({}, HV, { pack: { max: 24.5, w: { ore_chunk: 1, stone: 3, twig: 0.5 } } }), { bag: { twig: 18, stone: 1, ore_chunk: 20 } });
  //   [T2390] 삯 곡식 28개를 진 손님 — 집터가 멀리 · 발밑 · 없음(제품 `onbPackLot` 이 사유지에서 읽음)
  const GW = { max: 24.5, w: { ore_chunk: 1, food: 0.7, stone: 3, twig: 0.5, pebble: 0.9, fiber: 0.3, tool: 4 } }, GV = Object.assign({}, HV, { pack: GW }), BG = { food: 40, twig: 6, pebble: 5 };
  const lotAt = (dx, dy, who) => { const cl = new Map(); for (let i = 0; i < 9; i++) cl.set(i, { ownerPid: who || 'me', kind: 'personal', x: (100 + dx - 1 + i % 3) * CELL, y: (100 + dy - 1 + Math.floor(i / 3)) * CELL, w: CELL, h: CELL }); Cx.__c = { claims: cl }; Cx.__m = me; Cx.myPlayerId = 'me'; const q = vm.runInContext('onbPackLot(__c, { x: 0, y: 0 }, __m)', Cx); delete Cx.myPlayerId; return q; };
  const GQ = (lot, x) => Q(GV, Object.assign({ bag: BG, lotFloor: { half: 2.5 }, packLot: lot, carry: { kg: 34, cap: 25, mv: 0.5 } }, x));
  r.gFar = GQ(lotAt(0, 30)); r.gOn = GQ(lotAt(0, 0)); r.gEdge = lotAt(0, -1); r.gOther = lotAt(0, 0, 'x');
  r.gNo = GQ(null); r.gNo2 = GQ(null, { bag: { food: 40, twig: 3 } }); r.gStone = GQ(lotAt(0, 30), { bag: { food: 10, stone: 12 } });
  r.gNext = Q(GV, { bag: { food: 40 }, packLot: null, lotFloor: { half: 2.5 }, boards: () => ({ rows: [{ item: 'ore_gold', remain: 1, give: ['ore_gold'] }, { item: 'ore_silver', remain: 1, give: ['ore_silver'] }, { item: 'fish', remain: 2, give: ['fish', 'fish_crucian'] }] }), tools: PK.tools.concat({ id: 'r', type: 'crude_rod', d: 9 }), fishWater: () => ({ adj: true }) });
  r.gAsk = JSON.stringify(asked.filter((q) => q[0] === 'vein').map((q) => q[1]));
  //   짐을 두러 가다 찾는 둘레를 벗어나 "없음"이 온 손님 — 제품 답 받기(`onbReachTake`)를 그대로 지나게
  const was = (a, b) => { Cx.__a = Object.assign({ kind: 'vein', x: me.x, y: me.y, ex: me.x + 200 * CELL, ey: me.y }, GV, { here: false }, a); Cx.__b = Object.assign({ kind: 'vein', item: 'ore_gold', ok: false, x: me.x - 30 * CELL, y: me.y }, b); return vm.runInContext("delete onbReach.vein; onbReachTake(__a); onbReachTake(__b); onbReachTake(__b); onbReach.vein", Cx); };
  const WQ = (a, x) => Q(a, Object.assign({ bag: BG, lotFloor: { half: 2.5 }, packLot: lotAt(0, 0) }, x));
  r.wPack = WQ(was()); r.wGo = WQ(was(), { bag: { food: 3 } });
  r.wOff = [was({}, { x: me.x + 190 * CELL }), was({}, { x: me.x - 301 * CELL }), was({ item: 'ore_silver' }), was({ ok: false })].map((q) => !!q.was);
  { Cx.__I = { carry: { kg: 34, cap: 25, mv: 0.5 }, bag: BG, weights: GW.w }; Cx.__p = r.gFar.p; r.gLine = vm.runInContext('onbCarryLine(__I, __p)', Cx); }
  const HA = (x, y, h) => { const I = { me: { x: 100, y: 100 }, held: h === undefined ? 'p' : h, tools: PK.tools, itemKo: (k) => ko[k] || k }; const q = vm.runInContext('onbMineHand', Cx)({ stage: 'eat', item: '잔가지 모으기', target: { x, y }, guide: ['덤불 곁에서 ', { k: 'E' }, ' 키로 잔가지를 얻으십시오.'] }, I); return q.guide.map((g) => (g && g.k != null) ? `[${g.k}]` : g).join(''); };
  vm.runInContext("onbMineAt = null", Cx); r.hNone = HA(100, 100); vm.runInContext("onbMineAt = { x: 3, y: 3 }", Cx); r.hOn = HA(100, 100); r.hFar = HA(400, 100); r.hBare = HA(100, 100, null); vm.runInContext("onbMineAt = { x: 9, y: 3 }", Cx); r.hOff = HA(100, 100); vm.runInContext("onbMineAt = null", Cx);
  sent.length = 0; try { vm.runInContext("onbNextPress('drop', { item: 'stone', n: 4 }); onbNextPress('drop', null)", Cx); } catch (e) { sent.push(String(e)); } r.pSent = JSON.stringify(sent);
  sent.length = 0; try { vm.runInContext("onbReachGet(conns.get('hanbando'), 'vein', 'ore_gold'); onbReachTake({ kind: 'vein', item: 'ore_gold', ok: true, x: 3216, y: 3216, gap: 0 }); onbReachGet(conns.get('hanbando'), 'vein', 'ore_gold'); onbReachGet(conns.get('hanbando'), 'vein', 'ore_silver'); onbReachGet(conns.get('hanbando'), 'rock')", Cx); } catch (e) { sent.push(String(e)); }
  r.sent = JSON.stringify(sent);
  // ④ 낮 불 곁 — 새 세계(부탁 없음) · 내 불이 탐
  const rod = [{ id: 'r', type: 'crude_rod', d: 9 }];
  const N = (x) => plan(base(Object.assign({ greet: { vid: 1, lines: ['', ''], quest: null }, bodyNeed: { thirst: 0, hunger: 1, cold: 0 }, myFire: Object.assign({ lit: true }, at(1, 0)), day: true, tools: rod, held: 'r', fishWater: () => ({ adj: true }), reach: RH({ food: { ok: false } }) }, x)));
  r.dFish = N({}); r.dBush = N({ nearRes: bush({}) }); r.dEat = N({ bag: { berry: 2 } });
  r.dNight = N({ day: false, bodyNeed: { thirst: 0, hunger: 1, cold: 1 } }); r.dCold = N({ bodyNeed: { thirst: 0, hunger: 1, cold: 1 } }); r.dFull = N({ bodyNeed: { thirst: 0, hunger: 0, cold: 1 } });
  r.dNowhere = N({ tools: [], held: null, recipes: {}, bodyNeed: { thirst: 0, hunger: 1, cold: 1 } }); r.dNoFire = N({ myFire: null, bag: { wood: 2 }, bldRecipes: { campfire: { _buildType: 'campfire', label: '모닥불', wood: 2 } } });   // ★[T2399] 불 걸음을 못 대면(표 없음) 집 없는 손님도 먹을 것 칸
  return r;
}
const SP = rect(60, 80, 462, 640), hit = (b) => b.left < SP.right && b.right > SP.left && b.top < SP.bottom && b.bottom > SP.top, STAY = /불 곁에 머무르/;
const T = {
  a: (r) => !!r.drawOpen && r.drawOpen.ok && (r.drawOpen.over || !hit(r.drawOpen.box)) && r.drawOpen.box.bottom <= 800,
  b: (r) => r.twCut.reach === 'twig' && /걸어서 닿는 잔가지 자리는 북쪽으로 돌아 41걸음입니다\. 거기서 \[E\] 키로 잔가지를 주우십시오\.$/.test(r.twCut.t) && !/조금 걸어/.test(r.twCut.t),
  c: (r) => r.vGo.reach === 'vein' && /걸어서 닿는 금 광맥은 남쪽으로 71걸음입니다\. 광맥 위에 서서 \[E\] 키로 캐십시오\.$/.test(r.vGo.t),
  h: (r) => /곡식 37개를 집터에 두고 오십시오\. 집터에 둔 짐은 사라지지 않지만 다른 사람이 주울 수 있습니다\.$/.test(r.gFar.t) && !/돌/.test(r.gFar.t),
  d: (r) => !!r.dFish.p.fishLadder && r.dBush.p.foodAt != null && r.dEat.p.food === 'berry',
};
T.i = (r) => JSON.stringify(r.wPack.p.dropLot) === '{"item":"food","n":37}' && /둘러본 곳 가운데 걸어서 닿는 금 광맥은 .+?으로 230걸음입니다\. 광맥 위에 서서 \[E\] 키로 캐십시오\.$/.test(r.wGo.t);
const asked2 = (r) => /silver/.test(r.gAsk);   // [T2390] 무거우면 다른 광석의 광맥을 묻지 않는다
console.log('\n=== 새 손님 남은 멈춤 다섯 (T2358) ===');
const R = clientRun(LSRC);
ok(R.und[0] === 592 && R.und[1] === 380 && R.und[2] === null && R.und[3] === null, '① 창과 겹치면 창 밑 · 자리가 없으면 화면 아래 끝 · 안 겹치면 그대로', JSON.stringify(R.und));
ok(T.a(R) && R.drawShut.ok && !R.drawShut.over && R.drawShut.box.top === 220, '① 게시판 + 모닥불 창 1100 × 800 → 칸이 창에 안 덮임 · 창이 없으면 종전 자리', R.drawErr || JSON.stringify([R.drawOpen, R.drawShut]));
{ const z = (re) => +((CSS.match(re) || [])[1] || 0); ok(z(/#onbNext\.over \{ z-index: (\d+)/) > z(/#sidePanel \{[^}]*?z-index: (\d+)/), '① `.over` 가 왼쪽 창보다 위'); }
ok(T.b(R) && /잔가지 자리는 북쪽으로/.test(R.twNone.t), '② 도구 재료 잔가지가 물 건너 · 안 보임 → 서버가 답한 걸어서 닿는 자리', R.twCut.t);
ok(/여기서 \[E\] 키로 잔가지를 주우십시오\.$/.test(R.twHere.t), '② 답의 칸에 서면 "여기서"', R.twHere.t);
ok(!!R.twSee.tgt && /곧게 걸어 닿지 않습니다/.test(R.twWait.t) && /곧게 걸어 닿지 않습니다/.test(R.twNo.t) && /마을 땅 밖으로/.test(R.twLand.t), '② 곧게 닿으면 그 덤불 · 답 앞 · "없음" · 마을 땅 안 → 종전 글', `${R.twWait.t.slice(-60)} | ${R.twLand.t.slice(-50)}`);
ok(R.vHold.item === '곡괭이 손에 들기' && /곡괭이를 손에 들어야 캘 수 있습니다/.test(R.vHold.t), '③ 가졌지만 안 들었으면 손에 들기', R.vHold.t);
ok(T.c(R) && R.vAsk === '["vein","ore_gold"]', '③ 광맥 쪽 · 걸음 · 물음에 품목', `${R.vGo.t} ${R.vAsk}`);
ok(/여기가 금 광맥입니다\. \[E\] 키로 캐십시오/.test(R.vHere.t) && /이 둘레에는 금 광맥이 없습니다\. 다른 부탁을 보십시오\.$/.test(R.vNo.t), '③ 광맥 위 → 여기서 · 닿는 광맥 없음 → 다른 부탁', `${R.vHere.t} | ${R.vNo.t}`);
ok(R.pHeavy.p.btn === 'drop' && JSON.stringify(R.pHeavy.p.dropLot) === '{"item":"stone","n":4}' && /돌 4개를 내려놓으십시오\.$/.test(R.pHeavy.t) && R.pFar.t === R.pHeavy.t && /여기가 금 광맥입니다/.test(R.pFit.t) && /가려내고 돌은 내려놓으십시오\.$/.test(R.pRock.t), '③ 짐이 채굴 문턱을 넘으면 광맥 말 앞에 내려놓을 것 · 들면 종전', `${R.pHeavy.t} | ${R.pRock.t}`);
ok(JSON.stringify(R.pTwig.p.dropLot) === '{"item":"twig","n":15}', '③ 연장 재료 잔가지는 셋을 남김', JSON.stringify(R.pTwig.p.dropLot));
ok(T.h(R) && /내 집터는 .+?으로 30걸음입니다/.test(R.gFar.t) && !R.gFar.p.btn && !!R.gFar.tgt && R.gLine === '', '③ [T2390] 삯 곡식으로 무거움 → 가장 무거운 곡식을 셋 남기고 집터에 · 집터 쪽 · 걸음 · 단추 없음', R.gFar.t);
ok(/여기가 내 집터입니다\. 곡식 37개를 내려놓으십시오\./.test(R.gOn.t) && JSON.stringify(R.gOn.p.dropLot) === '{"item":"food","n":37}' && R.gEdge && R.gEdge.on === false && R.gOther === null, '③ [T2390] 집터 안 → 내려놓기 단추 · 발밑이 집터 밖으로 떨어질 자리 · 남의 땅이면 아님', R.gOn.t);
ok(R.gNo.p.dropLot && R.gNo.p.dropLot.item === 'pebble' && R.gStone.p.dropLot.item === 'stone' && !/집터/.test(R.gStone.t), '③ [T2390] 집터 없음 → 버려도 되는 것부터 · 더 무거운 것이 돌이면 그 자리에 돌', `${R.gNo.t} | ${R.gStone.t}`);
ok(R.gNo2.p.stage !== 'quest' && /가장 무거운 것은 곡식 40개\(28 kg\)입니다\. 먹으면 줄어들고, 집터를 잡으면 거기 둘 수 있습니다\. /.test(R.gNo2.t) && !/기부|버리|곳간/.test(R.gNo2.t) && !R.gNo2.p.dropLot, '③ [T2390] 집터 없고 먹을 것뿐 → 사실 한 줄 + 다음 할 일(기부 · 버리기 말 없음)', `${R.gNo2.item} | ${R.gNo2.t}`);
ok(R.gNext.p.qItem === 'fish' && /^짐이 무거워 /.test(R.gNext.t) && !asked2(R), '③ [T2390] 다른 부탁이 있으면 그 부탁으로', R.gNext.t);
ok(T.i(R) && R.wOff.every((q) => !q), '③ [T2390] 집터로 오다 광맥 답이 "없음"이 되어도 짐부터 덜고 그 광맥 쪽으로 · 광맥 가까이 · 멀리 떠남 · 다른 광석 · 본 적 없음 → 종전 "없습니다"', `${R.wPack.t} | ${R.wGo.t} | ${R.wOff}`);
ok(/packLot: onbPackLot\(c, /.test(LSRC), '③ [이음] 칸 입력에 집터');
ok(/여기는 광맥 위라 곡괭이를 든 채 \[E\]를 누르면 광맥을 캡니다\. 먼저 \[0\] 키로 손을 비우고 누르십시오\.$/.test(R.hOn) && [R.hNone, R.hFar, R.hBare, R.hOff].every((q) => /^덤불 곁에서/.test(q)), '③ 캐던 칸의 덤불 · 곡괭이 → 손 비우기 · 알림 없음 · 덤불이 멂 · 빈손 · 다른 칸 → 종전', R.hOn);
ok(/onbMineHand\(onbNextPlan\(I\), I\)/.test(LSRC) && /onbMineNote\(msg\.text\)/.test(fs.readFileSync(path.join(ROOT, 'public/client/30-n-net.js'), 'utf8')), '③ [이음] 채굴 알림 → 칸');
ok(R.pSent === '[{"type":"drop_item","item":"stone","amount":4}]', '③ 내려놓기 단추 = 가방 창과 같은 쪽지', R.pSent);
ok([R.vWait, R.vOut, R.vOther].every((q) => /금 광석은 광맥에서 곡괭이로 캡니다\.$/.test(q.t)), '③ 답 앞 · 둘레 밖 · 다른 품목의 답 → 종전 한 줄', R.vWait.t);
ok(R.sent === '[{"type":"reach_ask","kind":"vein","item":"ore_gold"},{"type":"reach_ask","kind":"vein","item":"ore_silver"},{"type":"reach_ask","kind":"rock"}]', '③ 같은 칸 같은 품목은 한 번 · 품목이 바뀌면 다시 · 다른 물음의 쪽지는 종전 꼴', R.sent);
ok(T.d(R), '④ 낮 · 배고픔 1단계 → 낚시 · 보이는 덤불 · 가방 먹기가 불 곁보다 먼저', `${R.dFish.item} | ${R.dBush.item} | ${R.dEat.item}`);
ok([R.dNight, R.dCold, R.dFull, R.dNowhere].every((q) => STAY.test(q.t)) && !R.dNoFire.p.fishLadder, '④ 추위 무들이 있으면(밤 · 낮 · 안 고픔 · 갈 데 없음) 불 곁 그대로 · 불이 없으면 불부터', `${R.dNight.t} | ${R.dNoFire.item}`);
ok(/day: \(typeof worldClock [^\n]*!\(darknessLevel\(\) > 0\)/.test(LSRC) && /reach: \(kind, item, vid, n(?:, held)?\) => [^\n]*onbReachGet\(c, kind, item, vid, n\)/.test(LSRC), '④ [이음] 칸 입력에 낮 · 품목이 실림');

function run(arm) {   // 아이 셋을 나란히(저마다 제 DB · 제 포트)
  return new Promise((res) => {
    const c = spawn(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT }); let o = '', e = '';
    c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { e += d; });
    const kill = setTimeout(() => c.kill('SIGKILL'), 900000);
    c.on('close', (rc) => { clearTimeout(kill); try { res(JSON.parse(o.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2))); } catch (x) { res({ err: `rc=${rc} ${e.slice(-300)}` }); } });
  });
}
(async () => {
const O = {}; await Promise.all(['on', 'eg', 'f'].map(async (a) => { O[a] = await run(a); }));
const S = O.on, sm = S.same || {}, fr = sm.far || {}, g0 = (S.gold || {}).a || {}, gm = (S.gold || {}).mix || {}, s0 = (S.silver || {}).a || {}, smx = (S.silver || {}).mix || {};
const TS = { e: (o) => { const q = o.same || {}; return q.n >= 20 && q.diff === 0; }, f: (o) => { const q = (o.same || {}).far || {}; return q.bare > q.all / 2; }, g: (o) => ((o.gold || {}).mix || {}).gold > 0 && ((o.silver || {}).mix || {}).silver > 0 };
ok(!S.err, '[전제] 존 아이가 다 돌았다', S.err);
ok(TS.e(S) && sm.walls > 0 && sm.bare > 0, '⑤ 벽 질의를 건너뛰어도 걸음 · 길 · 도는 칸이 다 같음(벽 있는 조각 · 들판 둘 다 지남)', JSON.stringify(sm));
ok(TS.f(S) && fr.steps > 155, '⑤ 농촌10 먼 갈대 찾기 — 조각의 절반 넘게 들판(벽 질의 0)', JSON.stringify(fr));
ok(TS.g(S) && g0.item === 'ore_gold' && s0.item === 'ore_silver' && (g0.dir || g0.here) && g0.steps >= 1 && s0.dir, '⑥ 부탁받은 광물이 나는 광맥 위 칸으로 답 · 품목 되돌림', `금 ${g0.steps}걸음 ${JSON.stringify(gm)} · 은 ${s0.steps}걸음 ${JSON.stringify(smx)}`);
ok(S.here && S.here.ok && S.here.here === true && S.mine === true && /캐는 중/.test(S.mineTxt || ''), '⑥ 그 칸에 서면 "여기" · 곡괭이 E 가 캠', S.mineTxt);
ok(!!S.pack && S.pack.k > 0 && S.pack.fit === true && S.pack.over === false, '⑥ 답이 준 짐 문턱 안이면 E 가 캐고 돌 하나 더면 안 캠', JSON.stringify(S.pack));
ok(!!S.no && S.no.a.item === S.no.m && S.bad === 0 && S.npc === 0, '⑥ 닿는 광맥 없음 → ok false · 모르는 품목 · 마을 사람은 물음 안 듦', JSON.stringify(S.no));

console.log('\n미끼');
const CB = {
  a: ['          if (y != null) { el.style.top', '          if (false) { el.style.top'],
  b: ['    else if (onbTwigFar(I, K, s)) {', '    else if (false) {'],
  c: ['  return onbVeinStep(I, K, k, head, Object.assign({ target: null }, base), also);', '  return null;'],
  i: ['onbTreeWas(P, msg) || onbVeinWas(P, msg)', 'onbTreeWas(P, msg)'],
  h: ['&& (home || !food) && (', '&& !food && ('],
  d: ['return onbFireFood(I, K) || onbDayFood(Object.assign({}, I, { day: true }), K) ||', 'return onbFireFood(I, K) ||'],   // [T2400] 안 추운 불 곁은 `onbWarmNext` 가 맡는다
};
const bait = (k) => { const n = LB.count(LSRC, CB[k][0]); let red = false; if (n === 1) { try { red = !T[k](clientRun(LSRC.split(CB[k][0]).join(CB[k][1]))); } catch (e) { red = false; } } return { n, red }; };   // 사본이 죽은 빨강은 안 셈
const ZSRC = rd('server/zone.js'), zb = (k) => { const n = LB.count(ZSRC, ZB[k][0]), o = n === 1 ? (O[k] || O.eg) : { err: 'n' }; return { n, red: !o.err && !TS[k](o), e: o.err || '' }; };
const ba = bait('a'), bb = bait('b'), bc = bait('c'), bd = bait('d'), bh = bait('h'), bi = bait('i'), be = zb('e'), bf = zb('f'), bg = zb('g');
ok(ba.n === 1 && ba.red, '미끼 ㉠ 창 비킴을 뺌 → ① 빨강 — 바꾼 자리 1곳', `${ba.n}`);
ok(bb.n === 1 && bb.red, '미끼 ㉡ 도구 잔가지 길을 뺌 → ② 빨강 — 바꾼 자리 1곳', `${bb.n}`);
ok(bc.n === 1 && bc.red, '미끼 ㉢ 광맥 걸음을 뺌 → ③ 빨강 — 바꾼 자리 1곳', `${bc.n}`);
ok(bd.n === 1 && bd.red, '미끼 ㉣ 낮 사다리를 뺌 → ④ 빨강 — 바꾼 자리 1곳', `${bd.n}`);
ok(bh.n === 1 && bh.red, '미끼 ㉧ 먹을 것을 다시 안 셈(종전) → ③ 곡식 빨강 — 바꾼 자리 1곳', `${bh.n}`);
ok(bi.n === 1 && bi.red, '미끼 ㉨ 앞 답의 광맥을 안 붙듦 → ③ 오감 빨강 — 바꾼 자리 1곳', `${bi.n}`);
ok(be.n === 1 && be.red, '미끼 ㉤ 벽 있는 조각도 들판이라 함 → ⑤ 빨강 — 바꾼 자리 1곳', `${be.n} ${be.e}`);
ok(bf.n === 1 && bf.red, '미끼 ㉥ 늘 벽을 물음 → ⑤ 들판 몫 빨강 — 바꾼 자리 1곳', `${bf.n} ${bf.e}`);
ok(bg.n === 1 && bg.red, '미끼 ㉦ 광물 가름을 뺌 → ⑥ 빨강 — 바꾼 자리 1곳', `${bg.n} ${bg.e}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
})();
