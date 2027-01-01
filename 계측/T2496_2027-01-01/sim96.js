#!/usr/bin/env node
// [T2496] 먼 이웃 부탁(600걸음 넘음) 온 마을 셈 — 처음 마을에서 떠나 그 이웃에서 부탁을 채울 때까지. 칸은 제품 글자 그대로(onbNextPlan + 기억), 손님은 칸이 시킨 대로만 한다.
//   node sim96.js <long.json> <route.json> <이름=70-lobby.js> …   (PART=i/n · V=마을 LOG=1 한 걸음씩 · OUT=jsonl · FISHSEC=초)
//   손님 꼴 = 도끼 있음/없음 × 처음 허기 45(먹고 떠남)/66(바로 떠남) — HS=43,44,… 로 바꿈(한 끼가 걸리고 안 걸리는 운을 고르게). 처음 목마름 66. 낚싯대 하나(여벌 없음). 채우는 분 = T2494 셈의 그 마을 재료 걸음 + 일.
//   안 세는 것: 밤 · 추위 · 낚싯대 닳음 · 놓친 찌. 나무 · 바위 · 덤불은 겨울 세계에서 뜬 자리를 네 철에 같이 쓴다.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..'), HF = path.join(ROOT, 'scripts', 'test-t2436-shore-fire.js'), T = fs.readFileSync(HF, 'utf8'), M = { exports: {} };
new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('  const say = (p) =>')).replace(/^#!.*/, '') + '\n return { Cx, base }; }\nmodule.exports = { clientRun, FX };')((p) => (p.startsWith('./') ? require(path.join(path.dirname(HF), p)) : require(p)), path.dirname(HF), M);
const B = require(ROOT + '/server/body.js'), KG = require(ROOT + '/server/weights.js').kgOfOrDefault, CV = require(ROOT + '/server/carry.js').MOVE_CURVE, DW = require(ROOT + '/public/dir-word.js'), CAP = 25, S = 32, FX = M.exports.FX, INF = 1e9;
const W = {}; for (const k of ['wood', 'stone', 'crucian', 'barbel', 'mandarin', 'minnow', 'food', 'twig', 'fiber', 'pebble'].concat(Object.keys(FX))) W[k] = KG(k);
const mul = (kg) => { const r = kg / CAP; for (let i = 0; i < CV.length; i++) if (r <= CV[i][0]) return i ? CV[i - 1][1] + (CV[i][1] - CV[i - 1][1]) * (r - CV[i - 1][0]) / (CV[i][0] - CV[i - 1][0]) : CV[0][1]; return CV[CV.length - 1][1]; };
const [lf, rf, ...src] = process.argv.slice(2), LL = JSON.parse(fs.readFileSync(lf)), RT = JSON.parse(fs.readFileSync(rf)), PART = (process.env.PART || '0/1').split('/').map(Number), LOG = !!process.env.LOG;
const SEA = { 봄: { d: 1.27, sec: 20, fish: ['barbel', 'crucian', 'mandarin', 'minnow', 'barbel', 'crucian'] }, 가을: { d: 1.2, sec: 23, fish: ['crucian', 'minnow', 'barbel', 'crucian', 'minnow', 'mandarin'] }, 겨울: { d: 1.22, sec: 12, fish: ['crucian'] } };
const SRC = src.map((a) => { const [n, f] = a.split('='); return [n, M.exports.clientRun(fs.readFileSync(f, 'utf8'))]; });
for (const [, C] of SRC) { C.Cx.__T = 1e12; C.Cx.Date = class extends Date { static now() { return C.Cx.__T; } }; C.Cx.sendPrimary = () => {}; C.Cx.conns.set('hanbando', { groundItems: new Map(), meta: {} }); }
const REC = { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 }, label: '급조 돌도끼' } }, MAT = { 나무: 'wood', 자갈: 'pebble', 잔가지: 'twig', 풀: 'fiber', 돌: 'stone', pebble: 'pebble', stone: 'stone' };
function field(g, goals) {   // 여덟 이웃 · 곧은 10 · 빗금 14
  const { w, h } = g, D = new Int32Array(w * h).fill(INF), Q = []; for (const k of goals) { D[k] = 0; (Q[0] = Q[0] || []).push(k); }
  for (let d = 0; d < Q.length; d++) { const L = Q[d]; if (!L) continue; Q[d] = null; for (const k of L) { if (D[k] !== d) continue; const i = k % w; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; if (i + a < 0 || i + a >= w) continue; const n = k + b * w + a; if (n < 0 || n >= w * h || !g.ok[n] || (a && b && (!g.ok[k + a] || !g.ok[k + b * w]))) continue; const e = d + (a && b ? 14 : 10); if (e < D[n]) { D[n] = e; (Q[e] = Q[e] || []).push(n); } } } }
  return D;
}
const st = (ax, v, was) => { const at = B.STAGE_AT[ax], s = 1 - v / 100; let n = was; while (n < 3 && s >= at[n] + 0.04) n++; while (n > 0 && s < at[n - 1] - 0.04) n--; return n; };
function run(C, g, o) {
  const X = C.Cx, R = (q) => vm.runInContext(q, X), w = g.w, key = (p) => Math.floor(p.y / S) * w + Math.floor(p.x / S), pt = (k) => ({ x: (k % w) * S + 16, y: Math.floor(k / w) * S + 16 }), dst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S;
  R("onbShoreGo = null; onbFishGo = false; onbMealGo = false; onbMealUp = false; onbRoadMealOn = false; onbBakeGo = null; (typeof onbBakeAt !== 'undefined') && (onbBakeAt = null); onbSip = false; onbLotPile = null; onbPackNo = null; onbNearSaw = {}; onbNearGo = ''; onbFishRate.ms = onbFishRate.n = onbFishRate.t = onbFishRate.had = onbFishRate.w = onbFishRate.h = 0; onbFishRate.last = []; for (const k in onbReach) delete onbReach[k]");
  const SE = o.SE, to = pt(g.to), home = pt(g.from);
  let me = pt(g.from), H = o.H, Th = 66, t = 0, sh = st('hunger', H, 0), sth = st('thirst', Th, 0), minH = H, minT = Th, fires = [], job = null, cast = 0, nf = 0, held = 'r1', stage2 = 0, left = false, arr = null, fill = 0, fishSpot = null, drank = null, roadFood = false, tools = [{ id: 'r1', type: 'crude_rod', d: 25 }].concat(o.axe ? [{ id: 'a1', type: 'crude_axe', d: 25 }] : []), same = 0, lastSig = '';
  const bag = {}, TT = { 낚기: 0, 굽기: 0, '먹을 길': 0, 재료: 0, 물: 0, 길: 0, 일: 0 }, cut = new Set(), got = { back: 0, far: 0, turn: 0 }; let best = INF, wasGo = false;
  const kgs = () => 1.5 + Object.keys(bag).reduce((a, k) => a + bag[k] * (W[k] || 0), 0);
  const pass = (s) => { t += s; X.__T += s * 1000; H = Math.max(0, H - B.decayRate(H, 2880) * SE.d * s); Th = Math.max(0, Th - B.decayRate(Th, 1440) * 1.05 * s); minH = Math.min(minH, H); minT = Math.min(minT, Th); const a = sh, b = sth; sh = st('hunger', H, sh); sth = st('thirst', Th, sth); if (sh >= 2 && a < 2) stage2++; if (sth >= 3 && b < 3) stage2++; if (job) for (let k = s; k > 0 && job.left > 0;) { const u = Math.min(k, job.sec1); job.sec1 -= u; k -= u; if (job.sec1 <= 0) { job.left--; job.sec1 = 20; } } };
  const FC = o.FC, F = (p) => { const k = key(p); if (!FC.has(k)) FC.set(k, field(g, [k])); return FC.get(k); };
  const down = (D, max) => { let k = key(me), c = D[k], n = 0; while (c > 0 && n < max) { let b = null; for (let q = -1; q <= 1; q++) for (let a = -1; a <= 1; a++) { const m = k + q * w + a, e = D[m]; if ((a || q) && e != null && e + (a && q ? 14 : 10) === c && (!b || e < b[0])) b = [e, m]; } if (!b) break; [c, k] = b; n++; } return [k, c, n]; };
  const step = (D, max) => { const d0 = D[key(me)]; if (!(d0 < INF)) return false; const [k, c, n] = down(D, max || 8); if (!n) return false; pass((d0 - c) / 10 / (2 * mul(kgs()))); me = pt(k); return true; };
  const straight = (q, max) => { const d = dst(q, me), n = Math.min(d, max || 8); if (d < 0.7) return false; pass(n / (2 * mul(kgs()))); const p = { x: me.x + (q.x - me.x) * n / d, y: me.y + (q.y - me.y) * n / d }, k = key(p); if (!g.ok[k]) return false; me = pt(k); return true; };
  const free = (a, b) => { const d = dst(a, b); for (let s = 1; s < d; s++) if (!g.ok[key({ x: a.x + (b.x - a.x) * s / d, y: a.y + (b.y - a.y) * s / d })]) return false; return true; };
  const goTo = (q) => (dst(q, me) < 60 && free(me, q) ? straight(q) : step(F(q)));
  const known = () => g.vil.some((v) => dst(v, me) <= 185);
  const ans = (kind, item, D, lim) => { const a = { kind, item, x: me.x, y: me.y }, d = D[key(me)]; if (!known() && kind !== 'trip') return Object.assign(a, { ok: false, out: true }); if (!(d < INF) || d / 10 > lim) return Object.assign(a, { ok: false }); if (d === 0) return Object.assign(a, { ok: true, here: true, steps: 0 }, { bk: '화덕' }); const [k, , n] = down(D, 10), [k1] = down(D, 1e4), q = pt(k), e = pt(k1); return Object.assign(a, { ok: true, steps: Math.round(d / 10), dir: DW.dirWord(q.x - me.x, q.y - me.y), n, gx: e.x, gy: e.y, bk: '화덕' }); };
  const see = (L, r) => { let b = null; for (const q of L) { if (cut.has(q)) continue; const d = dst(q, me); if (d < 40 && (!b || d < b.d) && free(me, q)) b = { d, x: q.x, y: q.y, res: r, type: r, q }; } return b; };
  const TYPE = { tree: g.trees, rock: g.rocks, berry_bush: g.bushes };
  for (let i = 0; i < 9000 && t < 7200; i++) {
    const k0 = key(me), dW = g.waterF[k0] / 10, kg = kgs(), own = fires.slice(-1)[0], fire = own && dst(own, me) < 60 ? own : null, hearth = Math.min(g.fromF[k0], g.toF[k0]) / 10, HV = g.fromF[k0] < g.toF[k0] ? { k: 'from', F: g.fromF } : { k: 'to', F: g.toF }, cookBid = own && dst(own, me) <= 2 ? own : hearth <= 1.5 ? (g.hearths[HV.k]) : null;
    if (!arr && g.toF[k0] <= 60) { arr = t; }
    const there = arr != null, wk = g.waterN(me), wat = dW < 1 ? { adj: true, x: me.x, y: me.y } : wk ? { kind: 'stream', adj: false, x: wk.x, y: wk.y, d: wk.d * S } : null;
    if (!there && !left && g.fromF[k0] > 300) left = true;
    const I = C.base({ at: me, H, st: sh, winterOff: true, axe: o.axe, fed: true, held, bag: Object.assign({}, bag), greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: { item: 'wood', remain: 99 } }, nearVid: null });
    Object.assign(I, { state: { vid: 1, shelter: { vid: 1, x: 0, y: 0 } }, bodyNeed: { hunger: sh, thirst: sth, cold: 0 }, thirst: Th, foodFx: FX, carry: { kg, cap: CAP, mv: mul(kg) }, weights: W, myFire: fire && { x: fire.x, y: fire.y, lit: true, hrs: 3 }, cookHere: !!cookBid, day: true, water: () => wat, waterWas: () => (drank && dst(drank, me) > 1 ? { x: drank.x, y: drank.y, drank: true } : null), fishWater: () => wat, fishSpot, tools, recipes: REC,
      nearRes: (ks) => { let b = null; for (const k of ks || []) if (TYPE[k]) { const q = see(TYPE[k], k); if (q && (!b || q.d < b.d)) b = q; } return b; }, lineCut: (q) => !free(me, q), mealGo: R('onbMealGo'), mealUp: R('onbMealUp'), roadMeal: R('onbRoadMealOn'), sipping: R('onbSip'), bakeGo: R('onbBakeGo'), bakeAt: R("typeof onbBakeAt !== 'undefined' ? onbBakeAt : null"), lineOut: cast > 0, roadFood,
      cookJob: job ? { left: job.left, sec: job.left ? job.sec1 + 20 * (job.left - 1) : 0, n: job.n, h: job.h, label: '구운 것', done: job.left < job.n, near: cookBid === job.at, at: { x: job.at.x, y: job.at.y } } : null, trip: there ? null : { vid: 2, name: '이웃', item: 'wood', n: 13, no: [], t: 1 }, anchor: (id) => (id === 2 ? { x: to.x, y: to.y, name: '이웃' } : id === 1 ? { x: home.x, y: home.y, name: '처음' } : null) });
    I.toolCfg = Object.assign({}, I.toolCfg, { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] } });
    I.fishPile.sps = 2 * mul(kg); I.fishPile.fishSec = R('onbFishRate.n ? onbFishRate.ms / 1000 / onbFishRate.n : 0') || SE.sec; const dr = B.decayRate(H, 2880) * SE.d; I.fishPile.lastSec = R('onbFishRate.last.length ? onbFishRate.last.reduce((a, q) => a + q[0], 0) / onbFishRate.last.length : 0'); I.fishPile.gain = R(`onbFishGain(onbFishRate, 20, ${dr})`); I.fishPile.fall = R('(onbNearSaw.hunger && onbNearSaw.hunger.r) || 0'); I.fishPile.slow = R(`onbFishSlow(onbFishRate, 20, ${dr})`);
    I.reach = (k, item) => (k === 'cook' ? (own && F(own)[k0] < HV.F[k0] ? ans(k, item, F(own), 155) : ans(k, item, HV.F, 155)) : k === 'water' || k === 'fish' || k === 'reed' ? ans(k, item, g.waterF, 155) : k === 'tree' ? ans(k, item, g.treeF, 155) : k === 'rock' ? ans(k, item, g.rockF, 155) : k === 'twig' ? ans(k, item, g.twigF, 155) : k === 'trip' ? ans(k, item, g.toF, INF) : { ok: false, x: me.x, y: me.y });
    X.myAbsPredicted = { x: me.x, y: me.y }; X.__I = I; R('__p = onbNextPlan(__I); onbFishPileNote(__p, __I); onbSipNote(__p)'); const p = R('__p'), sf = (p && p.selfFood) || '', gd = p ? (p.guide || []).map((q) => (q && q.k) || q).join('') : '', it = (p && p.item) || '', cMat = (/^(\S+) (모으기|줍기|베기|얻기|구하기)/.exec(it) || [])[1], mk = Object.keys(REC).find((k) => it.indexOf(REC[k].label + ' 만들기') === 0);
    if (p && p.tripStep) roadFood = false; else if (p && p.selfFood && !there) roadFood = true;
    const go = !there && p && p.tripStep && !p.tripGet, kind = !p ? 'work' : p.body === 'thirst' || p.sip ? '물' : go ? 'trip' : (p.food || p.mealMore || p.fishLadder || p.guestFood || p.body === 'hunger' || p.roadMeal || (sf && sf !== 'give')) ? 'food' : 'work';
    if (LOG) console.log((t / 60).toFixed(1), 'H', H.toFixed(1), 'T', Th.toFixed(0), '남은길', (g.toF[k0] / 10).toFixed(0), '물', dW.toFixed(0), kind, '|', it, sf, p && p.nearFirst ? '◎' : '', '|', JSON.stringify(bag), job ? `불 ${job.left}/${job.n}` : '', '|', gd.slice(0, 130));
    if (!there && left) { if (wasGo && !go) { got.turn++; best = g.toF[k0]; } if (!go && g.toF[k0] > best) { got.back = Math.max(got.back, (g.toF[k0] - best) / 10); } wasGo = go; if (go) best = Math.min(best, g.toF[k0]); }
    const t0 = t, at0 = me, fin = (n) => { TT[n] += t - t0; if (cast && sf !== 'fish') cast = me.x === at0.x && me.y === at0.y ? Math.min(SE.sec - 0.5, cast + t - t0) : 0; };
    if (kind === 'trip') { if (!step(g.toF)) return { why: '길 없음' }; fin('길'); continue; }
    if (kind === 'work') { if (there) { const u = Math.min(10, o.fill - fill); fill += u; pass(u); fin('일'); if (fill >= o.fill - 1e-6) break; continue; } if (!step(g.toF)) return { why: '길 없음' }; fin('길'); continue; }
    if (kind === '물') { if (dW < 1) { pass(5); Th = Math.min(100, Th + 30); sth = st('thirst', Th, sth); drank = { x: me.x, y: me.y }; } else if (!(p.target ? goTo(p.target) : step(g.waterF)) && !step(g.waterF)) return { why: '물 못 감' }; fin('물'); continue; }
    if (p.food) { const k = p.food; if (!(bag[k] >= 1)) return { why: '먹기 헛말' }; bag[k]--; H = Math.min(100, H + FX[k].hunger); sh = st('hunger', H, sh); pass(3); fin('굽기'); continue; }
    if (/손에 들기$/.test(it)) { held = /낚싯대/.test(it) ? 'r1' : 'a1'; pass(2); fin('낚기'); continue; }
    if (mk) { const c = REC[mk].cost; const no = Object.keys(c).find((k) => !(bag[k] >= c[k])); if (no) { const D = no === 'pebble' ? g.rockF : no === 'twig' ? g.twigF : g.bushF; if (D[k0] === 0) { bag[no] = (bag[no] || 0) + 1; pass(4); } else if (!step(D)) { bag[no] = c[no]; pass(20); } fin('재료'); continue; }   /* 둘레에 보이는 재료가 없어 '만들 수 있습니다'만 말함 — 가장 가까운 곳을 찾아간다고 본다 */ for (const k in c) bag[k] -= c[k]; tools = tools.concat([{ id: mk === 'crude_axe' ? 'a1' : 'r' + (tools.length + 1), type: mk, d: 25 }]); pass(4); fin('재료'); continue; }
    if (sf === 'collect') { if (!job) return { why: '받기 헛말' }; if (cookBid === job.at) { for (const k of job.out.splice(0, job.n - job.left)) bag[k] = (bag[k] || 0) + 1; job.n = job.left; job.h = 0; for (const k of job.out) job.h += FX[k].hunger; if (!job.n) job = null; pass(3); } else if (!step(F(job.at))) pass(3); fin('먹을 길'); continue; }
    if (sf === 'cooking') { if (job && cookBid !== job.at) step(F(job.at)); else pass(2); fin('굽기'); continue; }
    if (sf === 'cook') {
      if (cookBid) { const CR = I.cookRecipes, id = Object.keys(CR).sort().find((q) => bag[CR[q].forItem] >= 1 && FX[q] && FX[q].hunger > 0); if (!id) return { why: '굽기 헛말' }; if (job && job.at !== cookBid) job = null; if (job && job.n >= 5) { pass(2); fin('굽기'); continue; } bag[CR[id].forItem]--; if (!job) job = { at: cookBid, n: 0, left: 0, sec1: 20, h: 0, out: [] }; job.n++; job.left++; job.h += FX[id].hunger; job.out.push(id); pass(2); fin('굽기'); continue; }
      if (!(p.target ? goTo(p.target) : step(own && F(own)[k0] < HV.F[k0] ? F(own) : HV.F))) pass(3); fin('먹을 길'); continue; }
    if (sf === 'fish' && !p.target && !cMat) { if (dW >= 1) { if (!step(g.waterF)) return { why: '물가 못 감' }; fin('먹을 길'); } else { const u = Math.min(4, SE.sec - cast); cast += u; pass(u); fishSpot = { x: me.x, y: me.y }; if (cast >= SE.sec) { cast = 0; const k = SE.fish[nf++ % SE.fish.length]; bag[k] = (bag[k] || 0) + 1; } fin('낚기'); } continue; }
    if (p.put || (it === '모닥불 피우기' && !p.target)) { if (!(bag.wood >= 3)) return { why: '불 헛말' }; bag.wood -= 3; fires.push({ x: me.x, y: me.y }); pass(3); fin('재료'); continue; }
    if (cMat && MAT[cMat]) { const m = MAT[cMat], n = m === 'wood' || m === 'stone' ? 6 : 1, take = (sec) => { bag[m] = (bag[m] || 0) + n; pass(sec); };
      const reed = /갈대|물가/.test(gd) && m === 'fiber';
      if (p.target) { const d = dst(p.target, me); if (d < 1.6) { const q = m === 'wood' ? see(g.trees, 'tree') : null; if (q && q.d < 3) cut.add(q.q); take(4); } else if (!goTo(p.target) && !step(F(p.target))) take(20); }
      else { const D = m === 'twig' ? g.twigF : m === 'wood' ? g.treeF : m === 'pebble' || m === 'stone' ? g.rockF : g.waterF; if (D[k0] === 0) take(4); else if (!step(D)) take(20); }
      fin('재료'); continue; }
    if (p.target && !(dst(p.target, me) < 0.8)) { if (!goTo(p.target) && !step(F(p.target))) pass(3); fin('먹을 길'); continue; }
    if (dW >= 1) { if (!step(g.waterF)) pass(5); } else pass(3);
    fin('먹을 길');
  }
  const r1 = (x) => +(x / 60).toFixed(2); return { why: fill >= o.fill - 1e-6 ? '채움' : '못 채움', min: r1(t), arr: arr == null ? null : r1(arr), eat: r1(TT.낚기 + TT.굽기 + TT['먹을 길'] + TT.재료), T: Object.fromEntries(Object.entries(TT).map(([k, x]) => [k, r1(x)])), stage2, minH: +minH.toFixed(1), H1: +H.toFixed(1), minT: +minT.toFixed(1), back: Math.round(got.back), turn: got.turn, fires: fires.length };
}
const rows = []; let gk = '', g = null;
const VIL = JSON.parse(fs.readFileSync(process.env.VIL || '/tmp/m/winter.json')).vil;
LL.map((q, i) => [q, i]).filter(([q, i]) => i % PART[1] === PART[0] && (!process.env.V || q.name === process.env.V) && (!process.env.SEASONS || process.env.SEASONS.includes(q.season))).forEach(([q]) => {
  const k = Math.min(q.from, q.to) + '_' + Math.max(q.from, q.to), m = RT[k]; if (!m) return;
  const w = m.w, h = m.h, N = w * h, all = m.rows.join(''), ok = new Uint8Array(N), idx = (x, y) => y * w + x; for (let i = 0; i < N; i++) ok[i] = all[i] === '.' || all[i] === 't' || all[i] === 'b' ? 1 : 0;
  for (let x = 0; x < w; x++) ok[x] = ok[N - 1 - x] = 0; for (let y = 0; y < h; y++) ok[y * w] = ok[y * w + w - 1] = 0;
  g = { w, h, ok }; const snap = (x, y, r) => { let b = null; for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { const X = x + a, Y = y + c; if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1 || !ok[idx(X, Y)]) continue; const d = Math.hypot(a, c); if (!b || d < b[0]) b = [d, idx(X, Y)]; } return b && b[1]; };
  const E = { [m.a.id]: m.a, [m.b.id]: m.b }; g.from = snap(E[q.from].x, E[q.from].y, 8); g.to = snap(E[q.to].x, E[q.to].y, 8); g.toF = field(g, [g.to]); if (!(g.toF[g.from] < INF)) { rows.push({ v: q.name, season: q.season, why: '길 없음' }); return; } g.fromF = field(g, [g.from]);
  const pt = (c) => ({ x: (c % w) * S + 16, y: Math.floor(c / w) * S + 16 }), can = (c) => c != null && g.toF[c] < INF, L = (ty) => m.res.filter((r) => r[0] === ty).map((r) => snap(r[1], r[2], 2)).filter(can);
  const wet = []; for (let i = w; i < N - w; i++) if (ok[i] && all[i] !== 'b' && g.toF[i] < INF && [1, -1, w, -w].some((d) => all[i + d] === 'w' || all[i + d] === 'b')) wet.push(i);
  const tr = L('tree'), rk = L('rock'), bu = L('berry_bush'), tw = []; for (let i = 0; i < N; i++) if (all[i] === 't' && g.toF[i] < INF) tw.push(i);
  Object.assign(g, { trees: tr.map(pt), rocks: rk.map(pt), bushes: bu.map(pt), treeF: field(g, tr), rockF: field(g, rk), twigF: field(g, tw.concat(bu)), bushF: field(g, bu.length ? bu : tr), waterF: field(g, wet), vil: VIL.map((v) => ({ x: (v.cx - m.x0) * S + 16, y: (v.cy - m.y0) * S + 16 })), hearths: { from: pt(g.from), to: pt(g.to) } });
  const GW = new Map(); for (const c of wet) { const b = Math.floor((c % w) / 40) + ',' + Math.floor(Math.floor(c / w) / 40); (GW.get(b) || GW.set(b, []).get(b)).push(pt(c)); }
  g.waterN = (p) => { const bx = Math.floor(p.x / S / 40), by = Math.floor(p.y / S / 40); let b = null; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const z of GW.get((bx + a) + ',' + (by + c)) || []) { const d = Math.hypot(z.x - p.x, z.y - p.y) / S; if (d <= 36 && (!b || d < b.d)) b = { x: z.x, y: z.y, d }; } return b; };
  const FC = new Map(), fill = Math.min(1500, Math.max(0, q.walk - q.len / 2) + q.act);
  for (const axe of [true, false]) for (const H of (process.env.HS || '45,66').split(',').map(Number)) { if (process.env.ONE && process.env.ONE !== `${axe ? 1 : 0},${H}`) continue; const x = { v: q.name, season: q.season, to: q.to, len: Math.round(g.toF[g.from] / 10), axe, H, fill: +(fill / 60).toFixed(1) };
    for (const [n, C] of SRC) { if (LOG) console.log('##', n, q.name, axe, H); try { x[n] = run(C, g, { SE: Object.assign({}, SEA[q.season], process.env.FISHSEC ? { sec: +process.env.FISHSEC } : {}), axe, H, fill, FC }); } catch (e) { x[n] = { why: '오류 ' + e.message }; if (LOG) console.log(e.stack); } } rows.push(x); }
});
fs.writeFileSync(process.env.OUT || '/dev/stdout', rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
