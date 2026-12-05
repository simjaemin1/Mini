#!/usr/bin/env node
// @regress
// @bait 2   ← [T1659] 미끼 둘 — 하루 몫에서 왕복을 빼먹는 사본(villages.js 바꾼 자리 1곳 → ⓐ2 · ⓑ 빨강) · 고른 띠 대신 가장 가까운 띠에서만 빼는 사본(villages.js 바꾼 자리 1곳 → ⓑ · ⓔ 빨강)
// === scripts/test-t1659-fish-reach.js — 어부는 물가에 서서 하루에 다녀올 물 전체에서 잡는다(`T1610_FISH_BATCH=reach` · 끔 기본 · T1610 하네스 곁) ===
//   ⓐ1 물이 가까울수록 하루 몫이 크다(같은 물 · 물가만 멀어진다) · ⓐ2 먼 물은 왕복만큼 덜 — 재고가 조금 더 많은 먼 띠보다 가까운 띠를 먼저 쓴다
//   ⓑ 재고가 줄면 쓰는 물이 이어지게 넓어진다(30날 뒤 재고 모양이 거리에 따라 이어지고 · 쓴 가장 먼 띠 · 하루 kg 에 튀는 자리 0) · 아주 작은 입력 차 → 작은 출력 차
//   ⓒ 뭍으로 끊긴 물은 그 물가까지의 길만큼 멀다 — 작은 지도에서 띠를 전수(뭍 걸음 + 같은 물덩이 물가 점 전수 직선 · 계측/T1659 정의 C)와 견준다
//   ⓓ 어부가 둘이면 한 사람 몫이 준다(작은 못) · ⓔ 장부에서 뺀 kg = 곳간에 든 kg(가까운 물이 비어 먼 띠를 쓸 때) · ⓕ 플레이어가 같은 물가에서 보는 재고 = 일괄이 깎은 장부
//   ⓖ 끔 = 종전 바이트(T1610 하네스의 끔 워커 지문 · `'1'` 팔도 T1610 켬 워커 그대로) · ⓗ 장부를 다 훑지 않는다(가지치기)
//   날짜 · 벽시계 0 — 시계는 주입(`Date.now` 고정 · 날 번호는 인자).
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const SELF = __filename;

// 미끼 사본 자리(정확히 1곳씩) — 워커가 제품 글자를 바꿔 싣는다
const SITES = {
  noround: ['villages.js', 'return ew > 0 ? dayMs / (I.round + I.load * ew) * I.load * I.kgF : 0;', 'return ew > 0 ? dayMs / (I.load * ew) * I.load * I.kgF : 0;'],   // 미끼 ① 하루 몫에서 왕복을 뺀다
  nearest: ['villages.js', 'const took = d.t1659DrawKeys(_t1659Keys(G[best]),', 'const took = d.t1659DrawKeys(_t1659Keys(G[0]),'],   // 미끼 ② 고른 띠 대신 가장 가까운 띠에서만 뺀다
};

