#!/usr/bin/env node
// @regress
// @bait 2   ← [T1610] 미끼 둘 — 번짐 ⓑ 재생이 칸의 `t` 를 안 옮기는 사본(fishing.js 바꾼 자리 1곳 → ⓐ 빨강) · 원판 깎기를 가운데 칸에 몰아 빼는 사본(fishing.js 바꾼 자리 1곳 → ⓒ · ⓕ2 빨강)
// === scripts/test-t1610-fish-once.js — 어장 재생은 한 번만 세고(T1610_FISH_ONCE) · 일괄 어획은 그 물에서 재고 비례로 빠진다(T1610_FISH_BATCH) · 끔 기본 ===
//   ⓐ 재생 한 번 — 10날 · s 0.5 · 번짐을 1 · 2 · 7 · 50번 나눠 불러도 `rec` 값이 닫힌 식 regen(0.5, 10) 과 1e-9 안(켬) · 끔(종전)은 두 번 센 값(regen(regen(0.5,10),10) ≈ 0.5987)을 그대로 단언
//   ⓑ 저장 값 무변 — 존 `_fishSave` 꼴(s ≥ K 면 삭제)로 쌓은 Map 에서 새 장부를 복원하면 칸마다 `rec(now)` 값이 메모리와 같다(번짐 · 깎기 · 재고 비례 깎기 뒤 · 껐다 켜기)
//   ⓒ drawProp — 재고 비례 · 음수 0 · Σs 초과 못 뺌 · 뭍 칸 0 · 같은 입력 두 번 = 같은 결과(결정론)
//   ⓓ 끔 = 바이트 같음 — 손잡이 셋 다 끔이면 옛 제품(T1596 머리 2af6bbe8e)과 장면 지문이 같다(어장 장면 · 일괄 픽스처) · 켬은 다르다
//   ⓔ 일괄 깎기 — villages 를 띄워 `_t1202FishBatch` 를 직접 부른다: 곳간에 넣은 kg = 장부에서 빠진 재고 × kps · 재고 0 원판 = 0 마리 · 끔 = 던지지도 않는다
//   ⓕ 코너 — ⓕ1 어부 0 마을 · ⓕ2 물 칸 둘뿐인 원판 · ⓕ3 두 원판이 겹치는 물 · ⓕ4 플레이어가 같은 물에서 낚음 · ⓕ5 겨울(언 물 규칙 — 코드에 없다 = 해당 없음 · 근거 글자 0줄) · ⓕ6 껐다 켜기(일괄 깎기 뒤)
//   날짜 · 벽시계 0 — 시계는 주입(`Date.now` 를 고정 · 칸의 t 는 판 시계 NOW 기준).
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const SELF = __filename;

// ⓓ 끔 자취 지문 — 옛 제품(2af6bbe8e · 손잡이 없는 제품)에서 같은 장면으로 잰 값(제품의 끔 줄을 일부러 바꿀 땐 이 값을 새로 잰다: T1610_ROOT=<옛 뿌리> T1610_PRINT=1)
const DIGEST_OFF = 'd59f0cf2e4e39977', DIGEST_OFF_V = '259e3b714b09ee1f';

// 미끼 사본 자리(정확히 1곳씩) — 워커가 제품 글자를 바꿔 싣는다
const SITES = {
  tstamp: ['fishing.js', "      if (days > 0) { r.s = regen(r.s, days, K); r.t = now; }\n      after += Math.max(0, K - r.s);\n      if (onSave && dirty.has(key)) onSave(key, r);", "      if (days > 0) { r.s = regen(r.s, days, K); }\n      after += Math.max(0, K - r.s);\n      if (onSave && dirty.has(key)) onSave(key, r);"],   // 미끼 ① 재생이 `t` 를 안 옮긴다(= 종전 결함 그대로)
  center: ['fishing.js', "    const t = Math.min(r.s, take * r.s / sum);", "    const t = (key === cx + '_' + cy) ? Math.min(r.s, take) : 0;"],   // 미끼 ② 비례를 가운데 칸 몰기로
};

