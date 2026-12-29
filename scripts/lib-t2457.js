// (@regress 없음 — 러너 밖 · `test-t2457-river-pick` 과 온 마을 셈 `계측/T2457_2026-12-30/sim57.js` 이 함께 쓰는 자) — 진짜 지형 · 서버 함수 위에서 칸만 따르는 배고픈 손님
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..'), S = 32, C = (t) => t * S + 16, FL = Math.floor, rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const DAY = { spring: 15, summer: 120, autumn: 240, winter: 319 }, SPS = 2, ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function server(tag, villages) {   // 존 하나(이 프로세스 안) · 시계는 부르는 쪽이 쥔다
  require('./lib-port').noCentral(); const TMP = path.join(require('./lib-tmp').dir('t2457'), `w-${tag}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46457)), DB_PATH: TMP, ENABLE_VILLAGES: villages ? '1' : '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0' });
  const l = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); [console.log, console.warn, console.error] = l;
  const now0 = Date.now(), W = { H, T: now0, TMP, Terrain: require(path.join(ROOT, 'public/terrain.js')), Fresh: require(path.join(ROOT, 'server/freshfish.js')), FG: require(path.join(ROOT, 'server/fish-goods.js')), K: H.Kcal }; Date.now = () => W.T;
  { const all = JSON.parse(rd('server/hanbando-terrain.json')); W.Terrain.setZonesMeta(require(path.join(ROOT, 'server/zone-config')).ZONES); for (const k of Object.keys(all)) W.Terrain.setHardcoded(k, all[k]); }   // 화면이 받는 지형 그대로(99-main)
  W.season = (s) => { W.T = (10 * 146097 + DAY[s]) * H._SEASON_DAY_MS; if (H.gameDayNow() % 146097 !== DAY[s]) throw new Error('날'); H.Fishing.fishCells.clear(); H.Fishing.fishBuckets.clear(); };   // 시계는 못 박는다(윤년 한 바퀴 열 번째의 그 날 첫 순간) — 무는 종이 날마다 달라 벽시계로 두면 판마다 수가 움직인다
  W.kindAt = (x, y) => { const g = H._castTargetFor({ x, y }); if (!g) return null; if (g.sp.kind === 'sea') return 'sea'; return g.sp.kind === 'lake' || g.sp.kind === 'mouth' ? 'lake' : g.sp.estuary ? 'lower' : 'mid'; };
  const pd = new Map(); W.dist = (a, b, max) => { const k = [a.x, a.y, b.x, b.y].map((v) => FL(v / S)).join(), r = pd.get(k); if (r !== undefined) return r; const tx = FL(b.x / S), ty = FL(b.y / S), O = H._t2262Open(a.x, a.y, true, max || 650, (x, y) => (Math.abs(x - tx) <= 1 && Math.abs(y - ty) <= 1 ? [x, y] : null)); H._t2262Run(O, Infinity); const d = O.res ? O.res.d : Infinity; pd.set(k, d); return d; };
  const got = [], body = { playerId: 'g57', id: 'g57', name: 'g57', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'reach_hint') got.push(m); } } };
  W.ask = (p, kind, item) => { body.x = p.x; body.y = p.y; H.players.set(body.ws, body); H._t2262Last.clear(); const n = got.length; H._t2262Ask(body, { type: 'reach_ask', kind, item }); for (let i = 0; i < 4e5 && H._t2262Q.length; i++) H._t2262Tick(50); H.players.delete(body.ws); return got.slice(n).pop() || null; };
  return W;
}
function nearBank(W, cx, cy, R) {   // 마을 한복판에서 가장 가까운, 물에 붙어 던질 수 있는 뭍 칸
  const { H } = W, L = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const d = Math.hypot(dx, dy); if (d <= R) L.push([d, cx + dx, cy + dy]); } L.sort((a, b) => a[0] - b[0]);
  for (const [d, x, y] of L) { if (H.isTerrainBlockedLocal(C(x), C(y)) || !ORTH.some(([u, v]) => H.isWaterTileLocal(C(x + u), C(y + v)))) continue; const k = W.kindAt(C(x), C(y)); if (k) return { x: C(x), y: C(y), d, kind: k }; } return null;
}
// 화면 — 70-lobby.js 글자 그대로 + 진짜 지형. I(…) = 배고픈 손님의 입력 한 벌(집 없는 손님의 배고픔 칸 · home = 제 먹을 것 칸)
function client(W, src) {
  const { H, Terrain: T } = W, el = () => ({ style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, contains: () => false }, appendChild: (c) => c, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const z = { id: 'hanbando', worldOffsetX: 0, worldOffsetY: 0 }, X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date: { now: () => W.T }, isFinite, document: { getElementById: () => null, createElement: el, body: el() }, innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: { Terrain: T }, primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 }, CL_BUILDING_SIZE: S, clientFindZoneAt: () => z,
    isWaterAtAbs: (x, y) => H.isWaterTileLocal(x, y), sfxSeaAt: (x, y) => H.isSeaTileLocal(x, y), isTerrainBlockedAtAbs: (x, y) => H.isTerrainBlockedLocal(x, y), DW: require(path.join(ROOT, 'public/dir-word.js')).dirWord });
  X.conns = new Map([['hanbando', { meta: { worldOffsetX: 0, worldOffsetY: 0 } }]]);
  vm.runInContext(/function vvJosa\([\s\S]*?\n}\n/.exec(rd('public/client/52-v-village-view.js'))[0], X); vm.runInContext(rd('public/water-e.js'), X); vm.runInContext(src, X, { filename: '70-lobby.js' });
  const FGr = require(path.join(ROOT, 'server/fish-grill.js')), CR = FGr.cookMap(), LAB = FGr.labelMap(), FX = { food: { hunger: W.K.hungerOf('food') } }; for (const id of Object.keys(CR)) FX[id] = { hunger: +(W.K.hungerOf(CR[id].forItem) * W.K.COOKED_FACTOR).toFixed(2) };
  const run = (s) => vm.runInContext(s, X), DRAIN = FX.food.hunger / 1440, asks = [], ko = (k) => (k === 'crude_rod' ? '막대 낚싯대' : LAB[k] || W.Fresh.koOf(k));
  const stage = (h) => { const m = (H.Body || require(path.join(ROOT, 'server/body.js'))).STAGE_AT.hunger; return h <= m[2] ? 3 : h <= m[1] ? 2 : h < 59 ? 1 : 0; };
  const reset = () => run('onbFishGo = false; onbShoreGo = null; onbFishBad.clear(); onbFishMemo = null; if (typeof onbRiverGo !== "undefined") { onbRiverGo = null; onbRiverSaid.clear(); }');
  const plan = (q, x) => {   // q = { x, y, hunger, bag, season, fire }
    X.myAbsPredicted.x = q.x; X.myAbsPredicted.y = q.y; const c = X.conns.get('hanbando'), st = q.st != null ? q.st : stage(q.hunger), fire = q.fire ? { x: q.fire.x, y: q.fire.y, lit: true } : null; X.__c = c;
    X.__I = Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', '.'], quest: { item: 'ore_gold', remain: 1 } }, nearVid: 1, me: { x: q.x, y: q.y }, off: { x: 0, y: 0 }, anchor: () => null, itemKo: ko, words: X.DW, wordsCell: S, wordsNear: 10, foodFx: FX, toolCfg: { bare: {}, verbs: {}, via: {} },
      bodyNeed: { thirst: 0, hunger: Math.max(st, x && x.home ? 0 : Math.min(st, 1) * 2), cold: 0 }, bag: q.bag || {}, boardFood: () => null, nearRes: () => null, recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } }, bldRecipes: {}, cookRecipes: CR, tools: [{ id: 'r1', type: 'crude_rod', d: 25 }], held: 'r1', winterOff: true, fed: true, hunger: q.hunger, season: q.season,
      fishPile: { st, go: run('onbFishGo'), drain: DRAIN, sps: SPS, cookSec: 20, fishSec: 0, at: { x: q.x, y: q.y } }, myFire: fire, cookHere: !!fire && Math.hypot(fire.x - q.x, fire.y - q.y) <= 64, lineCut: () => false,
      fishWater: () => run('onbFishWater(__c)'), fishRiver: () => run('typeof onbRiverIn === "function" ? onbRiverIn(__c) : null'), riverGo: run('typeof onbRiverGo !== "undefined" ? onbRiverGo : null'),
      reach: (k, i) => { if (k === 'food') return { ok: false }; if (k !== 'spot') return null; asks.push(i); const A = (q.answer || ((p, a, b) => W.ask(p, a, b)))(q, k, i); if (A) { X.__A = A; run('onbReachTake(__A)'); } return A; } }, x && x.home ? { homeOwn: true, state: { vid: 1, contribution: 99, firstDone: true }, greet: { vid: 1, lines: ['', '.'] }, bodyNeed: { thirst: 0, hunger: st, cold: 0 } } : {}, (x && x.I) || {});
    const p = run('(() => { const p = onbNextPlan(__I); onbFishPileNote(p, __I); return p; })()'); return p ? Object.assign({}, p, { text: (p.guide || []).map((g) => (typeof g === 'string' ? g : g.k ? `[${g.k}]` : '')).join('') } ) : null;
  };
  return { X, run, plan, reset, asks, FX, CR, DRAIN };
}
// 허기 from → 59 까지 칸만 따른다. 불은 처음 선 물가 하나뿐(강에서 낚은 것도 지고 돌아와 굽는다 — 강에 가장 불리한 자리). 던지기 · 무는 종 · 창 · 어장은 서버 함수, 걷기는 서버 길 걸음.
function meal(W, C1, at, season, from, react) {
  const { H, K } = W, F = H.Fishing, q = { x: at.x, y: at.y, hunger: from, bag: {}, season, fire: { x: at.x, y: at.y } }, r = { sec: 0, casts: 0, lost: 0, caught: 0, walk: 0, river: 0, turns: 0, flip: 0, min: from }; C1.reset(); let last = '';
  const pass = (s) => { r.sec += s; W.T += s * 1000; q.hunger -= s * C1.DRAIN; r.min = Math.min(r.min, q.hunger); }, move = (t) => { const d = W.dist(q, t); if (!(d < Infinity)) { r.stuck = true; return; } r.walk += d; pass(d / SPS); q.x = t.x; q.y = t.y; };
  while (r.sec < 5400 && !r.stuck && q.hunger < 59) {
    const p = C1.plan(q); if (!p) { r.why = '칸 없음'; break; }
    if (p.item !== last && p.riverGo) { r.turns++; if (r.turns > 1 && r.casts === r.at) r.flip++; r.at = r.casts; } last = p.item;
    if (p.riverGo) { if (!r.river) r.river = W.dist(q, p.riverGo); move(p.riverGo); continue; }
    if (p.selfFood === 'fish') {
      const g = H._castTargetFor(q); if (!g) { r.why = '못 던짐'; break; }
      const cx = FL(g.x / S), cy = FL(g.y / S), seed = (r.casts * 7919 + cx * 31 + cy * 17 + (W.seed | 0) * 104729) >>> 0, sp = H._t593Pick(g.sp, g.x, g.y, Math.imul(seed ^ (seed >>> 13), 0x5bd1e995) >>> 0, H.gameDayNow());
      let k = seed; const rng = () => { k = (Math.imul(k, 1103515245) + 12345) >>> 0; return (k >>> 8) / 16777216; }; for (let i = 0; i < 5; i++) rng();
      const kg = W.FG.bodyKg(sp.id, 0), P = F.plan(g.sp, F.stockRatioAt(cx, cy, W.T), W.T, rng, kg); r.casts++; pass(P.waitMs / 1000 + (40 + react) / 1000);
      if (40 + react <= P.windowMs + 150) { r.caught++; q.bag[sp.id] = (q.bag[sp.id] || 0) + 1; F.drawStock(cx, cy, W.T, kg); pass(1); } else { r.lost++; pass(1.5); } continue;
    }
    if (p.selfFood === 'water') { move(p.target); continue; }
    if (p.selfFood === 'cook' && p.target) { move(p.target); continue; }
    if (p.selfFood === 'cook') { for (const id of Object.keys(C1.CR)) { const f = C1.CR[id].forItem, n = q.bag[f] || 0; if (n && C1.FX[id].hunger >= 0.5) { pass(20 * n); q.hunger += n * C1.FX[id].hunger; delete q.bag[f]; } } continue; }
    r.why = p.item + ' ' + (p.selfFood || ''); break;
  }
  r.end = q.hunger; return r;
}
module.exports = { server, nearBank, client, meal, ROOT, S, C, SPS };
