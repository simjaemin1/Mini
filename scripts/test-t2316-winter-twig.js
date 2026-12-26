#!/usr/bin/env node
// @regress
// @bait 4
// (CI 자리 · T2326: 분류표 `ci-class.json` 긴 판(다 · 60초 넘음) — CI 잡 `long` 이 제품을 만진 가지에서만 돈다)
// === scripts/test-t2316-winter-twig.js — 켠 겨울: 철 밖 덤불이 잔가지만 줌(`T2316_WINTER_TWIG` · 켬 기본 T2333) · 먹을 것이 없으면 부탁 말보다 낚시 사다리 (T2316) ====
// ★왜 [지시 T2316] T2315 판3(켠 겨울 `T2261_BERRY_SEASON=1` · 날 319) 첫 먹기 30 ~ 34분 — 남은 큰 조각 둘:
//   ㉮ 0 ~ 11.6분 마을 부탁 말 — 「지금 할 일」의 몸 걸음은 배고픔 무들 2단계(허기 약 27)에서야 서고, 그 전까지는 촌장 첫 부탁(광석 · 곡괭이 걸음) 칸이 섰다(가방 · 둘레에 먹을 것 0).
//   ㉯ 잔가지까지 500 ~ 650걸음 — 철 밖 덤불은 E 를 거절해 숲 바닥에서만 주움(155걸음 안에 잔가지가 없는 마을 18 ~ 19/51).
// 가. 서버(존 아이 · 새 세계 = 철 밖 달 · 쉼터 둘레 덤불 · 쉼터 문 앞 손님):
//   ① 손잡이 켬: 철 밖 덤불(남은 몫에 잔가지)에 E → 열매 · 풀 · 씨 없이 잔가지만 · 양 = 철 안 줄 그대로(1) · 덤불은 다 거두면 빠짐(종전 길) · `bsTwig` 칸
//   ② 손잡이 끔(`T2261` 만 켬): 같은 덤불 E → 종전 한 줄 거절(산딸기는 아직 …) · 가방 무변 · `bsTwig` 칸 없음
//   ③ 칸 물음 twig: 켬이 155걸음 안 답이 끔보다 많고(덤불이 자리) · 그 답의 걸음 끝 칸 귀퉁이(±14 px)에서 E 를 이어 잔가지(전부 · 덤불 타 수 = 철 안 그대로)
//   ④ 남은 몫에 잔가지가 없는 덤불(T495 장부 — 여름에 마을 사람이 먼저 거둠): 켬이어도 `bsTwig` 없음 · E 거절 · 칸 물음 자리 아님(지어내지 않음)
// 나. 클라 칸(vm · `onbNextPlan` 제품 글자 그대로):
//   ⑤ 켬 · 철 밖(welcome `uiCfg.berryMo` · 서버 달력 달) · 배고픔 무들 1 · 가방 · 둘레 · 걸어서 닿는 먹을 것 없음 → 부탁 칸 대신 낚시 사다리
//   ⑥ 끔(berryMo 없음) · 철 안 달 · 배고픔 0 · 가방에 먹을 것 · 걸어서 닿는 먹을 것 → 부탁 칸 그대로(종전 글 · 끔 세계 무변) · 끔이면 먹을 것 칸 물음도 안 묻는다
//   ⑦ 보이는 덤불: 잔가지를 찾을 때만 `bsTwig` 덤불(서버 손잡이 켬만 실림)이 출처 — 사다리가 그 덤불을 목표로 걸음(서버 칸 답은 덤불 곁 한 칸이라 걸음이 조금만 비껴도 헛손)
// 미끼: ㉠ E 의 잔가지 갈래를 뺌 → ① 빨강 · ㉡ 칸 물음의 철 밖 덤불 줄을 뺌 → ③ 빨강 · ㉢ 클라 부탁 칸 앞 사다리 부름을 뺌 → ⑤ 빨강 ·
//   ㉣ 덤불 칸을 "칸 어디서나 줍기 거리 안"으로 좁히는 줄을 뺌 → ③ 귀퉁이 E 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const LFILE = path.join(ROOT, 'public', 'client', '70-lobby.js');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const BAITS = {
  b1: [['  const _t2316W = !!(best && best.bsOff && _t2261Off(best) && _t2316Twig(best));', '  const _t2316W = false;']],
  b2: [['    if (_t2316On()) { const q = _t2208Pick(p, x, y); if (q.best && T.has(q.best.type)', '    if (false) { const q = _t2208Pick(p, x, y); if (q.best && T.has(q.best.type)']],
  b3: [[' && _t2316Twig(q.best) && q.bestDist <= _t2316ReachIn()) return', ' && _t2316Twig(q.best)) return']],
};
const CBAIT = ["  if ((p.stage === 'quest' || p.questStep || p.claimStep || p.stage === 'lot') && !((I.fed || onbDoorAsk(I, s, p)) && onbDeliverNear(I, p))) { const wf = onbWinterFish(I, K); if (wf) { wf.place = place; return onbSickNote(I, wf); } }", ''];

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2316'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39994)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T2261_BERRY_SEASON: '1' });
  if (arm === 'knob') process.env.T2316_WINTER_TWIG = '0'; else process.env.T2316_WINTER_TWIG = '1';
  const pairs = BAITS[arm];
  if (pairs) {
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) for (const [a, b] of pairs) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: 'bait ' + a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE); console.log = _l;
  const H = Zone.__testBind(), SV = H.SimVillages;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = { bush: [], twig: [], taken: [] };
  const got = [];
  const g = { playerId: 't2316-g', id: 't2316-g', name: 't2316-g', x: 0, y: 0, isNpc: false, hunger: 100, thirst: 100, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  const cell = (v) => Math.floor(v / 32);
  const at = (x, y) => { g.x = x; g.y = y; H._t2182Wake(x, y); };
  try {
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
    const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
    for (const v of all) { const sh = SV.shelterOf(v.id); H._t2182Wake(sh.x, sh.y); }
    H.players.set('sess-' + g.playerId, g);
    out.farMonth = !!H._t2261Off({ type: 'berry_bush' });
    // ①② 철 밖 덤불 E — 마을마다 쉼터에서 가장 가까운 철 밖 덤불 하나(남은 몫에 잔가지 · 남의 땅 아님 = 땅 문을 안 탐) · 스물까지
    for (const v of all) {
      if (out.bush.length >= 20) break;
      const sh = SV.shelterOf(v.id); let best = null, bd = 700;
      for (const r of H.resources.values()) {
        if (!r || r.type !== 'berry_bush' || !r.bsOff || !(r.hp > 0)) continue;
        if (r.seedKey && H.pickedSeeds.get(r.seedKey)) continue;
        const d = Math.hypot(r.x - sh.x, r.y - sh.y); if (d < bd) { bd = d; best = r; }
      }
      if (!best) continue;
      at(best.x, best.y + 8); g.inventory = {}; g.thirst = 100; g._forageAt = 0;
      const row = { name: v.name, bsTwig: !!best.bsTwig, hits: 0 }, m0 = got.length;
      for (let k = 0; k < 12 && H.resources.get(best.id); k++) { H.tryGather(g, best.id); row.hits++; if (got.slice(m0).some((m) => m.type === 'notice' && /산딸기는 아직/.test(m.text))) break; }
      row.inv = Object.assign({}, g.inventory); row.gone = !H.resources.get(best.id);
      row.refused = got.slice(m0).some((m) => m.type === 'notice' && /산딸기는 아직 열리지 않았습니다/.test(m.text));
      out.bush.push(row);
    }
    // ③ 칸 물음 twig — 쉼터 문 앞(앞 ①② 가 덤불을 거둔 자리는 다른 덤불이 답)
    async function ask(kind) {
      H._t2262Last.delete(g.playerId + '|' + kind);
      const n0 = got.length; H._t2262Ask(g, { kind });
      for (let i = 0; i < 400000 && H._t2262Q.length; i++) H._t2262Tick(5);
      const a = got.slice(n0).filter((m) => m.type === 'reach_hint'); return a.length ? a[a.length - 1] : null;
    }
    for (const v of all) {
      const sh = SV.shelterOf(v.id); at(sh.x, sh.y); g.inventory = {}; H._t2315Hold.delete(g.playerId + '|twig');
      let A = await ask('twig');
      const row = { name: v.name, ok: !!(A && A.ok), far: !!(A && A.far), steps: A && A.steps };
      if (A && A.ok && !A.far && A.ex != null) {
        //   손님은 걷는 동안 선 칸마다 다시 묻는다 — 끝 칸에 서서 다시 물어 같은 칸이 나올 때까지(다섯 번까지) 따른다(T2304 하네스와 같은 걸음)
        for (let k = 0; k < 5; k++) { at(A.ex, A.ey); const N = await ask('twig'); if (!(N && N.ok) || N.far) break; const same = cell(N.ex) === cell(g.x) && cell(N.ey) === cell(g.y); A = N; if (same) break; }
        //   손님은 칸 가운데가 아니라 칸 안 아무 데나 선다(판 ⓑ 첫 판 — 칸 가운데 46 px 덤불을 귀퉁이에서 헛손) → 칸 귀퉁이(±14 px)에 세워 E
        const cn = [[14, 14], [-14, 14], [14, -14], [-14, -14]][out.twig.length % 4];
        at(A.ex + cn[0], A.ey + cn[1]); g._forageAt = 0; g.thirst = 100;
        const pk = H._t2208Pick(g); row.res = pk.best ? pk.best.type + (pk.best.bsOff ? '/off' : '') : 'floor';
        //   덤불은 hp 만큼 치면 거둔다(철 안 덤불과 같은 타 수) — 잔가지가 들 때까지 E 를 이어(다섯 번까지 · 숲 바닥은 한 번)
        const n0 = +(g.inventory.twig || 0), m0 = got.length; row.hits = 0;
        for (let k = 0; k < 5 && !(+(g.inventory.twig || 0) > n0); k++) { g._forageAt = 0; H.tryGather(g); row.hits++; }
        row.got = +(g.inventory.twig || 0) - n0;
        if (!(row.got >= 1)) row.why = got.slice(m0).filter((m) => m.type === 'notice').map((m) => m.text).slice(-1)[0] || Object.keys(g.inventory).join(',') || '빈손';
      }
      out.twig.push(row);
    }
    // ④ 남은 몫에 잔가지가 없는 덤불(T495 장부에 잔가지를 다 거둔 것으로 적음) — 켬이어도 자리 아님 · E 거절
    { const G = H._t2304TwigGoal(g);
      for (const r of H.resources.values()) {
        if (out.taken.length >= 10) break;
        if (!r || r.type !== 'berry_bush' || !r.bsOff || !r.seedKey || H.pickedSeeds.get(r.seedKey) || !(r.hp > 0)) continue;
        const tx = cell(r.x), ty = cell(r.y); let c = null;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (G(tx + dx, ty + dy) && H._t2208Pick(g, (tx + dx) * 32 + 16, (ty + dy) * 32 + 16).best === r) { c = [tx + dx, ty + dy]; break; } }
        if (!c) continue;
        H.pickedSeeds.set(r.seedKey, { twig: 99 }); H._t2261Stamp(r);
        at(c[0] * 32 + 16, c[1] * 32 + 16); g.inventory = {}; const m0 = got.length; H.tryGather(g, r.id);
        out.taken.push({ goal: !!G(c[0], c[1]), bsTwig: !!r.bsTwig, inv: Object.keys(g.inventory).length, refused: got.slice(m0).some((m) => m.type === 'notice' && /산딸기는 아직/.test(m.text)) });
        H.pickedSeeds.delete(r.seedKey); H._t2261Stamp(r);
      } }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// ── 나. 클라 칸(vm) ──
const DW = require(path.join(ROOT, 'public/dir-word.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
function fakeDom() {
  const byId = new Map();
  const mk = (tag) => ({ tagName: tag, id: '', className: '', style: {}, dataset: {}, children: [], textContent: '', classList: { add() {}, remove() {}, contains: () => false },
    appendChild(c) { this.children.push(c); if (c.id) byId.set(c.id, c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const doc = { getElementById: (id) => byId.get(id) || null, createElement: (t) => mk(t), body: null }; doc.body = mk('body'); return doc;
}
function clientRun(src) {
  const CELL = 32, me = { x: 100.5 * CELL, y: 100.5 * CELL };
  const FX = { berry: { hunger: 6, thirst: 4 }, grilled_fish_crucian: { hunger: 9, thirst: 0 }, food: { hunger: 40 } };
  const BARE = { berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'] };
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 } };
  vm.createContext(Cx);
  vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' });
  vm.runInContext(VVJ, Cx);
  vm.runInContext(rd('public/water-e.js'), Cx, { filename: 'public/water-e.js' });
  Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false;
  const ko = { berry: '열매', berry_bush: '덤불', twig: '잔가지', fiber: '풀', crude_rod: '막대 낚싯대', ore_gold: '금 광석' };
  const asked = [];
  const RH = (ans) => (k, it) => { asked.push(k); return ans[k] === undefined ? (k === 'ores' ? { ok: false, item: it, list: {} } : null) : ans[k]; };
  const ROD = { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } };
  const tw = { ok: true, dir: '해 지는 쪽', steps: 12, around: false, x: me.x, y: me.y, ex: me.x - 12 * CELL, ey: me.y };
  const NO = { food: { ok: false }, twig: tw };
  //   새 손님 — 촌장 첫 부탁(금 광석 1 · 곡괭이 걸음)을 받은 뒤(인사 · 상태 = T2315 판3 의 0.3 ~ 11.6분 자리)
  const base = (extra) => Object.assign({ state: { vid: 1, own: { need: 5 } } /* [T2414] 빈터 없는 손님이면 광석 앞에 문 여는 길이 서서 부탁 칸 글을 못 잰다 */, greet: { vid: 1, lines: ['', '', '금 광석 하나만 구해 오게'], quest: { item: 'ore_gold', remain: 1 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null,
    itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, toolCfg: { bare: BARE }, bodyNeed: { thirst: 0, hunger: 1, cold: 0 }, bag: {},
    nearRes: () => null, boardFood: () => null, recipes: ROD, cookRecipes: {}, tools: [], held: null, fishWater: () => null, winterOff: true, reach: RH(NO) }, extra || {});
  const plan = (I) => { Cx.__I = I; return JSON.parse(JSON.stringify(vm.runInContext('onbNextPlan(__I)', Cx))); };
  const txt = (p) => (p ? (p.guide || []).map((x) => (x && x.k ? `[${x.k}]` : x)).join('') : '(칸 없음)');
  const r = {};
  const P = (name, I) => { const p = plan(I); r[name] = { t: txt(p), stage: p && p.stage, fish: !!(p && p.fishLadder), item: p && p.item }; return r[name]; };
  P('win', base());
  P('offKnob', base({ winterOff: false }));
  P('hunger0', base({ bodyNeed: { thirst: 0, hunger: 0, cold: 0 } }));
  P('bag', base({ bag: { berry: 2 } }));
  P('reachFood', base({ reach: RH({ food: { ok: true, res: 'berry_bush', dir: '북쪽', steps: 20, x: me.x, y: me.y }, twig: tw }) }));
  P('seen', base({ nearRes: () => ({ type: 'berry_bush', x: me.x + 6 * CELL, y: me.y, d: 6 * CELL }) }));
  P('seenCut', base({ nearRes: () => ({ type: 'berry_bush', x: me.x + 6 * CELL, y: me.y, d: 6 * CELL, cut: true }) }));
  asked.length = 0; P('offAsk', base({ winterOff: false })); r.offAsked = asked.slice();
  //   ⑦ 보이는 덤불 — 잔가지를 찾을 때만 `bsTwig` 덤불이 출처(먹을 것 · 풀 찾기는 철 밖 덤불을 그대로 뺌)
  { const res = new Map([[1, { id: 1, type: 'berry_bush', hp: 2, x: 40, y: 0, r: 8, bsOff: 1 }], [2, { id: 2, type: 'berry_bush', hp: 2, x: 120, y: 0, r: 8, bsOff: 1, bsTwig: 1 }]]);
    Cx.__c = { resources: res, meta: { worldOffsetX: 0, worldOffsetY: 0 } }; Cx.myAbsPredicted = { x: 0, y: 0 }; Cx.CL_BUILDING_SIZE = 0;
    const q = (src) => { try { return JSON.parse(JSON.stringify(vm.runInContext(src, Cx))); } catch (e) { return 'err'; } };
    r.nrTwig = q("onbNearRes(__c, ['berry_bush'], ONB_TWIG_RES)"); r.nrFood = q("onbNearRes(__c, ['berry_bush'])");
    res.delete(2); r.nrNone = q("onbNearRes(__c, ['berry_bush'], ONB_TWIG_RES)"); }
  //   welcome `uiCfg.berryMo` + 서버 달력 달 → winterOff
  const wo = (cfg, cal) => { Cx.uiCfg = cfg; Cx.myCalendar = cal; try { return vm.runInContext('onbWinterOff()', Cx); } catch (e) { return 'err'; } };   // 옛 코드(함수 없음)는 빨강으로 셈
  r.wo = [wo({ berryMo: [6, 7] }, { month: 1 }), wo({ berryMo: [6, 7] }, { month: 6 }), wo({}, { month: 1 }), wo({ berryMo: [6, 7] }, null)];
  return r;
}
const LSRC = fs.readFileSync(LFILE, 'utf8');
console.log('\n=== 켠 겨울 — 철 밖 덤불 잔가지 · 부탁 말보다 낚시 사다리 (T2316) ===');
const CR = clientRun(LSRC);
ok(CR.win.fish && /잔가지 자리는 해 지는 쪽으로 12걸음/.test(CR.win.t) && CR.win.t.indexOf('부탁') < 0, '⑤ 켬 · 철 밖 · 배고픔 1 · 먹을 것 없음 → 부탁 칸 대신 낚시 사다리', CR.win.t);
const isQ = (x) => x && !x.fish && /금 광석/.test(x.item || '') ;
//   ★[T2317 · PM 카드] 가방에 먹을 것이 있으면(켬 · 철 밖 · 배고픔 1) 이제 부탁 칸 대신 가방 먹기 칸 — 그 줄은 `test-t2317-winter-reed` ④ 가 잼(여기서는 사다리가 아님만)
ok(isQ(CR.offKnob) && isQ(CR.hunger0) && !CR.bag.fish && isQ(CR.reachFood) && isQ(CR.seen) && CR.seenCut.fish, '⑥ 끔 · 배고픔 0 · 걸어서 닿는 먹을 것 · 보이고 곧게 닿는 먹을 것 → 부탁 칸 그대로 · 건너편 것만 보이면 사다리(T2346) · 가방에 먹을 것 → 사다리 아님',
  ['offKnob', 'hunger0', 'reachFood', 'seen'].filter((k) => !isQ(CR[k])).map((k) => k + ':' + CR[k].t.slice(0, 50)).join(' | ') + (CR.bag.fish ? ' | bag:사다리' : ''));
ok(CR.offKnob.t === CR.offAsk.t && CR.offAsked.indexOf('food') < 0, '⑥ 끔이면 먹을 것 칸 물음도 안 묻는다(부탁 칸 글 · 물음 무변)', JSON.stringify(CR.offAsked));
ok(JSON.stringify(CR.wo) === '[true,false,false,false]', '⑥ winterOff = welcome berryMo 가 있고 달력 달이 그 밖일 때만', JSON.stringify(CR.wo));
ok(CR.nrTwig && CR.nrTwig.x === 120 && CR.nrFood === null && CR.nrNone === null, '⑦ 보이는 덤불 — 잔가지 찾기만 bsTwig 덤불을 출처로(먹을 것 찾기 · bsTwig 없는 철 밖 덤불은 그대로 뺌 — 판 ⓑ 둘째 판: 서버 칸 답만 따라 덤불 곁 한 칸을 못 맞춰 50분)', JSON.stringify([CR.nrTwig, CR.nrFood, CR.nrNone]));
const CB = clientRun(LSRC.split(CBAIT[0]).join(CBAIT[1]));
ok(LB.count(LSRC, CBAIT[0]) === 1 && !CB.win.fish, '미끼 ㉢ 클라 부탁 칸 앞 사다리 부름을 뺌 → ⑤ 빨강 — 바꾼 자리 1곳', `${LB.count(LSRC, CBAIT[0])} · ${CB.win.t.slice(0, 60)}`);

// ── 가. 서버(존 아이) ──
function run(arm) {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
  const line = String(r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).pop();
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc=${r.status} ${String(r.stderr || '').slice(-300)}` }; }
}
const SRC = fs.readFileSync(ZFILE, 'utf8');
const ARMS = process.env.T2316_ARMS ? process.env.T2316_ARMS.split(',') : ['on', 'knob', 'b1', 'b2', 'b3'];
const O = {}; for (const a of ARMS) O[a] = run(a);
if (process.env.T2316_DUMP) fs.writeFileSync(process.env.T2316_DUMP, JSON.stringify(O, null, 1));
const R = O.on || {}, K = O.knob || {};
ok(ARMS.every((a) => O[a] && !O[a].err), '[전제] 아이가 다 돌았다', ARMS.filter((a) => O[a] && O[a].err).map((a) => a + ': ' + O[a].err).join(' | '));
ok(R.farMonth && K.farMonth && (R.bush || []).length >= 10, '[전제] 새 세계는 철 밖 달 · 쉼터 둘레 철 밖 덤불', `${R.farMonth} · ${(R.bush || []).length}`);
const s1 = (o) => { const b = (o && o.bush) || []; return { n: b.length, good: b.filter((x) => x.bsTwig && x.gone && !x.refused && JSON.stringify(x.inv) === '{"twig":1}').length, bad: b.filter((x) => !(x.bsTwig && x.gone && JSON.stringify(x.inv) === '{"twig":1}')).slice(0, 2) }; };
ok(s1(R).n >= 10 && s1(R).good === s1(R).n, '① 켬: 철 밖 덤불 E → 잔가지 1 만(열매 · 풀 · 씨 0) · 덤불은 다 거두면 빠짐 · bsTwig 칸', JSON.stringify(s1(R)));
const s2 = (o) => { const b = (o && o.bush) || []; return { n: b.length, good: b.filter((x) => !x.bsTwig && x.refused && Object.keys(x.inv).length === 0 && !x.gone).length }; };
ok(s2(K).n >= 10 && s2(K).good === s2(K).n, '② 손잡이 끔: 같은 덤불 E → 종전 한 줄 거절 · 가방 무변 · bsTwig 칸 없음', JSON.stringify(s2(K)));
const near = (o) => ((o && o.twig) || []).filter((x) => x.ok && !x.far);
const s3 = (o) => { const n = near(o); return { all: ((o && o.twig) || []).length, near: n.length, got: n.filter((x) => x.got >= 1).length, maxHits: Math.max(0, ...n.map((x) => x.hits || 0)), bush: n.filter((x) => /berry_bush\/off/.test(x.res || '')).length, bad: n.filter((x) => !(x.got >= 1)).slice(0, 3) }; };
ok(s3(R).near >= s3(K).near + 5 && s3(R).bush >= 5, '③ 칸 물음 twig: 켬이 155걸음 안 답이 끔보다 많음(철 밖 덤불이 자리)', `켬 ${JSON.stringify(s3(R))} · 끔 ${JSON.stringify(s3(K))}`);
ok(s3(R).near >= 30 && s3(R).got === s3(R).near, '③ 켬: 그 답의 걸음 끝 칸에서 E 를 이어 잔가지(전부 · 덤불은 철 안과 같은 타 수)', JSON.stringify(s3(R)));
const s4 = (o) => { const t = (o && o.taken) || []; return { n: t.length, good: t.filter((x) => !x.goal && !x.bsTwig && x.refused && x.inv === 0).length }; };
ok(s4(R).n >= 5 && s4(R).good === s4(R).n, '④ 남은 몫에 잔가지가 없는 덤불(T495 장부) — 켬이어도 자리 아님 · bsTwig 없음 · E 거절', JSON.stringify(s4(R)));
console.log('\n미끼');
if (O.b1) ok(LB.count(SRC, BAITS.b1[0][0]) === 1 && !O.b1.err && s1(O.b1).good < s1(O.b1).n, '미끼 ㉠ E 의 잔가지 갈래를 뺌 → ① 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b1[0][0])} · ${JSON.stringify(s1(O.b1)).slice(0, 120)}`);
if (O.b2) ok(LB.count(SRC, BAITS.b2[0][0]) === 1 && !O.b2.err && !(s3(O.b2).near >= s3(K).near + 5 && s3(O.b2).bush >= 5), '미끼 ㉡ 칸 물음의 철 밖 덤불 줄을 뺌 → ③ 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b2[0][0])} · ${JSON.stringify(s3(O.b2)).slice(0, 120)}`);
if (O.b3) ok(LB.count(SRC, BAITS.b3[0][0]) === 1 && !O.b3.err && s3(O.b3).got < s3(O.b3).near, '미끼 ㉣ 덤불 칸 좁힘을 뺌 → ③ 귀퉁이 E 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b3[0][0])} · ${JSON.stringify(s3(O.b3)).slice(0, 160)}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
