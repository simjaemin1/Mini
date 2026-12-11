#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2   ← 미끼 둘(지금 값을 바로 읽는 사본 · 소식을 나이와 상관없이 덮는 사본) — 사본마다 바꾼 자리 1곳
// === scripts/test-t1625-known-world.js — 마을은 제가 들은 것만 안다 `T1625_KNOWN_WORLD`(끔 기본 · 켬 안 팔 `=1` ㉮ · `=2` ㉯) =========
//
// ★왜 [T1625 · ★재민 판정 112 "캐러밴이 오가면, 해당 마을끼리 즉시 정보교환. 그렇지 않아도 천천히 거리비례 소문 전파."]
//   [T1626 덧붙임 하나(PM 고침)] 소식은 실제로 마을 사이를 오간 사람만 나른다 — 종전 "거리 ÷ 소문 하루 걸음" 소문은 두 팔 다 뺐다.
//   ㉮(`=1`) 배경 소문 0 — 접점(캐러밴 · 원정 · 조공)마다 아는 것 전부를 합친다(마을마다 더 새 것 · 나이 그대로).
//   ㉯(`=2`) ㉮ + 이웃 사슬 — 반경 R(모든 마을이 이어지는 가장 작은 반경 · 지도에서 셈) 안 이웃끼리 한 고리에 하루.
//
// ★★이 하네스가 지키는 것(아이 프로세스 — 손잡이는 적재 때 읽는다 · 날짜 · 벽시계 0)
//   ⓐ 끔(빈 값 · `3` 같은 밖의 값): 손잡이 거짓 · 장부 · 캐러밴 칸 · v1 훅 · 전쟁 문(`_t1625C`)이 안 선다 · 번들에 손잡이가 실리고 랩 인라인 = 번들
//   ⓑ 캐러밴(㉮): 닿은 틱에 도착 마을이 떠난 날 소식 + 떠난 마을이 알던 제3 마을 소식을 알고 · 돌아온 틱에 떠난 마을이 도착 마을이 알던 것 전부를 안다
//   ⓒ 소문 0(㉮): 접점 없는 판은 30날 뒤에도 모든 쌍이 날 0 소식뿐 · 읽는 자리(`_worldStockOf`)는 들은 것만 센다
//   ⓓ 사슬(㉯): 접점 없는 판에서 아는 나이 = 사슬 고리 수(한 고리 하루) · 사슬 지연 ≥ 걷는 지연(소문이 걷는 사람보다 빠른 쌍 0) ·
//      반경 = 모든 마을이 이어지는 가장 작은 반경(R 에서 이어지고 · R 조금 아래에서는 끊긴다) · 사슬이 끊긴 마을(섬)은 접점 없이는 영영 모른다
//   ⓔ 합친 소식의 나이는 줄지 않는다 — 합침 하나(늙은 소식이 새 소식을 못 덮는다) · 두 팔 60날 판 날마다 모든 쌍
//   ⓕ 캐러밴이 길에서 죽으면(약탈 문이 상인을 죽인다) 소식이 안 닿는다 — 안 죽는 판은 닿는다(같은 세계)
//   ⓖ 껐다 켜기(장부를 들고 나가 다시 들임) 뒤 끝 지문 = 안 끈 판(두 팔) · 결정론 · 켬은 세계를 바꾼다
//   ⓗ 전쟁 층 문: 원정 · 조공이 부르는 `_t1625C`(carry · hand)가 같은 합침이다
//   미끼 둘(하네스 안): ① `_worldStockOf` 의 켬 줄을 뺀 사본(= 지금 값을 바로 읽는다) ⇒ ⓒ 읽는 자리 빨강 ② 합침이 나이와 상관없이 덮는 사본 ⇒ ⓔ 빨강
//
// 실행: node scripts/test-t1625-known-world.js
'use strict';
const LB = require('./lib-bait');
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const V2_PATH = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const SRC = fs.readFileSync(V2_PATH, 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra !== undefined && extra !== '' ? `  ${extra}` : '')); };

