#!/usr/bin/env node
// @regress
// @bait 9
// T1532: 수출 주조는 팔릴 것만 붓는다(T1449 회부 1 · 2 · 5 · 재민 11-28 연속 원칙 — 문턱 0) — 한 자루 더 부을 값 = 순수출가 × 그 칼이 팔릴 날까지의 값 깎기
//   (못 판 칼 U · 그 마을이 겪은 판 빠르기 λ · W = (U + 1) ÷ λ · e^(−W ÷ 365 — 할인율 역수 `EXPAND_PAYBACK_DAYS`)) · 사 온 칼 · 노획한 칼도 든 청동으로 센다.
//   정본 함수를 아이 프로세스에서 부른다(손잡이는 모듈 머리에서 읽히므로 팔마다 아이 하나). 미끼는 한 자리만 바꾼 사본 — 정한 단언이 빨강이어야 한다(바꿀 자리 정확히 1곳).
//   단언(팔 on = 묶음 + T1449 값 · 사 모으는 문 + `T1532_CAST_SOLD=1` · 팔 wab = 같은 판에서 T1532 만 끔):
//     S1 못 판 칼을 쥔 날이 있는데 한 자루도 못 넘겼으면 값 0 — 이웃 값표가 비싸도 수출 주조 문이 안 선다 · 하루 돌아도 안 붓는다(wab = 붓는다)
//     S2 못 판 칼이 쌓일수록 값이 준다 — U 0 · 5 · 20 · 80 에서 값 몫이 줄고 식(e^(−(U + 1) ÷ λ ÷ 365)) 그대로 · 수출 주조가 읽는 값 = 순수출가 × 그 몫
//     S3 계단 0 — U 를 0.25 씩 0 ~ 400 으로 올려도 이웃 두 점의 비가 늘 e^(−0.25 ÷ λ ÷ 365) · λ > 0 이면 400 자루에서도 값 > 0(뚝 멎지 않는다)
//     S4 끔 — 손잡이 끔(wab · '0' · 'true')은 마을에 T1532 칸을 하나도 안 만든다(못 판 칼을 쥔 마을을 사흘 돌려도) · 세 팔 곳간 · 칸이 같다
//     S5 사 온 칼 — 청동 몫 1 마을이 판 근접검 열이 청동 0 마을에 닿으면 하루 끝 그 마을 청동 근접검 ≈ 열(켬) · 끔 = 0(종전 — 석검으로 섞였다) · v2 훅 자리 여섯
//     S6 노획 칼 — war-core 무기 들임(`weaponGive` · 싸움 흐름 `warWeaponFlow`)이 진 마을 칸을 넘기면 이긴 마을 청동 근접검이 는다(켬) · 끔 = 0
//     S7 증거 0 — 못 판 칼을 쥔 날이 없으면 값 몫 1(종전 값 · 수출 주조 문이 wab 와 같다)
//     S8 팔리면 다시 — S1 마을이 한 자루라도 넘기면(λ > 0) 값 > 0 · 수출 주조 문이 다시 선다
//     S9 판 빠르기 = 무기 낱개 — 그날 판 무기(v2 훅이 부르는 `t1532Sold`)가 하루 끝에 그날 못 판 칼 몫 min(1, U) 만큼 누계에 든다(U ≥ 1 이면 판 낱개 그대로 ·
//        U 0.5 면 반 · U 0 이면 0 · 청동 몫 0.5 마을도 판 낱개를 청동 몫으로 깎지 않는다) · 오늘 판 칸은 하루 끝마다 0 ·
//        무기를 안 내놓은 날(수출 후보에 무기 없음 — 유보를 채우는 중)은 겪은 날이 아니다(쥔 날 · 판 누계 그대로) ·
//        그날 몫 = 들고 들어온 몫(어제 끝) — 곳간을 다 판 날(끝 몫 0)도 판 낱개가 그대로 든다
//     S10 내놓은 날 = v2 수출 후보 그 규칙(`t1532Offered` — 곳간 − 유보(전사 + 사냥꾼) × 1.3 · 문턱 = 유보 + 사람 × 0.1 을 넘은 날만) · 켬 세계에만 단다
//     G  새 수 0 — T1532 블록 코드에 0 · 1 밖의 수가 없다 · U 를 수와 견주는 줄이 없다(계단 0)
//     K  손잡이 — '1' 만 켬('true' · '0' = 끔)
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), ES = 'sim/economy-sim.js', V2 = 'sim/economy-sim-v2.js', WC = 'sim/war-core.js';
//   미끼: [파일, 바꿀 글자, 바꾼 글자, 빨강이어야 할 단언]
const BAITS = {
  keepcast: [ES, 'f: lam > 0 ? Math.exp(-W / EXPAND_PAYBACK_DAYS) : 0 };', 'f: lam > 0 ? Math.exp(-W / EXPAND_PAYBACK_DAYS) : 1 };', 'S1'],   // 안 팔리는데 계속 붓는 사본
  nostock: [ES, 'W = lam > 0 ? (U + 1) / lam : Infinity;', 'W = lam > 0 ? 1 / lam : Infinity;', 'S2'],   // 못 판 재고를 안 읽는 사본
  step: [ES, 'Math.exp(-W / EXPAND_PAYBACK_DAYS)', '(W > EXPAND_PAYBACK_DAYS ? 0 : 1)', 'S3'],   // 재고가 어느 수를 넘으면 뚝 멎는 사본(계단)
  offcell: [ES, '    if (T1532_CAST_SOLD) _t1532Held(v);', '    _t1532Held(v);', 'S4'],   // 끔에서 한 칸이라도 다른 사본
  import0: [ES, '    if (T1532_CAST_SOLD) _t1532Take(v);', '', 'S5'],   // 사 온 칼을 석검으로 섞는 사본(= 종전)
  loot0: [WC, '  if (_T1532 && loserE) _t1532LootIn(winnerE, loserE, gain);', '', 'S6'],   // 노획한 칼을 석검으로 섞는 사본(= 종전)
  bronzeonly: [ES, 'seller._t1532OutT = (seller._t1532OutT || 0) + q;', 'seller._t1532OutT = (seller._t1532OutT || 0) + q * _t1532F(seller);', 'S9'],   // 판 빠르기를 청동 몫으로만 세는 사본(진단의 그 함정)
  clockalways: [ES, "const off = v._world && typeof v._world.t1532OfferFn === 'function' ? v._world.t1532OfferFn(v) > 0 : false;", 'const off = true;', 'S9'],   // 안 내놓은 날도 겪은 날로 세는 사본(유보 밑에서 멈춘다)
  endshare: [ES, 'const m = v._t1532M || 0, out = v._t1532OutT || 0;', "const m = (v._world && typeof v._world.t1532OfferFn === 'function' && v._world.t1532OfferFn(v) > 0) ? Math.min(1, t1532Unsold(v)) : 0, out = v._t1532OutT || 0;", 'S9'],   // 그날 끝 몫으로 세는 사본(다 판 날이 빠진다)
};
const KNOBS = ['T1385_BRONZE_NOCAP', 'T1398_BRONZE_BAND', 'T1333_EXPORT_CAST', 'T1449_ARMORY_WORTH', 'T1449_ARMORY_BUY', 'T1449_ARMORY_SIZE', 'T1407_FOOD_FIRST', 'T1344_BRONZE_STOCK', 'T1532_CAST_SOLD'];
if (process.env.T1532_CHILD) {
  const [arm, mut] = process.env.T1532_CHILD.split(':');
  for (const k of KNOBS) delete process.env[k];
  process.env.ENABLE_VILLAGES = '0';
  if (arm !== 'off') { process.env.T1385_BRONZE_NOCAP = '1'; process.env.T1398_BRONZE_BAND = '1'; process.env.T1449_ARMORY_WORTH = '1'; process.env.T1449_ARMORY_BUY = '1'; }
  if (arm === 'on') process.env.T1532_CAST_SOLD = '1';
  if (arm === 'true') process.env.T1532_CAST_SOLD = 'true';
  if (arm === 'zero') process.env.T1532_CAST_SOLD = '0';
  if (mut) {
    const M = require('module'), old = M._extensions['.js'], [file, before, after] = BAITS[mut];
    M._extensions['.js'] = function (mod, name) {
      if (name === path.join(ROOT, file)) return mod._compile(fs.readFileSync(name, 'utf8').replace(before, after), name);
      return old(mod, name);
    };
  }
  const log = console.log; console.log = () => {};
  const E = require('../sim/economy-sim'), WarCore = require('../sim/war-core'), W2 = require('../sim/economy-sim-v2');
  const out = { knob: { sold: !!E.T1532_CAST_SOLD, band: !!E.T1398_BRONZE_BAND, buy: !!E.T1449_ARMORY_BUY } };
  //   마을 틀(T1449 하네스 꼴) — 곳간 넉넉 · 이웃이 칼을 사 주는 값(순수출가)은 판마다 준다 · 근접검 몫 1 · 청동 몫 q
  const mk = (n, o = {}) => {
    E.setSeed(1);
    const v = E.createVillage({ name: o.name || '팔림시험', initialPop: n, fertility: 1, stone: 2, wood: 1, ore: 0, size: 100 });
    Object.assign(v.storage, { copper: 100, tin: 100, weapon: 0, stone: 1000, food: 2000, wood: 1000, charcoal: 1000 }, o.storage || {});
    for (const r of E.OreGoods.ids) v.storage[r] = 0;
    v.storage.ore = 0; v._swordFrac = 1; v._t1344Q = o.q != null ? o.q : 0; v._t1344M = v.storage.weapon;
    if (o.sold != null) v._t1532Sold = o.sold;
    if (o.held != null) v._t1532Held = o.held;
    v._world = { day: 1, netExportFn: (_, r) => (r === 'weapon' ? (o.pw || 0) : 0), priceFn: () => ({ weapon: 1000 }), t1532OfferFn: () => (o.offer === false ? 0 : 1) };   // 무기를 내놓은 날(기본 참)
    const jobs = o.jobs || {};
    let i = 0; for (const n0 of v.npcs) n0.currentJob = 'farmer';
    for (const [j, k] of Object.entries(jobs)) for (let t = 0; t < k; t++) v.npcs[i++].currentJob = j;
    for (const k of Object.keys(v.counts)) v.counts[k] = 0;
    for (const p of v.npcs) v.counts[p.currentJob] = (v.counts[p.currentJob] || 0) + 1;
    return v;
  };
  const r6 = (x) => (x == null ? null : (Number.isFinite(+x) ? +(+x).toFixed(9) : String(x)));
  const sw = (v) => { const s = E.t1532SellWait ? E.t1532SellWait(v) : null; return s ? { U: r6(s.U), sold: r6(s.sold), held: r6(s.held), lam: r6(s.lam), W: r6(s.W), f: r6(s.f) } : null; };
  const ec = (v) => !!E._t1333ExportCast(v);
  const tick = (v) => {   // 하루 — 주조 훅이 본 몫 · 부은 청동
    const takes = []; v._world.onCast = (vv, m, amt) => { takes.push([+(m && m.take && m.take.tin || 0), +amt || 0, +(m && m.bronzeness || 0)]); };
    const made0 = v._bronzeWeaponMade || 0;
    E.tickVillage(v, 1);
    return { casts: takes.length, made: r6((v._bronzeWeaponMade || 0) - made0) };
  };
  const keys = (v) => Object.keys(v).filter((k) => /^_t1532/.test(k)).sort();
  //   S1 · S8 — 전사 둘 · 대장장이 하나 · 청동 근접검 열(못 판 칼 여덟) · 쥔 날 다섯 · 넘긴 것 0 · 이웃 값표 비쌈(1000)
  { const v = mk(12, { jobs: { smith: 1, warrior: 2 }, storage: { weapon: 10 }, q: 1, sold: 0, held: 5, pw: 1000 });
    out.S1 = { w: sw(v), ec: ec(v), pw: E.t1532Pw ? r6(E.t1532Pw(v)) : null, t: tick(v) }; }
  { const v = mk(12, { jobs: { smith: 1, warrior: 2 }, storage: { weapon: 10 }, q: 1, sold: 1, held: 5, pw: 1000 }); out.S8 = { w: sw(v), ec: ec(v) }; }
  //   S2 — λ = 1(넘긴 열 · 쥔 날 열) · U = 0 · 5 · 20 · 80(전사 둘 · 청동 근접검 2 + U)
  { out.S2 = [0, 5, 20, 80].map((U) => { const v = mk(12, { jobs: { smith: 1, warrior: 2 }, storage: { weapon: 2 + U }, q: 1, sold: 10, held: 10, pw: 1000 });
      return { U, w: sw(v), pw: E.t1532Pw ? r6(E.t1532Pw(v)) : null }; }); }
  //   S3 — 같은 마을 U 를 0.25 씩(곳간 무기만 바꾼다) · λ = 1
  { const v = mk(12, { jobs: { smith: 1, warrior: 2 }, storage: { weapon: 2 }, q: 1, sold: 10, held: 10, pw: 1000 }), F = [];
    for (let U = 0; U <= 400; U += 0.25) { v.storage.weapon = 2 + U; const s = E.t1532SellWait ? E.t1532SellWait(v) : null; F.push(s ? s.f : null); }
    out.S3 = { F, lam: 1 }; }
  //   S4 — 못 판 칼을 쥔 마을(전사 둘 · 청동 근접검 스물) 사흘 · 마을 칸 · 곳간
  { const v = mk(12, { jobs: { smith: 1, warrior: 2 }, storage: { weapon: 20 }, q: 1, pw: 1000 });
    for (let d = 1; d <= 3; d++) { v._world.day = d; E.tickVillage(v, d); }
    out.S4 = { keys: keys(v), held: r6(v._t1532Held), st: JSON.stringify(Object.keys(v.storage).sort().map((k) => [k, r6(v.storage[k])])), q: r6(v._t1344Q), bz: r6(E._t1344BronzeStock(v)) }; }
  //   S5 — 사 온 칼: 판 마을(청동 몫 1) → 받는 마을(청동 0 · 무기 0 · 대장장이 · 석공 0) 근접검 열 · 그날 하루
  { const seller = mk(12, { name: '판마을', storage: { weapon: 40 }, q: 1 }), buyer = mk(12, { name: '산마을', jobs: { warrior: 4 }, storage: { weapon: 0 }, q: 0 });
    buyer.storage.weapon += 10; if (E.t1532In) E.t1532In(buyer, 'weapon', 10, seller);
    E.tickVillage(buyer, 1);
    const V2S = fs.readFileSync(path.join(ROOT, V2), 'utf8');
    out.S5 = { bz: r6(E._t1344BronzeStock(buyer)), q: r6(buyer._t1344Q), keys: keys(buyer), sites: [(V2S.match(/v1\.t1532Moved\(/g) || []).length, (V2S.match(/v1\.t1532Sold\(/g) || []).length, (V2S.match(/v1\.t1532In\(/g) || []).length] }; }
  //   S6 — 노획: 진 마을(청동 몫 1 · 근접검 몫 1) → 이긴 마을(청동 0) — 들임 문 하나(`weaponGive`) · 싸움 흐름(`warWeaponFlow` — 전사 열 다 죽음)
  { const loser = mk(12, { name: '진마을', storage: { weapon: 30 }, q: 1 }), win1 = mk(12, { name: '이긴마을', jobs: { warrior: 4 }, q: 0 }), win2 = mk(12, { name: '이긴마을2', jobs: { warrior: 4 }, q: 0 });
    WarCore.weaponGive(win1, 0.9, 10, loser); E.tickVillage(win1, 1);
    const fl = WarCore.warWeaponFlow ? WarCore.warWeaponFlow(win2, loser, 10, 10, 0, 0.5, null) : null; E.tickVillage(win2, 1);
    out.S6 = { give: r6(E._t1344BronzeStock(win1)), flow: r6(E._t1344BronzeStock(win2)), gain: fl ? r6(fl.gain) : null }; }
  //   S9 — 하루 끝 셈: 못 판 칼 여덟(U ≥ 1) · 반 자루(U 0.5) · 0 마을이 오늘 무기 셋 · 넷 · 다섯을 판다(청동 몫 0.5 · 근접검 몫 1)
  { const sold = (W, q, out, offer, sellOut) => { const v = mk(12, { jobs: { warrior: 2 }, storage: { weapon: W }, q, offer });
      if (E._t1532Held) E._t1532Held(v);   // 어제 끝 — 들고 들어갈 몫을 적는다
      const U0 = r6(E.t1532Unsold ? E.t1532Unsold(v) : null);
      if (sellOut) v.storage.weapon -= sellOut;   // 오늘 곳간을 판다(끝 몫 0 이 되게)
      if (E.t1532Sold) E.t1532Sold(v, 'weapon', out); if (E.t1532Sold) E.t1532Sold(v, 'stone', 9);
      const k0 = keys(v); if (E._t1532Held) E._t1532Held(v); return { U: U0, Uend: r6(E.t1532Unsold ? E.t1532Unsold(v) : null), sold: r6(v._t1532Sold || 0), held: r6(v._t1532Held || 0), outT: r6(v._t1532OutT), k0 }; };
    out.S9 = { full: sold(20, 0.5, 3), half: sold(5, 0.5, 4), none: sold(2, 0.5, 5), idle: sold(20, 0.5, 6, false), sellout: sold(20, 0.5, 18, true, 18) }; }
  //   S10 — v2 수출 후보 그 규칙: 열두 사람 · 전사 둘(유보 2.6 · 문턱 3.8) · 무기 열 = 7.4 내놓음 · 무기 셋 = 0 · 켬 세계에만 단다
  { const v = mk(12, { jobs: { warrior: 2 }, storage: { weapon: 10 } }), u = mk(12, { jobs: { warrior: 2 }, storage: { weapon: 3 } });
    const w = W2.createWorldV2({ seed: 42, villageCount: 2 });
    out.S10 = { hi: W2.t1532Offered ? r6(W2.t1532Offered(v)) : null, lo: W2.t1532Offered ? r6(W2.t1532Offered(u)) : null, fn: typeof w.t1532OfferFn === 'function', fn2: typeof W2.attachWorldFnsV2({}).t1532OfferFn === 'function' }; }
  //   S7 — 증거 0(쥔 날 0) · 못 판 칼 여덟
  { const v = mk(12, { jobs: { smith: 1, warrior: 2 }, storage: { weapon: 10 }, q: 1, pw: 1000 }); out.S7 = { w: sw(v), ec: ec(v), pw: E.t1532Pw ? r6(E.t1532Pw(v)) : null }; }
  console.log = log; process.stdout.write(JSON.stringify(out)); process.exit(0);
}
function child(arm, mut = '') {
  const p = spawnSync(process.execPath, [__filename], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, T1532_CHILD: arm + ':' + mut } });
  if (p.status !== 0) return { crash: (p.stderr || '') + (p.stdout || '').slice(0, 400) };
  try { return JSON.parse(p.stdout); } catch (e) { return { crash: 'json ' + p.stdout.slice(0, 300) }; }
}
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
//   켬 팔(on) 단언 — id → 참이어야 한다(wab = 같은 판 T1532 끔 · zero · truth = 손잡이 글자)
function checks(on, wab, zero, truth) {
  const R = {};
  const ok = (id, x) => { R[id] = !!x; };
  ok('S1', on.S1 && on.S1.w && on.S1.w.U === 8 && on.S1.w.sold === 0 && on.S1.w.held === 5 && on.S1.w.f === 0 && on.S1.pw === 0 && on.S1.ec === false && on.S1.t.casts === 0 && on.S1.t.made === 0 &&
    wab.S1 && wab.S1.ec === true && wab.S1.t.casts >= 1 && wab.S1.t.made > 0);
  const f2 = on.S2 && on.S2.map((x) => x.w && x.w.f);
  ok('S2', on.S2 && on.S2.every((x, i) => x.w && x.w.U === x.U && x.w.lam === 1 && near(x.w.f, Math.exp(-(x.U + 1) / 365)) && near(x.pw, 1000 * x.w.f) && (i === 0 || f2[i] < f2[i - 1])));
  const F = on.S3 && on.S3.F, q = Math.exp(-0.25 / 365);
  ok('S3', F && F.length === 1601 && F.every((f, i) => f > 0 && (i === 0 || near(f / F[i - 1], q))));
  ok('S4', wab.S4 && wab.S4.keys.length === 0 && zero.S4 && zero.S4.keys.length === 0 && truth.S4 && truth.S4.keys.length === 0 &&
    wab.S4.st === zero.S4.st && wab.S4.st === truth.S4.st && wab.S4.q === zero.S4.q && wab.S4.bz === truth.S4.bz && on.S4 && on.S4.held > 0);
  ok('S5', on.S5 && on.S5.bz > 9.9 && on.S5.bz <= 10 + 1e-9 && on.S5.keys.every((k) => ['_t1532Held', '_t1532Sold', '_t1532OutT', '_t1532M', '_t1532SwIn', '_t1532BzIn'].includes(k)) &&
    wab.S5 && wab.S5.bz === 0 && wab.S5.keys.length === 0 && JSON.stringify(on.S5.sites) === '[3,2,1]');
  ok('S6', on.S6 && on.S6.give > 9.9 && on.S6.gain > 0 && on.S6.flow > 0.99 * on.S6.gain && wab.S6 && wab.S6.give === 0 && wab.S6.flow === 0);
  ok('S7', on.S7 && on.S7.w && on.S7.w.held === 0 && on.S7.w.f === 1 && on.S7.pw === 1000 && on.S7.ec === wab.S7.ec && on.S7.ec === true);
  ok('S8', on.S8 && on.S8.w && on.S8.w.lam > 0 && on.S8.w.f > 0 && on.S8.ec === true);
  const s9 = on.S9;
  ok('S9', s9 && s9.full.U === 8 && s9.full.held === 1 && s9.full.sold === 3 && s9.full.outT === 0 && s9.half.U === 0.5 && s9.half.held === 0.5 && s9.half.sold === 2 && s9.half.outT === 0 &&
    s9.none.U === 0 && s9.none.held === 0 && s9.none.sold === 0 && s9.none.outT === 0 && s9.idle.U === 8 && s9.idle.held === 0 && s9.idle.sold === 0 && s9.idle.outT === 0 &&
    s9.sellout.U === 8 && s9.sellout.Uend === 0 && s9.sellout.held === 1 && s9.sellout.sold === 18);
  ok('S10', on.S10 && near(on.S10.hi, 10 - 2.6) && on.S10.lo === 0 && on.S10.fn === true && on.S10.fn2 === true && wab.S10 && wab.S10.fn === false && wab.S10.fn2 === false);
  return R;
}
let pass = 0, fail = 0;
function ok(x, msg, detail) { console.log(`${x ? '✓' : '✗'} ${msg}${detail == null ? '' : ' ' + JSON.stringify(detail).slice(0, 400)}`); x ? pass++ : fail++; }
try {
  const on = child('on'), wab = child('wab'), off = child('off'), truth = child('true'), zero = child('zero');
  for (const [k, x] of Object.entries({ on, wab, off, truth, zero })) if (x.crash) throw Error(k + ' 아이 판 죽음: ' + x.crash.slice(0, 600));
  ok(on.knob.sold && !wab.knob.sold && !off.knob.sold && !truth.knob.sold && !zero.knob.sold && on.knob.band && on.knob.buy, "K 손잡이 — '1' 만 켬", { on: on.knob, truth: truth.knob, zero: zero.knob });
  const R = checks(on, wab, zero, truth);
  const DESC = { S1: '못 판 칼만 쥔 마을 — 값 0 · 안 붓는다(wab = 붓는다)', S2: '못 판 칼이 쌓일수록 값이 준다(식 그대로)', S3: '계단 0 — 이웃 두 점의 비가 늘 같다 · 400 자루도 값 > 0',
    S4: '끔 — T1532 칸 0 · 곳간 같음', S5: '사 온 칼도 든 청동으로(켬) · 끔 = 석검 · v2 훅 자리 여섯', S6: '노획 칼도 든 청동으로(켬) · 끔 = 석검', S7: '증거 0 = 종전 값', S8: '팔리면 다시 붓는다',
    S9: '판 빠르기 = 무기 낱개 × 그날 못 판 칼 몫 · 안 내놓은 날은 안 센다', S10: '내놓은 날 = v2 수출 후보 그 규칙 · 켬 세계에만' };
  for (const [k, x] of Object.entries(R)) ok(x, `${k} ${DESC[k]}`, x ? undefined : { on: on[k], wab: wab[k], zero: zero[k] });
  ok(off.S1 && off.S1.t && off.S4 && off.S4.keys.length === 0, '끔(묶음 밖) — T1532 칸 0', off.S4 && off.S4.keys);
  //   글자 — 새 수 0 · 계단 0: T1532 블록 코드(주석 뺌)에 0 · 1 밖의 수가 없다 · U 를 수와 견주는 줄이 없다
  const SRC = fs.readFileSync(path.join(ROOT, ES), 'utf8');
  const i0 = SRC.indexOf('// ★★★[T1532 2026-11-30'), i1 = SRC.indexOf('function derivedInputTarget(v, r)'), blk = i0 >= 0 && i1 > i0 ? SRC.slice(i0, i1) : '';
  const code = blk.split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\/\/.*$/, '').replace(/'[^']*'/g, "''")).join('\n');
  const nums = (code.match(/(?<![\w.$])\d+(?:\.\d+)?(?![\w])/g) || []).filter((x) => x !== '0' && x !== '1');
  ok(blk.length > 0 && nums.length === 0 && !/\bU\s*[<>]=?\s*(?!0\b)[\w.]/.test(code), 'G 새 수 0 · 계단 0 — T1532 블록에 0 · 1 밖의 수 · U 문턱이 없다', { blk: blk.length, nums });
  function bait(mut) {
    const [file, before, , key] = BAITS[mut];
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8'), n = src.split(before).length - 1;
    if (n !== 1) return { good: false, sites: n, why: '바꿀 자리 ' + n };
    const q = { on: child('on', mut), wab: child('wab', mut), zero: child('zero', mut), truth: child('true', mut) };
    const dead = Object.entries(q).filter(([, x]) => x.crash);
    if (dead.length) return { good: false, sites: n, why: '아이 판 죽음 ' + dead[0][0] + ' ' + dead[0][1].crash.slice(0, 200) };
    const r = checks(q.on, q.wab, q.zero, q.truth);
    const red = Object.keys(r).filter((k) => !r[k]);
    return { good: r[key] === false, sites: n, why: '빨강 ' + JSON.stringify(red) + ' · 정한 ' + key };
  }
  let nb = 0, b;
  b = bait('keepcast'); ok(b.good, '미끼 keepcast — 안 팔리는데 계속 붓는 사본 → S1 빨강 · 바꾼 자리 ' + b.sites, b.why); nb += b.good ? 1 : 0;
  b = bait('nostock'); ok(b.good, '미끼 nostock — 못 판 재고를 안 읽는 사본 → S2 빨강 · 바꾼 자리 ' + b.sites, b.why); nb += b.good ? 1 : 0;
  b = bait('step'); ok(b.good, '미끼 step — 재고가 어느 수를 넘으면 뚝 멎는 사본(계단) → S3 빨강 · 바꾼 자리 ' + b.sites, b.why); nb += b.good ? 1 : 0;
  b = bait('offcell'); ok(b.good, '미끼 offcell — 끔에서 한 칸이라도 다른 사본 → S4 빨강 · 바꾼 자리 ' + b.sites, b.why); nb += b.good ? 1 : 0;
  b = bait('import0'); ok(b.good, '미끼 import0 — 사 온 칼을 석검으로 섞는 사본(= 종전) → S5 빨강 · 바꾼 자리 ' + b.sites, b.why); nb += b.good ? 1 : 0;
  b = bait('loot0'); ok(b.good, '미끼 loot0 — 노획한 칼을 석검으로 섞는 사본(= 종전) → S6 빨강 · 바꾼 자리 ' + b.sites, b.why); nb += b.good ? 1 : 0;
  b = bait('bronzeonly'); ok(b.good, '미끼 bronzeonly — 판 빠르기를 청동 몫으로만 세는 사본(진단의 함정) → S9 빨강 · 바꾼 자리 ' + b.sites, b.why); nb += b.good ? 1 : 0;
  b = bait('clockalways'); ok(b.good, '미끼 clockalways — 안 내놓은 날도 겪은 날로 세는 사본(유보 밑에서 멈춘다) → S9 빨강 · 바꾼 자리 ' + b.sites, b.why); nb += b.good ? 1 : 0;
  b = bait('endshare'); ok(b.good, '미끼 endshare — 그날 끝 몫으로 세는 사본(곳간을 다 판 날이 빠진다) → S9 빨강 · 바꾼 자리 ' + b.sites, b.why); nb += b.good ? 1 : 0;
  if (nb !== Object.keys(BAITS).length) ok(false, `미끼 표(${Object.keys(BAITS).length})와 빨강이 선 미끼(${nb}) 수가 다르다`);
  console.log(`미끼 ${nb}/${Object.keys(BAITS).length}`);
} catch (e) { ok(false, '실행 오류', String(e && e.stack || e).slice(0, 800)); }
console.log(`T1532 ${pass}/${pass + fail} ${fail ? 'FAIL' : 'PASS'} · 미끼 ${Object.keys(BAITS).length}`);
process.exitCode = fail ? 1 : 0;