// ───────────────────────── 워커 — 한 프로세스 = 손잡이 조합 하나 · 제품을 불러 장면을 돌린다
if (process.argv.includes('--worker')) {
  const mode = process.env.T1610_W_MODE || 'on';   // on(셋 켬) | bug(번짐 한 번 손잡이만 끔 — 종전 결함) | off(전부 끔)
  const mut = process.env.T1610_MUT || '';
  const root = process.env.T1610_ROOT ? path.resolve(process.env.T1610_ROOT) : ROOT;
  process.env.ENABLE_VILLAGES = '0'; process.env.T312_FISH_ACT = '1';
  const NOW = 1e9; Date.now = () => NOW;   // 주입한 시계
  const swapped = (f, txt) => { if (mut && SITES[mut][0] === f) { assert.strictEqual(txt.split(SITES[mut][1]).length - 1, 1, '미끼 자리가 정확히 1곳이어야 한다'); return txt.replace(SITES[mut][1], SITES[mut][2]); } return txt; };
  const Module = require('module'), orig = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, file) {
    for (const f of ['fishing.js']) if (file === path.join(root, 'server', f)) return m._compile(swapped(f, fs.readFileSync(file, 'utf8')), file);
    return orig(m, file);
  };
  const F = require(path.join(root, 'server', 'fishing.js'));
  const E = require(path.join(root, 'sim', 'economy-sim')), E2 = require(path.join(root, 'sim', 'economy-sim-v2'));
  const V = require(path.join(root, 'server', 'villages')), state = V.__p3Bind({}).state;
  const K = F.CFG.CELL_K, R = F.CFG.DRAW_R, DAY = 1440000, SZ = 32;
  const out = [];
  const chk = (name, fn) => { try { fn(); out.push({ name, ok: true }); } catch (e) { out.push({ name, ok: false, msg: String(e && e.message || e).slice(0, 240) }); } };
  const near = (a, b, eps, msg) => assert(Math.abs(a - b) <= eps, `${msg || ''} ${a} ≉ ${b}`);
  const reset = () => { F.fishCells.clear(); F.setDayMs(DAY); F.setWaterFn(null); };
  const hash = (o) => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 16);
  const water = (set) => (x, y) => set.has(x + ',' + y);
  // 존 `_fishSave` 꼴 — s ≥ K 면 장부에서 지운다
  const mkSave = (map) => (key, r) => { if (r.s >= K) { F.fishCells.delete(key); map.delete(key); return; } map.set(key, { s: r.s, t: r.t }); };
  // ⓓ 장면 둘 — 끔 지문(옛 제품에 있는 API 만 쓴다 · 칸의 t 는 판 시계 NOW 로 고정)
  function scene() {
    reset();
    for (const [x, y, st] of [[0, 0, 5], [3, 1, 2], [-4, 2, 1.5], [1, -1, 40]]) F.drawStock(x, y, st, NOW);
    const rs = [F.stockRatioAt(0, 0, NOW), F.stockRatioAt(-4, 2, NOW), F.drawWholeStock(0, 0, 3, NOW + 1000)];
    const d1 = F.diffuse(1 / 24), d2 = F.diffuse(0.3, undefined, NOW + 5 * DAY); rs.push(d1.moved, d1.regen, d2.moved, d2.regen, F.fishR());
    const cells = [...F.fishCells].map(([k, r]) => [k, +r.s.toFixed(9), +(r.t - NOW).toFixed(3)]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    return hash({ rs: rs.map((v) => +v.toFixed(9)), cells });
  }
  // 일괄 픽스처(test-t1202-produce-live 꼴) — 마을 하나 · 던질 물 칸 (11,10) · 물 칸 집합은 인자
  function fishFixture(opt = {}) {
    const w = E2.createWorldV2({ seed: 42, villageCount: 1 }), v = w.villages[0]; E.bindProductionActs(w);
    v.storage = { fish: 0 }; v.treasury = {}; v.counts = { fisher: opt.fishers != null ? opt.fishers : 3 };
    v._fishOutLast = opt.D != null ? opt.D : 40; v._t312Cells = opt.cells != null ? opt.cells : 4; v._t312InflowToday = 0;
    const ws = opt.water || new Set(['11,10']), at = opt.at || [10, 10];
    const isW = (x, y) => ws.has(Math.floor(x / SZ) + ',' + Math.floor(y / SZ));
    const vil = { name: opt.name || '어촌시험', ccx: at[0], ccy: at[1] + 4, econ: v, npcPids: [], _jobSites: { day: 7, tmul: 1, fisher: [{ x: at[0] * SZ + 16, y: at[1] * SZ + 16 }], lumberjack: [], miner: [], forager: [], hunter: [] } };
    state.deps = { moveSpeed: 64, dayPhaseRatio: 0.7, players: new Map(), isWaterTileLocal: isW,
      t1610DiscStock: (cx, cy, now) => F.discStock(cx, cy, now), t1610DrawProp: (cx, cy, stock, now) => F.drawProp(cx, cy, stock, now, state._t1610Save || undefined) };   // zone 꼴(저장 문은 장부 쪽)
    state.dayMs = 1440000; state.zoneId = 'hanbando';
    return { v, vil, isW, ws };
  }
  const cellOf = (key) => { const r = F.fishCells.get(key); return r ? r.s : K; };
  const batchStat = () => V.t1610Stat();

  if (mode === 'on') {
    chk('ⓞ 손잡이 · drawProp · discStock 가 제품에 있다(옛 제품은 여기서 빨강)', () => {
      assert.strictEqual(F.T1610_FISH_ONCE, true, '켬 워커인데 재생 한 번 손잡이가 안 켜졌다'); assert.strictEqual(typeof F.drawProp, 'function'); assert.strictEqual(typeof F.discStock, 'function');
      assert.strictEqual(batchStat().on, true);
    });
    chk('ⓓ′ 켬은 장면 지문이 다르다(자명 통과 아님)', () => { assert.notStrictEqual(scene(), DIGEST_OFF); });
    chk('ⓐ 재생 한 번 — 번짐을 1 · 2 · 7 · 50번 나눠 불러도 닫힌 식과 1e-9 안(10날 · s 0.5)', () => {
      const closed = F.regen(0.5, 10, K); near(closed, 0.549834, 1e-6, '닫힌 식');
      for (const n of [1, 2, 7, 50]) {
        reset(); F.setWaterFn(water(new Set(['0,0']))); F.fishCells.set('0_0', { s: 0.5, t: NOW });
        for (let i = 1; i <= n; i++) F.diffuse(10 / n, null, NOW + 10 * DAY * i / n);
        near(F.rec('0_0', NOW + 10 * DAY).s, closed, 1e-9, `번짐 ${n}번 뒤 rec`);
      }
    });
    chk('ⓑ 저장 값 무변 — 저장 Map 에서 복원한 장부의 rec(now) 가 메모리와 칸마다 같다(번짐 · 깎기 · 재고 비례 깎기 · 껐다 켜기)', () => {
      reset(); const ws = new Set(); for (let x = 0; x <= 5; x++) for (let y = 0; y <= 5; y++) ws.add(x + ',' + y); F.setWaterFn(water(ws));
      const saved = new Map(), save = mkSave(saved);
      F.drawStock(2, 2, 12, NOW, save);
      for (let i = 1; i <= 6; i++) {
        const now = NOW + i * 0.7 * DAY;
        const r = F.diffuse(0.7, save, now); assert(r.saved > 0 || i > 3, '번짐이 칸을 바꿨으면 저장 수가 센다');
        if (i === 2) F.drawProp(2, 2, 4, now, save);
        if (i === 4) F.drawStock(3, 3, 5, now, save);
      }
      const nowF = NOW + 9 * DAY, keys = new Set([...F.fishCells.keys(), ...saved.keys()]);
      assert(keys.size > 10, '장면이 칸을 만들었다');
      const mem = new Map(); for (const k of keys) mem.set(k, F.rec(k, nowF).s);
      F.fishCells.clear(); for (const [k, v] of saved) F.fishCells.set(k, { s: v.s, t: v.t });
      for (const k of keys) near(F.rec(k, nowF).s, mem.get(k), 1e-9, '복원 뒤 ' + k);
    });
    chk('ⓒ drawProp — 재고 비례 · 음수 0 · Σs 초과 못 뺌 · 뭍 칸 0 · 결정론', () => {
      const setup = () => { reset(); F.setWaterFn(water(new Set(['0,0', '1,0', '2,0']))); F.fishCells.set('0_0', { s: 0.2, t: NOW }); F.fishCells.set('1_0', { s: 0.6, t: NOW }); F.fishCells.set('2_0', { s: 0, t: NOW }); F.fishCells.set('3_0', { s: 0.9, t: NOW }); };
      setup(); near(F.discStock(1, 0, NOW), 0.8, 1e-12, 'Σs(물 칸만 · 뭍 칸 3_0 은 안 센다)');
      const took = F.drawProp(1, 0, 0.4, NOW); near(took, 0.4, 1e-12, '뺀 양');
      near(cellOf('0_0'), 0.2 * (1 - 0.4 / 0.8), 1e-12, '0_0 은 제 재고 몫(0.1)만'); near(cellOf('1_0'), 0.6 * (1 - 0.4 / 0.8), 1e-12, '1_0 은 제 재고 몫(0.3)만');
      assert.strictEqual(cellOf('2_0'), 0, '빈 칸은 그대로 0'); assert.strictEqual(cellOf('3_0'), 0.9, '뭍 칸은 0');
      setup(); near(F.drawProp(1, 0, 5, NOW), 0.8, 1e-12, 'Σs 보다 많이 달라 해도 Σs 까지만'); for (const k of ['0_0', '1_0', '2_0']) assert(cellOf(k) >= 0 && cellOf(k) <= 1e-12, '음수 0 · 다 비면 0: ' + k);
      setup(); assert.strictEqual(F.drawProp(1, 0, -1, NOW), 0); assert.strictEqual(F.drawProp(1, 0, 0, NOW), 0); assert.strictEqual(F.drawProp(1, 0, NaN, NOW), 0);
      reset(); F.setWaterFn(water(new Set())); F.fishCells.set('0_0', { s: 0.5, t: NOW }); assert.strictEqual(F.drawProp(0, 0, 1, NOW), 0, '물 칸이 없으면 0'); assert.strictEqual(cellOf('0_0'), 0.5);
      const snap = () => { setup(); const t = F.drawProp(1, 0, 0.37, NOW); return JSON.stringify([t, [...F.fishCells].map(([k, r]) => [k, r.s, r.t])]); };
      assert.strictEqual(snap(), snap(), '같은 입력 두 번 = 같은 결과');
    });
    chk('ⓔ 일괄 깎기 — 곳간에 넣은 kg = 장부에서 빠진 재고 × kps · 재고 0 원판 = 0 마리', () => {
      reset(); const { v, vil, isW } = fishFixture(); F.setWaterFn((x, y) => isW(x * SZ + 16, y * SZ + 16)); F.fishCells.set('11_10', { s: 0.5, t: NOW });
      const s0 = batchStat(), g = V._t1202FishBatch(vil, 7), s1 = batchStat(), kps = V._t1218Kps(F, 11, 10);
      assert(g > 0, '낚았다 ' + g); near(v.storage.fish + (v.treasury.fish || 0), g, 1e-9, '곳간에 든 것 = 돌려준 것');
      const kg = s1.wantKg - s0.wantKg, dS = 0.5 - cellOf('11_10'), took = s1.tookStock - s0.tookStock;
      assert(kg > 0, '곳간에 넣은 kg'); near(kg, dS * kps, 1e-9, '곳간 kg = 장부 재고 감소 × kps'); near(took, dS, 1e-12, '탐침이 센 뺀 재고 = 장부 감소');
      assert(dS <= 0.5 + 1e-12 && cellOf('11_10') >= 0, '재고보다 많이 못 뺐다');
      // 재고 0 원판
      reset(); const f2 = fishFixture(); F.setWaterFn((x, y) => f2.isW(x * SZ + 16, y * SZ + 16)); F.fishCells.set('11_10', { s: 0, t: NOW });
      const a = batchStat(), g2 = V._t1202FishBatch(f2.vil, 7), b = batchStat();
      assert.strictEqual(g2, 0, '재고 0 원판 = 0 마리'); assert.strictEqual(f2.v.storage.fish || 0, 0); assert(b.empty > a.empty, '"그 물이 비었다"가 센다'); near(b.tookStock, a.tookStock, 1e-15, '뺀 재고 0');
    });
    chk('ⓕ1 코너 — 어부 0 마을(명부 0)은 던지지도 않는다', () => {
      reset(); const f = fishFixture({ fishers: 0 }); F.setWaterFn((x, y) => f.isW(x * SZ + 16, y * SZ + 16)); F.fishCells.set('11_10', { s: 0.5, t: NOW });
      const a = batchStat(), g = V._t1202FishBatch(f.vil, 7), b = batchStat();
      assert.strictEqual(g, 0); assert.strictEqual(b.casts, a.casts, 'casts 0'); assert.strictEqual(cellOf('11_10'), 0.5, '장부 그대로');
    });
    chk('ⓕ2 코너 — 물 칸이 둘뿐인 원판은 재고 비례로 둘에서만 빠진다', () => {
      reset(); const f = fishFixture({ water: new Set(['11,10', '12,10']) }); F.setWaterFn((x, y) => f.isW(x * SZ + 16, y * SZ + 16));
      F.fishCells.set('11_10', { s: 0.8, t: NOW }); F.fishCells.set('12_10', { s: 0.2, t: NOW });
      near(F.discStock(11, 10, NOW), 1.0, 1e-12, '물 칸 둘의 Σs');
      const g = V._t1202FishBatch(f.vil, 7); assert(g > 0, '낚았다');
      const a = cellOf('11_10'), b = cellOf('12_10'), tk = 1 - a - b; assert(tk > 1e-6 && tk <= 1 + 1e-12, '뺀 재고 ' + tk);
      near(a / 0.8, b / 0.2, 1e-9, '두 칸이 같은 비율로 준다(재고 비례)');
    });
    chk('ⓕ3 코너 — 두 마을 원판이 겹치는 물: 차례 결정론 · 뺀 합 ≤ 장부 재고', () => {
      const xs = []; for (let x = 11; x <= 20; x++) xs.push(x); const keys = xs.map((x) => x + '_10'), r9 = (x) => +x.toFixed(9);
      const run = (order) => {
        reset(); const ws = new Set(xs.map((x) => x + ',10')); const A = fishFixture({ water: ws, name: '어촌가', at: [10, 10] }), B = fishFixture({ water: ws, name: '어촌나', at: [14, 10] });
        const isW = A.isW; F.setWaterFn((x, y) => isW(x * SZ + 16, y * SZ + 16)); state.deps.isWaterTileLocal = isW;
        const init = xs.length * K, s0 = batchStat(), g = {};
        for (const nm of order) g[nm] = V._t1202FishBatch(nm === 'A' ? A.vil : B.vil, 7);
        const s1 = batchStat(), left = keys.map((k) => r9(cellOf(k)));
        return { gA: g.A, gB: g.B, took: r9(s1.tookStock - s0.tookStock), left, init };
      };
      const r1 = run(['A', 'B']), r2 = run(['A', 'B']); assert.deepStrictEqual(r1, r2, '같은 차례 두 번 = 같은 결과');
      assert(r1.gA > 0 && r1.gB > 0, '두 마을 다 낚았다(원판이 겹쳐도 겹치지 않는 물이 남는다)'); assert(r1.took <= r1.init + 1e-9, '뺀 합이 장부 재고를 못 넘는다'); near(r1.init - r1.left.reduce((s, x) => s + x, 0), r1.took, 1e-6, '장부 감소 = 두 마을이 뺀 합'); assert(r1.left.every((x) => x >= 0), '음수 0');
      const r3 = run(['B', 'A']); assert.deepStrictEqual(r3, run(['B', 'A']), '바꾼 차례도 결정론'); assert(r3.took <= r3.init + 1e-9);
    });
    chk('ⓕ4 코너 — 플레이어가 같은 물에서 낚으면 일괄이 깎은 장부를 본다(같은 장부 · 같은 규칙)', () => {
      reset(); const f = fishFixture(); F.setWaterFn((x, y) => f.isW(x * SZ + 16, y * SZ + 16)); F.fishCells.set('11_10', { s: 0.5, t: NOW });
      const before = F.discStock(11, 10, NOW); const s0 = batchStat(); V._t1202FishBatch(f.vil, 7); const dS = batchStat().tookStock - s0.tookStock; assert(dS > 0, '일괄이 깎았다');
      const avail = F.discStock(11, 10, NOW); near(avail, before - dS, 1e-9, '플레이어가 보는 원판 재고 = 깎은 만큼 준 값');
      assert.strictEqual(F.drawWholeStock(11, 10, avail + 1e-3, NOW), 0, '남은 것보다 많이는 못 낚는다'); assert(F.drawWholeStock(11, 10, Math.max(1e-6, avail - 1e-6), NOW) > 0 || avail <= 1e-6, '남은 만큼은 낚인다');
    });
    chk('ⓕ5 코너 — 겨울: 언 물 규칙이 어장 · 일괄 깎기 코드에 없다(해당 없음 · 근거 글자 0줄)', () => {
      const fs1 = fs.readFileSync(path.join(root, 'server', 'fishing.js'), 'utf8'), vs1 = fs.readFileSync(path.join(root, 'server', 'villages.js'), 'utf8');
      const a = vs1.indexOf('function _t1202FishBatch('), b = vs1.indexOf('\nfunction ', a + 10); assert(a > 0 && b > a, '함수 자리');
      const hay = vs1.slice(a, b) + fs1.slice(fs1.indexOf('function discStock('), fs1.indexOf('function deficitStock('));
      assert(!/winter|frozen|freez|ice[A-Z_ ]|얼음|언 물|season/i.test(hay), '언 물 · 계절 규칙 글자가 있다 — 그 규칙을 이 하네스가 잴 것');
    });
    chk('ⓕ6 코너 — 껐다 켜기: 일괄 깎기 뒤 저장 문으로 쌓은 Map 에서 복원하면 같은 값', () => {
      reset(); const f = fishFixture({ water: new Set(['11,10', '12,10', '11,11']) }); F.setWaterFn((x, y) => f.isW(x * SZ + 16, y * SZ + 16));
      const saved = new Map(), save = mkSave(saved); state._t1610Save = save;
      for (const k of ['11_10', '12_10', '11_11']) { F.fishCells.set(k, { s: 0.7, t: NOW }); save(k, F.fishCells.get(k)); }
      try { assert(V._t1202FishBatch(f.vil, 7) > 0, '낚았다'); } finally { state._t1610Save = null; }
      const nowF = NOW + 2 * DAY, mem = new Map(); for (const k of ['11_10', '12_10', '11_11']) mem.set(k, F.rec(k, nowF).s);
      F.fishCells.clear(); for (const [k, v] of saved) F.fishCells.set(k, { s: v.s, t: v.t });
      for (const k of mem.keys()) near(F.rec(k, nowF).s, mem.get(k), 1e-9, '복원 뒤 ' + k);
      assert(saved.size >= 1 && [...mem.values()].some((x) => x < 0.7 + 1e-9), '깎임이 저장에 들었다');
    });
  } else if (mode === 'bug') {   // 번짐 한 번 손잡이만 끔(T1596 은 켬) — 종전 결함이 그대로여야 한다
    chk('ⓞ 재생 한 번 손잡이는 꺼져 있다', () => assert.strictEqual(F.T1610_FISH_ONCE, false));
    chk('ⓐ 끔(종전) — 번짐을 몇 번 나눠 불러도 rec 은 두 번 센 값(0.5987)', () => {
      const closed = F.regen(0.5, 10, K), twice = F.regen(F.regen(0.5, 10, K), 10, K);
      for (const n of [1, 2, 7, 50]) {
        reset(); F.setWaterFn(water(new Set(['0,0']))); F.fishCells.set('0_0', { s: 0.5, t: NOW });
        for (let i = 1; i <= n; i++) F.diffuse(10 / n, null, NOW + 10 * DAY * i / n);
        const v = F.rec('0_0', NOW + 10 * DAY).s; near(v, twice, 1e-6, `끔 ${n}번`); near(v, 0.598688, 1e-6, '끔 값'); assert(Math.abs(v - closed) > 0.04, '닫힌 식과 어긋난다(결함 표지)');
      }
    });
  } else {   // off
    if (process.env.T1610_PRINT) { const sv = scene(); reset(); const f = fishFixture(); const g = V._t1202FishBatch(f.vil, 7); console.log('@@DIGEST ' + JSON.stringify({ scene: sv, vil: hash([g, f.v.storage.fish, f.v.treasury.fish || 0, f.vil._t312 && f.vil._t312.took, f.vil._t1202Batch, F.fishCells.size]) })); process.exit(0); }
    chk('ⓞ 끔 — 손잡이 셋은 꺼져 있다', () => { assert.strictEqual(F.T1610_FISH_ONCE, false); assert.strictEqual(F.T1610_FISH_R, false); assert.strictEqual(V.t1610Stat().on, false); });
    chk('ⓓ 끔 = 옛 제품 장면 지문(어장 장면 · 일괄 픽스처) · 재생률은 종전 L_FISHR', () => {
      assert.strictEqual(scene(), DIGEST_OFF, '어장 끔 장면이 옛 제품과 다르다');
      reset(); const f = fishFixture(); const g = V._t1202FishBatch(f.vil, 7);
      assert.strictEqual(hash([g, f.v.storage.fish, f.v.treasury.fish || 0, f.vil._t312 && f.vil._t312.took, f.vil._t1202Batch, F.fishCells.size]), DIGEST_OFF_V, '일괄 끔 픽스처가 옛 제품과 다르다');
      assert.strictEqual(V.t1610Stat().casts, 0, '끔 = 장부 쪽으로 던지지도 않는다'); near(F.fishR(), 0.02, 1e-12, '재생률 종전 L_FISHR');
    });
  }
  process.stdout.write('@@RESULT ' + JSON.stringify(out) + '\n');
  process.exit(0);
}