const WS_LINE = "  if (T1625_KNOWN_WORLD && _t1625Ready(w)) { const S = _t1625Sum(w, v, true); return { stock: S.stock[r] || 0, pop: Math.max(1, S.pop) }; }";
const MERGE_EXPR = 'if (!o || s.day > o.day) { r.set(b, s); n++; }';

// 아이 — scen 하나를 돌려 JSON 한 줄을 낸다. mutate = [앵커, 바꿀 글자](미끼 — 디스크 무변)
function child(scen, env, mutate) {
  const code = `
    process.env.ENABLE_VILLAGES = '0';
    const fs = require('fs'), Module = require('module');
    const MUT = ${JSON.stringify(mutate || null)};
    if (MUT) { const _l = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
      if (f === ${JSON.stringify(V2_PATH)}) { const c = fs.readFileSync(f, 'utf8'); if (!c.includes(MUT[0])) throw new Error('MUT_MISS'); m._compile(c.replace(MUT[0], MUT[1]), f); return; }
      return _l(m, f); }; }
    const l = console.log; console.log = () => {};
    const v1 = require(${JSON.stringify(path.join(ROOT, 'sim', 'economy-sim'))}), v2 = require(${JSON.stringify(V2_PATH)});
    const SCEN = ${JSON.stringify(scen)};
    const out = { knob: v2.T1625_KNOWN_WORLD, arm: v2.T1625_ARM };
    const sp = v2.rumorDaySpeed();
    const mk = (seed) => v2.createWorldV2({ seed, villageCount: 12 });
    const tick = (W, n) => { for (let i = 0; i < n; i++) v2.tickWorldV2(W); };
    // 먼 길 — 마을 i ↔ j = (|i−j| + 1) × 40 걷는 날(교역 거리 밖 = 캐러밴 0) · island 면 마을 6 은 모든 길이 막힌 섬
    const far = (W, island) => { const n = W.villages.length, M = [];
      for (let i = 0; i < n; i++) { M.push([]); for (let j = 0; j < n; j++) M[i].push(i === j ? 0 : (Math.abs(i - j) + 1) * 40 * sp); }
      if (island) for (let j = 0; j < n; j++) if (j !== 6) { M[6][j] = M[j][6] = Infinity; } v1.setDistMatrix(W, M); return M; };
    const know = (W, a, b) => { const d = v2._t1625Desc(W, a, b); return d ? d.tau : null; };
    const carSum = (W) => { const S = (W._t1625 && W._t1625.stat) || {}; return (S.caravan_arrive || 0) + (S.caravan_home || 0); };
    // 사슬 고리 수(BFS · 장부의 이웃 표)
    const hops = (W) => { const nb = W._t1625.nb, H = new Map(); for (const s of nb.keys()) { const d = new Map([[s, 0]]), q = [s]; while (q.length) { const u = q.shift(); for (const x of nb.get(u)) if (!d.has(x)) { d.set(x, d.get(u) + 1); q.push(x); } } H.set(s, d); } return H; };
    const fp = (W) => { let s = 0, k = 0; for (const v of W.villages) { s += v.npcs.length * 7; for (const r in v.storage) s += (v.storage[r] || 0) * ((++k % 13) + 1); }
      const L = W._t1625; let ks = 0; if (L) for (const a of W.villages) { const S = v2._t1625Sum(W, a, true); ks += S.pop; for (const r in S.stock) ks += S.stock[r]; }
      return [W.day, s.toFixed(4), ks.toFixed(4), W._caravanIdCounter || 0].join('|'); };
    if (SCEN === 'off') {
      const W = mk(7); tick(W, 40);
      out.ledger = !!W._t1625; out.hook = typeof W._t1625Ws; out.war = typeof W._t1625C;
      out.carFields = 0; for (const c of W.caravans || []) for (const k in c) if (k.startsWith('_t1625')) out.carFields++;
      out.caravans = W._caravanIdCounter || 0;
    }
    if (SCEN === 'caravan') {
      const W = mk(7); far(W, false); tick(W, 3);
      const A = W.villages[0], B = W.villages[5], C = W.villages[9], E = W.villages[11];
      const L = W._t1625, tC = W.day;
      v2._t1625Merge(L, A.name, new Map([[C.name, L.today.get(C.name)]]), 'test');   // A 가 C 의 오늘 소식을 들었다(제3 마을)
      v2._t1625Merge(L, B.name, new Map([[E.name, L.today.get(E.name)]]), 'test');   // B 가 E 의 오늘 소식을 들었다
      tick(W, 2); const t0 = W.day; const c = Object.assign({ from: A, to: B }, v2._t1625Depart(W, A));
      out.hasSnap = !!c._t1625S;
      tick(W, 2); out.bA0 = know(W, B, A); out.bC0 = know(W, B, C); out.tArr = W.day;
      v2._t1625Arrive(W, c); out.bA1 = know(W, B, A); out.bC1 = know(W, B, C); out.aB_atArr = know(W, A, B); out.aE_atArr = know(W, A, E);
      tick(W, 2); out.aB0 = know(W, A, B); out.aE0 = know(W, A, E);
      v2._t1625Home(W, c); out.aB1 = know(W, A, B); out.aE1 = know(W, A, E);
      Object.assign(out, { t0, tC, day0: L.day0, car: carSum(W) });
    }
    if (SCEN === 'quiet') {   // ㉮ 접점 없는 판 + 읽는 자리
      const W = mk(7); far(W, false); tick(W, 3);
      const A = W.villages[0], B = W.villages[4], L = W._t1625;
      B.storage.jade = (B.storage.jade || 0) + 1e6; tick(W, 1); const tM = W.day;   // 표지 — 오늘 머리 스냅에 실렸다
      out.ws0 = v2._worldStockOf(A, 'jade').stock; out.sum0 = v2._t1625Sum(W, A, true).stock.jade || 0;
      tick(W, 30);
      let fresh = 0, n = 0; for (const a of W.villages) for (const b of W.villages) if (a !== b) { n++; if (know(W, a, b) !== L.day0) fresh++; }
      out.fresh = fresh; out.pairs = n; out.car = carSum(W); out.stat = L.stat; out.dayLate = W.day; out.day0 = L.day0;
      v2._t1625Merge(L, A.name, new Map([[B.name, (() => { const s = Object.assign({}, L.today.get(B.name)); s.day = tM; s.storage = Object.assign({}, s.storage, { jade: 1e6 }); return s; })()]]), 'test');
      out.ws1 = v2._worldStockOf(A, 'jade').stock; out.sum1 = v2._t1625Sum(W, A, true).stock.jade || 0;
    }
    if (SCEN === 'chain') {   // ㉯ 접점 없는 판 — 나이 = 고리 수 · 섬은 영영 모름
      const W = mk(7); far(W, true); tick(W, 40);
      const L = W._t1625, H = hops(W); let bad = 0, n = 0, unreach = 0, islandFresh = 0, maxH = 0; const iso = W.villages[6].name;
      for (const a of W.villages) for (const b of W.villages) { if (a === b) continue; const h = H.get(a.name).get(b.name), t = know(W, a, b);
        if (a.name === iso || b.name === iso) { if (h != null) unreach--; unreach++; if (t !== L.day0) islandFresh++; continue; }
        n++; if (h == null) { bad++; continue; } if (h > maxH) maxH = h; if (W.day - t !== h) bad++; }
      out.R = L.R; out.bad = bad; out.n = n; out.unreach = unreach; out.islandFresh = islandFresh; out.maxH = maxH; out.car = carSum(W); out.isoNb = L.nb.get(iso).length;
    }
    if (SCEN === 'walk') {   // ㉯ 제 지도(행렬 없음 = 곧은 거리) — 사슬 지연 ≥ 걷는 지연 · 반경이 가장 작은 이음 반경인가
      const W = v2.createWorldV2({ seed: 3, villageCount: 20 }); tick(W, 2);
      const L = W._t1625, H = hops(W), V = W.villages.filter((v) => !v._xz);
      let faster = 0, n = 0, unreach = 0, worst = Infinity;
      for (const a of V) for (const b of V) { if (a === b) continue; n++; const h = H.get(a.name).get(b.name); if (h == null) { unreach++; continue; }
        const walk = v1.villageDist(a, b) / sp; if (h < walk) faster++; if (h - walk < worst) worst = h - walk; }
      //   반경을 조금 줄이면 끊겨야 한다(가장 작은 이음 반경)
      const R = L.R; L.R = R * (1 - 1e-6); L.nb = null; L.nbN = 0; W._t1625.nb = null;
      const vs = V; const D = 2 * L.R; const adj = new Map(vs.map((v) => [v.name, []]));
      for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (Math.hypot(vs[i].coord.x - vs[j].coord.x, vs[i].coord.y - vs[j].coord.y) <= D) { adj.get(vs[i].name).push(vs[j].name); adj.get(vs[j].name).push(vs[i].name); }
      const seen = new Set([vs[0].name]), q = [vs[0].name]; while (q.length) { const u = q.shift(); for (const x of adj.get(u)) if (!seen.has(x)) { seen.add(x); q.push(x); } }
      Object.assign(out, { R, faster, n, unreach, worst, cutBelow: seen.size < vs.length, R0: v2.t1625ChainRadius(W) });
    }
    if (SCEN === 'mono') {   // 합침 하나 + 두 팔 60날 판 날마다 모든 쌍
      const W = mk(7); tick(W, 3); const L = W._t1625, A = W.villages[0], B = W.villages[1];
      const s10 = Object.assign({}, L.today.get(B.name), { day: W.day + 10 }), s5 = Object.assign({}, s10, { day: W.day + 5 });
      v2._t1625Merge(L, A.name, new Map([[B.name, s10]]), 'test'); v2._t1625Merge(L, A.name, new Map([[B.name, s5]]), 'test');
      out.unit = L.know.get(A.name).get(B.name).day - W.day;
      const W2 = mk(5); let prev = null, dec = 0, days = 0, learned = 0;
      for (let i = 0; i < 60; i++) { tick(W2, 1); const K = W2._t1625.know, cur = new Map();
        for (const [a, r] of K) for (const [b, sn] of r) { const k = a + '|' + b; cur.set(k, sn.day); if (prev && prev.has(k)) { if (sn.day < prev.get(k)) dec++; else if (sn.day > prev.get(k)) learned++; } }
        prev = cur; days++; }
      Object.assign(out, { dec, days, learned });
    }
    if (SCEN === 'deadOrAlive') {
      const res = {};
      for (const kill of [false, true]) { const W = mk(7);
        if (kill) { W.banditGang = () => ({ n: 3 }); W.raidFight = () => ({ banditsKilled: 0, escKilled: 0, repel: false, traderDead: true }); }
        tick(W, 60); let raided = 0; for (const v of W.villages) raided += (v.tradeStats && v.tradeStats.caravansRaided) || 0;
        res[kill ? 'kill' : 'live'] = { car: carSum(W), departed: W._caravanIdCounter || 0, raided }; }
      out.res = res;
    }
    if (SCEN === 'war') {   // 전쟁 층 문 — 원정군이 든 표를 맞은 마을이 합친다 · 조공은 서로 나눈다
      const W = mk(7); far(W, false); tick(W, 3); const L = W._t1625, K = W._t1625C, A = W.villages[0], B = W.villages[3], C = W.villages[8];
      const tC = W.day; v2._t1625Merge(L, A.name, new Map([[C.name, L.today.get(C.name)]]), 'test'); tick(W, 2);
      const T = K.carry(A); const b0 = know(W, B, C), ba0 = know(W, B, A); K.hand(B, T, 'war');
      Object.assign(out, { b0, ba0, b1: know(W, B, C), ba1: know(W, B, A), tC, day0: L.day0, tA: W.day, war: L.stat.war || 0, keys: Object.keys(K).sort().join(',') });
    }
    if (SCEN === 'restart') {
      const Wa = mk(11); tick(Wa, 40); out.a = fp(Wa);
      const Wb = mk(11); tick(Wb, 30); const X = JSON.parse(JSON.stringify(v2.t1625Export(Wb))); delete Wb._t1625; v2.t1625Import(Wb, X); tick(Wb, 10); out.b = fp(Wb);
    }
    if (SCEN === 'det') { const W = mk(13); tick(W, 50); out.fp = fp(W); }
    console.log = l; console.log('@@' + JSON.stringify(out));`;
  try {
    const o = execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: Object.assign({}, process.env, env), encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
    const ln = o.split('\n').find((x) => x.startsWith('@@'));
    return ln ? JSON.parse(ln.slice(2)) : { err: 'no-out' };
  } catch (e) { return { err: String((e.stderr || e.message || '')).split('\n').slice(0, 3).join(' / ') }; }
}
const A1 = { T1625_KNOWN_WORLD: '1' }, A2 = { T1625_KNOWN_WORLD: '2' };
const OFF = { T1625_KNOWN_WORLD: '0' };   // ★[T2095] 켬 기본 — 끔 팔은 '0'(미설정 = ㉯ 2)