if (process.argv.includes('--worker')) {
  const mode = process.env.T1659_W_MODE || 'reach';
  const mut = process.env.T1659_MUT || '';
  process.env.ENABLE_VILLAGES = '0'; process.env.T312_FISH_ACT = '1';
  const NOW = 1e9; Date.now = () => NOW;
  const swapped = (f, txt) => { if (mut && SITES[mut][0] === f) { assert.strictEqual(txt.split(SITES[mut][1]).length - 1, 1, '미끼 자리가 정확히 1곳이어야 한다'); return txt.replace(SITES[mut][1], SITES[mut][2]); } return txt; };
  const Module = require('module'), orig = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, file) {
    for (const f of ['villages.js']) if (file === path.join(ROOT, 'server', f)) return m._compile(swapped(f, fs.readFileSync(file, 'utf8')), file);
    return orig(m, file);
  };
  const _log = console.log; console.log = () => {};
  const F = require(path.join(ROOT, 'server', 'fishing.js'));
  const E = require(path.join(ROOT, 'sim', 'economy-sim')), E2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
  const V = require(path.join(ROOT, 'server', 'villages')), state = V.__p3Bind({}).state;
  console.log = _log;
  const K = F.CFG.CELL_K, SZ = 32, DAY = 1440000, CX = 50, CY = 50;
  const out = [];
  const chk = (name, fn) => { try { fn(); out.push({ name, ok: true }); } catch (e) { out.push({ name, ok: false, msg: String(e && e.message || e).slice(0, 300) }); } };
  const near = (a, b, eps, msg) => assert(Math.abs(a - b) <= eps, `${msg || ''} ${a} ≉ ${b}`);
  const reset = () => { F.fishCells.clear(); F.setDayMs(DAY); F.setWaterFn(null); };
  // 픽스처 — 마을 하나(중심 칸 50,50) · 물 = 칸 술어 · 걸음 8 px/초(하루 왕복 끝 126칸 — 창을 작게) · 수요 · 몫은 넉넉히(시간 · 재고가 문)
  function fx(opt) {
    const w = E2.createWorldV2({ seed: 42, villageCount: 1 }), v = w.villages[0]; E.bindProductionActs(w);
    v.storage = { fish: 0 }; v.treasury = {}; v.counts = { fisher: opt.fishers != null ? opt.fishers : 1 };
    v._fishOutLast = 1e4; v._t312Cells = 400; v._t312InflowToday = 0;
    const isW = (x, y) => opt.water(Math.floor(x / SZ), Math.floor(y / SZ));
    const vil = { name: opt.name || '어촌시험', ccx: CX, ccy: CY, econ: v, npcPids: [], _jobSites: { day: 7, tmul: 1, fisher: [{ x: CX * SZ + 16, y: CY * SZ + 16 }], lumberjack: [], miner: [], forager: [], hunter: [] } };
    state.deps = { moveSpeed: 8, dayPhaseRatio: 0.7, players: new Map(), isWaterTileLocal: isW,
      t1610DiscStock: (cx, cy, now) => F.discStock(cx, cy, now), t1610DrawProp: (cx, cy, stock, now) => F.drawProp(cx, cy, stock, now),
      t1659KeysStock: (keys, now) => F.keysStock(keys, now), t1659DrawKeys: (keys, stock, now) => F.drawPropKeys(keys, stock, now) };   // zone 꼴
    state.dayMs = DAY; state.zoneId = 'hanbando';
    F.setWaterFn((x, y) => opt.water(x, y));
    return { v, vil };
  }
  const st = () => V.t1659Stat();
  const reach = (vil) => V._t1659Reach(vil);
  const allKeys = (RS) => { const a = []; for (const g of RS.groups) for (let i = 0; i < g.n; i++) a.push([g.xy[2 * i] + '_' + g.xy[2 * i + 1], g]); return a; };
  const ledgerKg = (RS, kps) => allKeys(RS).reduce((s, [k]) => s + F.keysStock([k], NOW), 0) * kps;
  const kps = () => F.kgPerStock('fresh');
  const coast = (X) => (x, y) => x >= X;   // 바다처럼 넓은 물(물 종류는 민물 — 바다 술어 없음)
  // 하루 한 번 — 날 번호를 주면 마을 몫 장부(`_t312Day`)가 그날로 선다
  const day1 = (vil, day) => { const a = st(); const g = V._t1202FishBatch(vil, day); const b = st(); return { g, kg: b.kgFish - a.kgFish, ledKg: b.kg - a.kg, unitsWant: b.unitsWant - a.unitsWant, read: b.cellsRead - a.cellsRead, fishN: b.fishN - a.fishN }; };

  if (mode === 'reach') {
    chk('ⓞ 팔 reach 가 켜졌고 T1610 원판 팔은 꺼져 있다 · 열쇠 목록 길이 제품에 있다', () => {
      assert.strictEqual(st().on, true); assert.strictEqual(V.t1610Stat().on, false, "'reach' 가 '1' 팔을 켜면 안 된다");
      assert.strictEqual(typeof F.keysStock, 'function'); assert.strictEqual(typeof F.drawPropKeys, 'function'); assert.strictEqual(typeof V._t1659Reach, 'function');
    });
    chk('ⓐ1 물이 가까울수록 하루 몫이 크다(물가 5 · 10 · 20 · 50 · 100칸)', () => {
      const kg = [];
      for (const X of [55, 60, 70, 100, 150]) { reset(); const { vil } = fx({ water: coast(X) }); kg.push(day1(vil, 7).kg); }
      for (let i = 1; i < kg.length; i++) assert(kg[i] < kg[i - 1], `먼 물가(${i})가 덜 잡아야: ${kg.join(' · ')}`);
      assert(kg[kg.length - 1] > 0, '먼 물도 하루에 다녀온다');
    });
    chk('ⓐ2 먼 물은 왕복만큼 덜 — 띠마다 재고가 조금씩 더 많아져도(띠당 +0.002) 가장 가까운 띠를 먼저 쓴다', () => {
      reset(); const { vil } = fx({ water: coast(55) }); const RS = reach(vil);
      for (const [k, g] of allKeys(RS)) F.fishCells.set(k, { s: Math.min(K, 0.5 + 0.002 * (g.b - RS.groups[0].b)), t: NOW });
      const before = new Map(allKeys(RS).map(([k]) => [k, F.keysStock([k], NOW)]));
      day1(vil, 7);
      const used = new Set(); for (const [k, g] of allKeys(RS)) if (F.keysStock([k], NOW) < before.get(k) - 1e-12) used.add(g.b);
      assert(used.size > 0, '깎았다'); assert.strictEqual(Math.min(...used), RS.groups[0].b, '가장 가까운 띠부터: ' + [...used].join(','));
      assert(Math.max(...used) <= RS.groups[0].b + 3, '먼 띠로 건너뛰지 않는다: ' + [...used].join(','));
    });
    chk('ⓑ 재고가 줄면 쓰는 물이 이어지게 넓어진다 — 30날(재생 0) 뒤 재고 모양이 거리에 따라 이어진다(이웃 띠 차 ≤ 짐 하나) · 쓴 가장 먼 띠가 날마다 조금씩 · 하루 kg 이 이어진다', () => {
      reset(); const { vil } = fx({ water: coast(55), fishers: 4 }); const RS = reach(vil), cap = require(path.join(ROOT, 'server', 'carry')).CFG.CAP_KG, kp = kps();
      const keysOf = (g) => { const a = []; for (let i = 0; i < g.n; i++) a.push(g.xy[2 * i] + '_' + g.xy[2 * i + 1]); return a; };
      const far = [], kg = [];
      for (let d = 0; d < 30; d++) {
        const s0 = RS.groups.map((g) => F.keysStock(keysOf(g), NOW)); const r = day1(vil, 100 + d); kg.push(r.kg);
        let fb = -1; RS.groups.forEach((g, gi) => { if (F.keysStock(keysOf(g), NOW) < s0[gi] - 1e-12) fb = Math.max(fb, g.b); }); far.push(Math.max(fb, far.length ? far[far.length - 1] : -1));
      }
      const ratio = RS.groups.map((g) => F.keysStock(keysOf(g), NOW) / (g.n * K));
      for (let gi = 1; gi < RS.groups.length; gi++) { const lo = Math.min(RS.groups[gi].n, RS.groups[gi - 1].n), tol = cap / (lo * K * kp);
        assert(ratio[gi] >= ratio[gi - 1] - tol - 1e-9, `띠 ${RS.groups[gi - 1].b} → ${RS.groups[gi].b} 재고가 짐 하나보다 크게 거꾸로: ${ratio[gi - 1]} → ${ratio[gi]} (±${tol})`); }
      assert(far[far.length - 1] > far[0] + 5, '넓어졌다: ' + far.join(','));
      const loadsPerDay = 4 * Math.ceil(0.7 * DAY / 1000 / 60);   // 띠 하나 = 칸 하나 · 짐 하나가 많아야 띠 하나를 넘긴다(위 끝: 사람 × 낮 분)
      for (let i = 1; i < far.length; i++) assert(far[i] - far[i - 1] <= loadsPerDay, `쓴 가장 먼 띠가 튀었다 ${i}: ${far.join(',')}`);
      for (let i = 1; i < kg.length; i++) assert(Math.abs(kg[i] - kg[i - 1]) <= 0.1 * kg[0], `하루 kg 튐 ${i}: ${kg[i - 1]} → ${kg[i]}`);
      // 아주 작은 입력 차(재고 1e-9) → 마리 차는 사람마다 많아야 한 마리
      const run = (eps) => { reset(); const f = fx({ water: coast(55), fishers: 4 }); const R2 = reach(f.vil); for (const [k] of allKeys(R2)) F.fishCells.set(k, { s: 0.6 - eps, t: NOW }); return day1(f.vil, 7); };
      const a = run(0), b = run(1e-9); assert(Math.abs(a.fishN - b.fishN) <= 4, `마리 ${a.fishN} ↔ ${b.fishN}`); near(a.kg, b.kg, 4 * 1.5, 'kg');
    });
    chk('ⓒ 뭍으로 끊긴 물은 그 물가까지의 길만큼 멀다 — 띠가 전수(뭍 걸음 + 같은 물덩이 물가 점 전수 직선)와 같다', () => {
      const maps = {
        river: (x, y) => (x === 60 && y <= 80) || (x >= 70 && x <= 72 && y >= 48 && y <= 52),   // 강(끝이 y 80) 너머 못
        island: (x, y) => ((x - CX) + 0.5 * (y - CY) >= 12 && !((x - 75) ** 2 + (y - 55) ** 2 <= 16)) || ((x - 40) ** 2 + (y - 30) ** 2 <= 9),   // 비스듬한 물가 + 섬 + 따로 못
      };
      for (const [nm, wf] of Object.entries(maps)) {
        reset(); const { vil } = fx({ water: wf }); const RS = reach(vil), rMax = RS.rMax;
        // 전수 — 창 ±(rMax+1) · 뭍 Dijkstra(8방 · √2 · 대각 L) · 물덩이(4방) · 물 칸 = min D(s) + |s − w|
        const RC = Math.ceil(rMax) + 1, N = 2 * RC + 1, x0 = CX - RC, y0 = CY - RC, isWc = (i, j) => wf(x0 + i, y0 + j);
        const land = (i, j) => i >= 0 && j >= 0 && i < N && j < N && !isWc(i, j);
        const D = new Float64Array(N * N).fill(Infinity); D[RC * N + RC] = 0; const q = [[0, RC * N + RC]];
        while (q.length) { q.sort((a, b) => b[0] - a[0]); const [dp, p] = q.pop(); if (dp > D[p]) continue; const i = p % N, j = (p - i) / N;
          for (const [dx, dy, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]]) {
            const a = i + dx, b = j + dy; if (!land(a, b)) continue; if (dx && dy && !land(i + dx, j) && !land(i, j + dy)) continue; const nd = dp + w; if (nd <= rMax && nd < D[b * N + a]) { D[b * N + a] = nd; q.push([nd, b * N + a]); } } }
        const lab = new Int32Array(N * N); let nl = 0;
        for (let p0 = 0; p0 < N * N; p0++) { const i0 = p0 % N; if (!isWc(i0, (p0 - i0) / N) || lab[p0]) continue; lab[p0] = ++nl; const s = [p0]; while (s.length) { const p = s.pop(), i = p % N, j = (p - i) / N; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + dx, b = j + dy; if (a < 0 || b < 0 || a >= N || b >= N) continue; const pp = b * N + a; if (isWc(a, b) && !lab[pp]) { lab[pp] = nl; s.push(pp); } } } }
        const shore = Array.from({ length: nl + 1 }, () => []);
        for (let p = 0; p < N * N; p++) { if (!isFinite(D[p])) continue; const i = p % N, j = (p - i) / N, seen = new Set(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + dx, b = j + dy; if (a < 0 || b < 0 || a >= N || b >= N) continue; const l = lab[b * N + a]; if (l && !seen.has(l)) { seen.add(l); shore[l].push([D[p], i, j]); } } }
        const mine = new Map(); for (const g of RS.groups) for (let i = 0; i < g.n; i++) mine.set(g.xy[2 * i] + '_' + g.xy[2 * i + 1], g.b);
        let n = 0, bad = 0, worst = 0; const TOL = 0.2;   // 칸 — 원점 전파의 허용 차(제품 머리말 ⚠ · 회부 · 이 두 지도에서 잰 가장 큰 차 ≈ 0.11)
        for (let p = 0; p < N * N; p++) { const i = p % N, j = (p - i) / N; if (!lab[p]) continue; let best = Infinity; for (const [ds, si, sj] of shore[lab[p]]) best = Math.min(best, ds + Math.hypot(si - i, sj - j));
          const key = (x0 + i) + '_' + (y0 + j), m = mine.has(key) ? mine.get(key) : null;
          if (best > rMax + TOL && m === null) continue; n++;
          //   원점 전파(제품)는 전수보다 짧게 못 낸다 · 길게는 `TOL` 칸 안(머리말 ⚠) ⇒ 띠 = ⌊전수⌋ 또는 ⌊전수 + TOL⌋
          const ok = m !== null ? (m >= Math.floor(best - 1e-6) && m <= Math.floor(best + TOL)) : best > rMax - TOL;
          if (!ok) { bad++; worst = Math.max(worst, m === null ? Infinity : Math.abs(m - best)); } }
        assert(n > 10, nm + ' 물 칸이 있다'); assert.strictEqual(bad, 0, `${nm}: 띠 어긋남 ${bad}/${n} · 가장 큰 ${worst} 칸`);
        if (nm === 'river') { const pond = mine.get('70_50'); assert(pond != null, '못이 닿는다'); assert(pond >= 2 * 20, `강 너머 못은 강 끝을 돌아가는 길만큼 멀다(직선 20칸 · 띠 ${pond})`); }
      }
    });
    chk('ⓓ 어부가 둘이면 한 사람 몫이 준다(작은 못 · 앞 사람이 뺀 만큼 얕아진 물)', () => {
      const pond = (x, y) => x >= 56 && x <= 58 && y >= 49 && y <= 51;
      const run = (n) => { reset(); const f = fx({ water: pond, fishers: n }); for (let x = 56; x <= 58; x++) for (let y = 49; y <= 51; y++) F.fishCells.set(x + '_' + y, { s: 0.3, t: NOW }); return day1(f.vil, 7); };
      const one = run(1), two = run(2);
      assert(one.kg > 0, '혼자 낚았다'); assert(two.kg / 2 < one.kg - 1e-9, `둘이면 한 사람 몫이 준다: ${one.kg} ↔ ${two.kg}/2`); assert(two.kg >= one.kg - 1e-9, '둘이 합쳐 덜 잡지는 않는다');
    });
    chk('ⓔ 장부에서 뺀 kg = 곳간에 든 kg — 가까운 물(띠 15 아래)이 비어 먼 띠를 쓸 때', () => {
      reset(); const { v, vil } = fx({ water: coast(55), fishers: 3 }); const RS = reach(vil);
      for (const [k, g] of allKeys(RS)) if (g.b < 15) F.fishCells.set(k, { s: 0.02, t: NOW });
      const L0 = ledgerKg(RS, kps()), r = day1(vil, 7), L1 = ledgerKg(RS, kps());
      assert(r.kg > 0, '낚았다'); near(L0 - L1, r.kg, 1e-6, '장부 kg 감소 = 잡은 마리 × 한 마리 kg'); near(r.ledKg, r.kg, 1e-6, '탐침 kg');
      near(v.storage.fish + (v.treasury.fish || 0), r.g, 1e-9, '곳간 = 돌려준 것'); near(r.g, r.unitsWant, 1e-6, '곳간에 든 단위 = 잡은 마리의 단위(문에서 안 잘림)');
    });
    chk('ⓕ 플레이어가 같은 물가에서 보는 재고 = 일괄이 깎은 장부(같은 장부 · 원판 물 칸)', () => {
      const pond = (x, y) => x >= 56 && x <= 58 && y >= 49 && y <= 51;
      reset(); const { vil } = fx({ water: pond, fishers: 1 }); const keys = []; for (let x = 56; x <= 58; x++) for (let y = 49; y <= 51; y++) { keys.push(x + '_' + y); F.fishCells.set(x + '_' + y, { s: 0.8, t: NOW }); }
      const r0 = F.stockRatioAt(57, 50, NOW); day1(vil, 7); const r1 = F.stockRatioAt(57, 50, NOW);
      assert(r1 < r0 - 1e-6, `플레이어 입질 재고가 준다 ${r0} → ${r1}`); near(r1 * keys.length * K, F.keysStock(keys, NOW), 1e-9, '플레이어 원판 = 일괄 띠 장부');
    });
    chk('ⓗ 장부를 다 훑지 않는다 — 가득 찬 넓은 물에서 어부 넷이 읽은 칸 < 닿는 물 칸의 절반', () => {
      reset(); const { vil } = fx({ water: coast(55), fishers: 4 }); const RS = reach(vil); const nW = RS.groups.reduce((s, g) => s + g.n, 0);
      const r = day1(vil, 7); assert(r.kg > 0); assert(r.read < nW / 2, `읽은 칸 ${r.read} / ${nW}`);
    });
  } else {   // off · one — 이 워커는 팔 reach 가 꺼져 있음만 본다(바이트는 T1610 워커가 본다)
    chk('ⓞ 팔 reach 는 꺼져 있다 · 일괄이 닿는 물을 안 센다', () => {
      assert.strictEqual(st().on, false);
      reset(); const { vil } = fx({ water: coast(55) }); const a = st(); V._t1202FishBatch(vil, 7); const b = st();
      assert.strictEqual(b.calls, a.calls); assert.strictEqual(b.builds, a.builds);
    });
  }
  process.stdout.write('@@RESULT ' + JSON.stringify(out) + '\n');
  process.exit(0);
}