// ───────────────────────── 본체
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + (e && e.stack ? e.stack.split('\n').slice(0, 2).join(' | ') : e)); } }
function work(wmode, extra) {
  const env = { ...process.env, T1610_W_MODE: wmode, ...extra }; for (const k of ['T1610_FISH_ONCE', 'T1610_FISH_BATCH', 'T1610_FISH_R', 'T1596_FISH_DAY', 'T1610_MUT', 'T1610_ROOT']) if (!(k in (extra || {}))) delete env[k];
  const r = spawnSync(process.execPath, [SELF, '--worker'], { cwd: ROOT, env, encoding: 'utf8', timeout: 170000 });
  const m = /@@RESULT (.*)/.exec(r.stdout || ''); assert(m, '워커가 결과를 못 냈다: ' + (r.stderr || '').slice(-400));
  return JSON.parse(m[1]);
}
const reds = (res) => res.filter((x) => !x.ok).map((x) => x.name.split(' ')[0]);
const ON_ENV = { T1596_FISH_DAY: '1', T1610_FISH_ONCE: '1', T1610_FISH_BATCH: '1' };
const ON = work('on', ON_ENV);
for (const x of ON) check('켬 ' + x.name, () => assert(x.ok, x.msg));
const BUG = work('bug', { T1596_FISH_DAY: '1', T1610_FISH_BATCH: '1' });
for (const x of BUG) check('종전 ' + x.name, () => assert(x.ok, x.msg));
const OFF = work('off', {});
for (const x of OFF) check('끔 ' + x.name, () => assert(x.ok, x.msg));
for (const val of ['0', '']) check(`끔 env '${val}' 도 끔`, () => { const r = work('off', { T1610_FISH_ONCE: val, T1610_FISH_BATCH: val }); assert.deepStrictEqual(reds(r), []); });
const count = (f, s) => fs.readFileSync(path.join(ROOT, 'server', f), 'utf8').split(s).length - 1;
check('미끼 ① 번짐 재생이 칸의 t 를 안 옮기는 사본 → "ⓐ" 빨강(종전 결함 복원)', () => {
  assert.strictEqual(count(SITES.tstamp[0], SITES.tstamp[1]), 1, '바꾼 자리 1곳');
  assert.deepStrictEqual(reds(work('on', { ...ON_ENV, T1610_MUT: 'tstamp' })), ['ⓐ']);
});
check('미끼 ② 원판 깎기를 가운데 칸에 몰아 빼는 사본 → "ⓒ" · "ⓕ2" 빨강', () => {
  assert.strictEqual(count(SITES.center[0], SITES.center[1]), 1, '바꾼 자리 1곳');
  assert.deepStrictEqual(reds(work('on', { ...ON_ENV, T1610_MUT: 'center' })), ['ⓒ', 'ⓕ2']);
});
console.log(`PASS ${pass} FAIL ${fail}`);
process.exitCode = fail ? 1 : 0;