// 판정 — 미끼도 같은 판정을 탄다
const quietVerdict = (R) => ({ quiet: !!R && !R.err && R.fresh === 0 && R.car === 0 && R.dayLate > R.day0 + 30,
  reader: !!R && !R.err && R.ws0 < 1e5 && Math.abs(R.ws0 - R.sum0) <= 1e-6 * Math.max(1, R.sum0) && R.ws1 > 9e5 && Math.abs(R.ws1 - R.sum1) <= 1e-6 * Math.max(1, R.sum1) });
const monoVerdict = (R) => !!R && !R.err && R.unit === 10 && R.dec === 0 && R.days === 60 && R.learned > 0;

console.log('[T1625 · T1626] 마을은 제가 들은 것만 안다 — 아는 것 장부 · 팔 둘(㉮ 접점만 · ㉯ + 이웃 사슬)');
// ⓐ 끔
{
  const R = child('off', OFF), R3 = child('off', { T1625_KNOWN_WORLD: '3' }), RU = child('off', { T1625_KNOWN_WORLD: '' });
  ok(!R.err && R.knob === false && R.arm === 0 && R.ledger === false && R.hook === 'undefined' && R.war === 'undefined' && R.carFields === 0 && R.caravans > 0, 'ⓐ 끔(`=0` · 되돌림): 손잡이 거짓 · 장부 0 · v1 훅 0 · 전쟁 문 0 · 캐러밴 칸 0(캐러밴은 떴다)', JSON.stringify(R));
  ok(!RU.err && RU.knob === true && RU.arm === 2 && RU.ledger === true, 'ⓐ [T2095] 미설정(빈 값) = 켬 ㉯ 2(켬 기본)', JSON.stringify(RU));
  ok(!R3.err && R3.knob === true && R3.arm === 2 && R3.ledger === true, 'ⓐ 밖의 값(`3`)도 ㉯ 2(T2095 — `=0` · `=1` 만 따로)', JSON.stringify(R3));
  const B = fs.readFileSync(path.join(ROOT, 'sim', 'economy-engine.browser.js'), 'utf8');
  ok(B.includes("return e === '0' ? 0 : e === '1' ? 1 : 2;") && B.includes(WS_LINE.trim()), 'ⓐ 번들에 손잡이 · 읽는 줄이 실렸다(빈 env = 켬 ㉯ · T2095)');
  let inl = true; try { execFileSync(process.execPath, [path.join(ROOT, 'sim', 'inline-engine.js'), '--check', path.join(ROOT, 'lab', '마을실험실.html'), path.join(ROOT, 'lab', '전쟁실험실.html')], { stdio: 'ignore' }); } catch (e) { inl = false; }
  ok(inl, 'ⓐ 랩 두 벌 인라인 = 번들(inline-engine --check)');
}
// ⓑ 캐러밴 — 아는 것 전부를 나른다
{
  const R = child('caravan', A1);
  ok(!R.err && R.arm === 1 && R.hasSnap && R.bA0 === R.day0 && R.bA1 === R.t0 && R.bC0 === R.day0 && R.bC1 === R.tC, 'ⓑ 닿은 틱: 도착 마을이 떠난 날(t0) 소식 + 떠난 마을이 알던 제3 마을(C) 소식을 안다(나이 그대로 — C 는 들은 날 tC) · 그 전엔 날 0', JSON.stringify(R));
  ok(!R.err && R.aB_atArr === R.day0 && R.aB0 === R.day0 && R.aE0 === R.day0 && R.aB1 === R.tArr && R.aE1 === R.tC, 'ⓑ 돌아온 틱: 떠난 마을이 닿은 날 소식 + 도착 마을이 알던 제3 마을(E) 소식을 안다 · 돌아오기 전엔 모른다', JSON.stringify({ tArr: R.tArr, aB0: R.aB0, aB1: R.aB1, aE0: R.aE0, aE1: R.aE1 }));
}
// ⓒ ㉮ 소문 0 · 읽는 자리
let QV;
{
  const R = child('quiet', A1); QV = quietVerdict(R);
  ok(QV.quiet, 'ⓒ ㉮ 소문 0 — 접점(캐러밴) 없는 판은 30날 뒤에도 모든 쌍이 날 0 소식뿐(거리 ÷ 걸음 소문이 없다)', JSON.stringify({ fresh: R.fresh, pairs: R.pairs, car: R.car, stat: R.stat, err: R.err }));
  ok(QV.reader, 'ⓒ 읽는 자리 — `_worldStockOf`(A, 옥) = A 가 아는 합 · 표지는 들은 뒤에만 든다', JSON.stringify({ ws0: R.ws0, ws1: R.ws1, sum1: R.sum1 }));
}
// ⓓ ㉯ 사슬
{
  const R = child('chain', A2);
  ok(!R.err && R.arm === 2 && R.R > 0 && R.car === 0 && R.n > 0 && R.bad === 0 && R.maxH >= 2, 'ⓓ ㉯ 접점 없는 판: 아는 나이 = 사슬 고리 수(한 고리 하루 · 모든 쌍)', JSON.stringify(R));
  ok(!R.err && R.isoNb === 0 && R.unreach === 22 && R.islandFresh === 0, 'ⓓ 사슬이 끊긴 마을(길이 다 막힌 섬)은 접점 없이 40날 — 날 0 소식뿐(그 마을이 아는 것 · 남이 아는 그 마을 둘 다)', JSON.stringify({ isoNb: R.isoNb, unreach: R.unreach, islandFresh: R.islandFresh }));
  const W = child('walk', A2);
  ok(!W.err && W.n > 0 && W.unreach === 0 && W.faster === 0, 'ⓓ 사슬 지연 ≥ 걷는 지연(길 거리 ÷ 몸 하루 걸음) — 소문이 걷는 사람보다 빠른 쌍 0', JSON.stringify({ n: W.n, faster: W.faster, worst: W.worst, err: W.err }));
  ok(!W.err && W.R > 0 && W.R === W.R0 && W.cutBelow, 'ⓓ 반경 = 모든 마을이 이어지는 가장 작은 반경(R 에서 다 이어지고 · R 조금 아래에서 끊긴다 · 지도에서 셈)', JSON.stringify({ R: W.R, R0: W.R0, cutBelow: W.cutBelow }));
}
// ⓔ 나이는 줄지 않는다
let MV;
{
  const R1 = child('mono', A1), R2 = child('mono', A2); MV = monoVerdict(R1) && monoVerdict(R2);
  ok(monoVerdict(R1), 'ⓔ ㉮ 합친 소식의 나이는 줄지 않는다 — 늙은 소식이 새 소식을 못 덮는다(합침 하나) · 60날 날마다 모든 쌍', JSON.stringify(R1));
  ok(monoVerdict(R2), 'ⓔ ㉯ 같음(사슬 + 캐러밴)', JSON.stringify(R2));
}
// ⓕ 죽은 캐러밴
{
  const R = child('deadOrAlive', A1), r = R.res || {};
  ok(!R.err && r.live && r.live.car > 0 && r.kill && r.kill.departed > 0 && r.kill.raided > 0 && r.kill.car === 0, 'ⓕ 길에서 죽은 캐러밴은 소식이 안 닿는다(죽이는 판 0) · 사는 판은 닿는다', JSON.stringify(r));
}
// ⓖ 껐다 켜기 · 결정론
for (const [nm, E] of [['㉮', A1], ['㉯', A2]]) {
  const R = child('restart', E);
  ok(!R.err && R.a && R.a === R.b, `ⓖ ${nm} 장부를 들고 나가 다시 들인 판 = 안 끈 판(40날 끝 지문)`, JSON.stringify(R));
}
{
  const D1 = child('det', A1), D2 = child('det', A1), D0 = child('det', OFF), D3 = child('det', A2);
  ok(!D1.err && D1.fp === D2.fp, 'ⓖ 결정론 — 같은 시드 두 번 같은 지문', D1.fp + ' / ' + D2.fp);
  ok(!D0.err && D0.fp !== D1.fp && D3.fp !== D1.fp, 'ⓖ 켬은 실제로 세계를 바꾼다(끔 ≠ ㉮ ≠ ㉯ 지문)', [D0.fp, D3.fp].join(' / '));
}
// ⓗ 전쟁 층 문
{
  const R = child('war', A1);
  ok(!R.err && R.keys === 'carry,hand' && R.b0 === R.day0 && R.ba0 === R.day0 && R.b1 === R.tC && R.ba1 === R.tA && R.war > 0, 'ⓗ 원정 · 조공 문(`_t1625C`) = 같은 합침 — 맞은 마을이 원정군이 든 제3 마을 소식 · 떠난 마을 소식을 안다', JSON.stringify(R));
  const WC = fs.readFileSync(path.join(ROOT, 'sim', 'war-core.js'), 'utf8');
  ok((WC.match(/_t1625Of\(/g) || []).length === 5, 'ⓗ 전쟁 층이 문을 부르는 자리 넷(선포 · 진 침 · 귀환 · 조공) + 정의 하나');
}
// 미끼 둘
{
  const b1 = LB.swap(SRC, WS_LINE, '');
  const R1 = child('quiet', A1, [WS_LINE, '']), V1 = quietVerdict(R1);
  ok(b1.n === 1 && !R1.err && V1.reader === false, '미끼 ① 지금 값을 바로 읽는 사본(`_worldStockOf` 켬 줄 뺌) ⇒ ⓒ 읽는 자리 빨강', `바꾼 자리 ${b1.n} · reader=${V1.reader}`);
  const MB = 'if (!o || s.day > -1) { r.set(b, s); n++; }';
  const b2 = LB.swap(SRC, MERGE_EXPR, MB);
  const R2 = child('mono', A1, [MERGE_EXPR, MB]);
  ok(b2.n === 1 && !R2.err && monoVerdict(R2) === false, '미끼 ② 합침이 나이와 상관없이 덮는 사본 ⇒ ⓔ 빨강', `바꾼 자리 ${b2.n} · unit=${R2.unit} dec=${R2.dec}`);
}
console.log(`\n${pass}/${pass + fail} 통과${fail ? ` · ✗ ${fail}` : ''}`);
process.exit(fail ? 1 : 0);