// ───────────────────────── 본체
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + (e && e.stack ? e.stack.split('\n').slice(0, 2).join(' | ') : e)); } }
const KNOBS = ['T1610_FISH_ONCE', 'T1610_FISH_BATCH', 'T1610_FISH_R', 'T1596_FISH_DAY', 'T1218_FISH_CANON', 'T1659_MUT', 'T1610_MUT', 'T1610_ROOT'];
function run(file, envX) {
  const env = { ...process.env, ...envX }; for (const k of KNOBS) if (!(k in envX)) delete env[k];
  const r = spawnSync(process.execPath, [file, '--worker'], { cwd: ROOT, env, encoding: 'utf8', timeout: 240000 });
  const m = /@@RESULT (.*)/.exec(r.stdout || ''); assert(m, '워커가 결과를 못 냈다: ' + (r.stderr || '').slice(-400));
  return JSON.parse(m[1]);
}
const reds = (res) => res.filter((x) => !x.ok).map((x) => x.name.split(' ')[0]);
const ON_ENV = { T1659_W_MODE: 'reach', T1596_FISH_DAY: '1', T1610_FISH_ONCE: '1', T1218_FISH_CANON: '1', T1610_FISH_BATCH: 'reach' };
for (const x of run(SELF, ON_ENV)) check('reach ' + x.name, () => assert(x.ok, x.msg));
for (const x of run(SELF, { T1659_W_MODE: 'off' })) check('끔 ' + x.name, () => assert(x.ok, x.msg));
for (const x of run(SELF, { T1659_W_MODE: 'off', T1610_FISH_BATCH: '1' })) check("'1' " + x.name, () => assert(x.ok, x.msg));
const T1610 = path.join(__dirname, 'test-t1610-fish-once.js');
check('ⓖ 끔 = 종전 바이트 — T1610 하네스 끔 워커(옛 제품 지문 · 어장 장면 · 일괄 픽스처)가 다 초록', () => assert.deepStrictEqual(reds(run(T1610, { T1610_W_MODE: 'off' })), []));
check("ⓖ' 팔 '1' = T1610 원판 그대로 — T1610 하네스 켬 워커가 다 초록", () => assert.deepStrictEqual(reds(run(T1610, { T1610_W_MODE: 'on', T1596_FISH_DAY: '1', T1610_FISH_ONCE: '1', T1610_FISH_BATCH: '1' })), []));
const count = (f, s) => fs.readFileSync(path.join(ROOT, 'server', f), 'utf8').split(s).length - 1;
check('미끼 ① 하루 몫에서 왕복을 빼먹는 사본 → "ⓐ2" · "ⓑ" 빨강', () => {
  assert.strictEqual(count(SITES.noround[0], SITES.noround[1]), 1, '바꾼 자리 1곳');
  assert.deepStrictEqual(reds(run(SELF, { ...ON_ENV, T1659_MUT: 'noround' })), ['ⓐ2', 'ⓑ']);
});
check('미끼 ② 고른 띠 대신 가장 가까운 띠에서만 빼는 사본 → "ⓑ" · "ⓔ" 빨강', () => {
  assert.strictEqual(count(SITES.nearest[0], SITES.nearest[1]), 1, '바꾼 자리 1곳');
  assert.deepStrictEqual(reds(run(SELF, { ...ON_ENV, T1659_MUT: 'nearest' })), ['ⓑ', 'ⓔ']);
});
console.log(`PASS ${pass} FAIL ${fail}`);
process.exitCode = fail ? 1 : 0;
