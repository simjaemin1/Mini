#!/usr/bin/env node
// @regress
// @bait 2   ← [T1676] 미끼 둘 — 멈춤 술어를 끈 사본(villages.js 바꾼 자리 1곳 → ② 빨강) · 마을 낚시 몫 mQ 를 되살린 사본(villages.js 바꾼 자리 1곳 → ③ 빨강)
// === scripts/test-t1676-fish-free.js — 팔 `T1610_FISH_BATCH=reach-free` + `T1217_MARGIN=1`: 닿는 물(팔 reach) · 몫 mQ 없음 · 수요 문 mD 없음 · T1217 멈춤 ===
//   ① 닿는 물이 두 배면(같은 거리 · 같은 재고 비 · 물 칸 두 배 / 같은 물 · 재고 두 배) 잡이가 는다
//   ② 재고 비 0.9 → 0.5 → 0.1 로 얕아지면 하루 잡이가 이어지게 줄고(0.02 걸음 훑기 · 튀는 자리 0) 어부가 스스로(한 시간 값 ≤ 쉰 값) 일찍 멈춘다
//   ③ 마을 낚시 몫 mQ(= `_fishOutLast` — 몫 = 칸당 몫 × 칸 수)를 두 배로 바꿔도 잡이가 같다 · 그 몫을 넘겨 잡는다(몫이 걷혔다)
//   ④ 끔 = 종전 바이트 — T1217 켬에서 끔 · 'reach' · '1' 의 하루 지문이 같다 · T1217 끔이면 'reach-free' = 'reach' 지문 · T1659 · T1610 하네스 워커가 다 초록
//   ⓢ 표본 — 사람-날마다 마을 · h*(kg/시) 한 줄이 `t1217Stat().samples` 에 · 마을마다 솎아도 어촌마다 선다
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
  nostop: ['villages.js', "if (!(W > L)) { why = 'margin';", "if (false) { why = 'margin';"],   // 미끼 ① T1217 멈춤 술어를 끈다
  quota: ['villages.js', '      while (m < mT && m < mS) {', '      while (m < mT && m < mS && (m + 1) * I.units <= _t312Day(vil, day).per * Math.max(0, v._t312Cells || 0) - _t312Day(vil, day).took + 1e-9) {'],   // 미끼 ② 몫 mQ 를 되살린다
};

if (process.argv.includes('--worker')) {
  const mode = process.env.T1676_W_MODE || 'free';
  const mut = process.env.T1676_MUT || '';
  process.env.ENABLE_VILLAGES = '0'; process.env.T312_FISH_ACT = '1';
  const NOW = 1e9; Date.now = () => NOW;
  const swapped = (f, txt) => { if (mut && SITES[mut][0] === f) { assert.strictEqual(txt.split(SITES[mut][1]).length - 1, 1, '미끼 자리가 정확히 1곳이어야 한다'); return txt.replace(SITES[mut][1], SITES[mut][2]); } return txt; };
  const Module = require('module'), orig = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, file) {
    if (file === path.join(ROOT, 'server', 'villages.js')) return m._compile(swapped('villages.js', fs.readFileSync(file, 'utf8')), file);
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
  const reset = () => { F.fishCells.clear(); F.fishBuckets.clear(); F.setDayMs(DAY); F.setWaterFn(null); };
  // 픽스처 — 마을 하나(중심 칸 50,50) · 물 = 칸 술어 · 걸음 8 px/초 · 빚 하나(한 단위 값 = 먹는 값 — h* 가 곳간 시세와 따로 선다)
  function fx(opt) {
    const w = E2.createWorldV2({ seed: 42, villageCount: 1 }), v = w.villages[0]; E.bindProductionActs(w);
    v.storage = { fish: 0 }; v.treasury = {}; v.counts = { fisher: opt.fishers != null ? opt.fishers : 1 };
    v._fishOutLast = opt.Q != null ? opt.Q : 1e4; v._t312Cells = 400; v._t312InflowToday = 0;
    for (const p of v.npcs) p._fd = 0; v.npcs[0]._fd = 3;
    const isW = (x, y) => opt.water(Math.floor(x / SZ), Math.floor(y / SZ));
    const vil = { name: opt.name || '어촌시험', ccx: CX, ccy: CY, econ: v, npcPids: [], _jobSites: { day: 7, tmul: 1, fisher: [opt.site ? { x: opt.site * SZ + 16, y: CY * SZ + 16 } : { x: CX * SZ + 16, y: CY * SZ + 16 }], lumberjack: [], miner: [], forager: [], hunter: [] } };
    state.deps = { moveSpeed: 8, dayPhaseRatio: 0.7, players: new Map(), isWaterTileLocal: isW,
      t1610DiscStock: (cx, cy, now) => F.discStock(cx, cy, now), t1610DrawProp: (cx, cy, stock, now) => F.drawProp(cx, cy, stock, now),
      t1659KeysStock: (keys, now) => F.keysStock(keys, now), t1659DrawKeys: (keys, stock, now) => F.drawPropKeys(keys, stock, now) };
    if (opt.spot) state.deps.t312FishSpotAt = () => opt.spot;   // 물 자리(T1217 하네스 꼴 — 지형 없는 픽스처)
    state.dayMs = DAY; state.zoneId = 'hanbando';
    F.setWaterFn((x, y) => opt.water(x, y));
    if (opt.s != null) { const RS = V._t1659Reach(vil); for (const g of RS.groups) for (let i = 0; i < g.n; i++) F.fishCells.set(g.xy[2 * i] + '_' + g.xy[2 * i + 1], { s: opt.s * K, t: NOW }); }
    return { v, vil };
  }
  const pond = (x0, x1, y0, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  // 하루 한 번(T1217 켬 정본 자리 `_t1217Day`) — 곳간 · 장부 kg · 그 마을 표본(사람-날 끝)
  const day1 = (f, day) => {
    const mine = () => (V.t1217Stat().samples || []).filter((x) => x.v === f.vil.name);
    const n0 = mine().length, a = V.t1659Stat(), r = V._t1217Day(f.vil, day), b = V.t1659Stat();
    const rows = mine().slice(n0);   // 이 부름이 더한 줄(같은 마을 이름 · 솎기 전 — 마을마다 256 줄 아래)
    return { got: (r && r.got) || 0, kg: b.kg - a.kg, fishN: b.fishN - a.fishN, rest: f.v._t1217Rest, rows, hW: rows.reduce((s, x) => s + x.hW, 0), calls: b.calls - a.calls };
  };

  if (mode === 'free') {
    chk('ⓞ 팔이 섰다 — T1217 켬 · reach 켬 · 일괄 하루가 닿는 물에서 잡는다(T1217 버킷 장부는 안 쓴다)', () => {
      assert.strictEqual(E.T1217_MARGIN, true); assert.strictEqual(V._t1217On(), true); assert.strictEqual(V.t1659Stat().on, true);
      reset(); const f = fx({ water: pond(56, 60, 48, 52), s: 0.8 }); const r = day1(f, 7);
      assert(r.calls === 1 && r.kg > 0, '닿는 물에서 잡았다: ' + JSON.stringify(r)); assert.strictEqual(F.fishBuckets.size, 0, '버킷 장부는 안 건드린다');
      assert(Math.abs(f.v.storage.fish + (f.v.treasury.fish || 0) - r.got) < 1e-9, '곳간 = 돌려준 것');
    });
    chk('① 닿는 물이 두 배면 잡이가 는다 — 물 칸 두 배(같은 거리 · 같은 재고 비) · 같은 물에 재고 두 배', () => {
      const run = (water, s) => { reset(); return day1(fx({ water, s, fishers: 2 }), 7).kg; };
      const a = run(pond(56, 58, 49, 51), 0.4), b = run(pond(56, 58, 46, 54), 0.4);   // 9칸 ↔ 27칸(물가 거리 같음)
      assert(a > 0 && b > a * 1.05, `물 칸이 늘면 더 잡는다: ${a} → ${b}`);
      const c = run(pond(56, 58, 49, 51), 0.3), d = run(pond(56, 58, 49, 51), 0.6);
      assert(c > 0 && d > c * 1.05, `재고가 두 배면 더 잡는다: ${c} → ${d}`);
    });
    chk('② 재고 비 0.9 → 0.5 → 0.1: 하루 잡이가 이어지게 줄고(튀는 자리 0) 어부가 스스로 일찍 멈춘다(한 시간 값 ≤ 쉰 값)', () => {
      const run = (s) => { reset(); return day1(fx({ water: pond(56, 60, 48, 52), s, fishers: 4 }), 7); };   // 작은 못(25칸) · 넷 — 낚는 만큼 그날 물이 얕아진다
      const hi = run(0.9), mid = run(0.5), lo = run(0.1);
      assert(hi.kg > mid.kg && mid.kg > lo.kg, `잡이가 준다: ${hi.kg} · ${mid.kg} · ${lo.kg}`);
      assert(hi.hW > mid.hW && mid.hW > lo.hW, `일찍 멈춘다(일한 시간): ${hi.hW} · ${mid.hW} · ${lo.hW}`);
      assert(lo.rows.length === 4 && lo.rows.every((x) => x.why === 'margin' && x.hW === 0), '얕은 물에서는 첫 시부터 한 시간 값 ≤ 쉰 값으로 쉰다: ' + JSON.stringify(lo.rows));
      assert(hi.rows.filter((x) => x.why === 'margin' && x.hW > 0).length >= 1, '찬 물에서도 낚다가 물이 얕아지면 스스로 멈춘다: ' + JSON.stringify(hi.rows.map((x) => [x.why, x.hW])));
      assert(lo.rows[0].kgH <= lo.rows[0].hStar + 1e-9, `멈춘 자리: 기대 kg/시 ${lo.rows[0].kgH} ≤ h* ${lo.rows[0].hStar}`);
      // 훑기 — 0.9 에서 0.1 까지 0.02 걸음: 잡이가 늘지 않고(재고가 줄면) · 이웃 걸음 차 ≤ 짐 하나(몸은 쪼갤 수 없다)
      const cap = require(path.join(ROOT, 'server', 'carry')).CFG.CAP_KG, kg = [], hw = [];
      for (let i = 0; i <= 40; i++) { const r = run(0.9 - 0.02 * i); kg.push(r.kg); hw.push(r.hW); }
      //   허용: 오르막은 온전한 마리 하나(이 픽스처에서 가장 큰 종 2.5 kg = 짐의 1/10)까지 · 이웃 걸음 차는 짐 반(마리 · 짐 알갱이) — 0.02 걸음의 물 차는 25칸 × 0.02 × 7.55 kg ≈ 3.8 kg
      for (let i = 1; i < kg.length; i++) {
        assert(kg[i] <= kg[i - 1] + 0.1 * cap + 1e-9, `재고가 줄었는데 더 잡았다 ${i}: ${kg[i - 1]} → ${kg[i]}`);
        assert(kg[i - 1] - kg[i] <= 0.5 * cap + 1e-9, `하루 잡이 튐 ${i}: ${kg[i - 1]} → ${kg[i]} (짐 ${cap})`);
      }
      assert(kg[0] - kg[kg.length - 1] > 2 * cap, '훑기가 넓다(자명 통과 아님): ' + kg[0] + ' → ' + kg[kg.length - 1]);
    });
    chk('③ 마을 낚시 몫 mQ 를 두 배로 바꿔도 잡이가 같다 · 그 몫을 넘겨 잡는다', () => {
      const run = (Q) => { reset(); const f = fx({ water: pond(56, 60, 46, 54), s: 0.8, fishers: 3, Q }); const r = day1(f, 7); return { kg: r.kg, got: r.got }; };
      const a = run(2), b = run(4);
      assert(a.got > 4, `몫(2 단위)을 넘겨 잡았다: ${a.got}`);
      assert.strictEqual(b.kg, a.kg, `몫 두 배 → 잡이 같음: ${a.kg} ↔ ${b.kg}`);
    });
    chk('ⓢ 표본 — 사람-날마다 마을 · h*(kg/시 · 쉰 값 ÷ (한 단위 값 × 단위/kg)) · 솎아도 마을마다 선다', () => {
      reset(); const f = fx({ water: pond(56, 60, 46, 54), s: 0.5, fishers: 3 }); const r = day1(f, 7);
      assert.strictEqual(r.rows.length, 3, '사람마다 한 줄');
      for (const x of r.rows) {
        assert(typeof x.hStar === 'number' && x.hStar > 0, 'h* 가 섰다');
        const back = x.L / (x.unit * x.units / x.kgF); assert(Math.abs(back - x.hStar) <= 1e-3 * x.hStar, `h* = L ÷ (unit × 단위/kg): ${back} ≉ ${x.hStar}`);
      }
      reset(); const g = fx({ water: pond(56, 60, 46, 54), s: 0.9, fishers: 2, name: '어촌솎기' });
      for (let dd = 0; dd < 300; dd++) day1(g, 100 + dd);
      const S = V.t1217Stat(), m = S.t1676[g.vil.name];
      assert(m && m.n === 600 && m.kept > 0 && m.kept < 256 && m.stride > 1, '솎음: ' + JSON.stringify(m));
      assert(S.samples.filter((x) => x.v === g.vil.name).length === m.kept, '표본 줄 = 남긴 수');
      assert(S.samples.some((x) => x.v === g.vil.name && x.day >= 390), '판 끝까지 고르게');
    });
  } else {   // fp — 하루 지문(④): 켬 손잡이 조합마다 같은 장면의 곳간 · 장부 · 통계
    const scenes = [];
    for (const [nm, water, s, n, site] of [['a', pond(56, 60, 46, 54), 0.7, 2, 55], ['b', (x) => x >= 55, 0.4, 3, 54]]) {
      reset(); const f = fx({ water, s, fishers: n, name: '지문' + nm, site, spot: { water: true, kind: 'river', u: 0.5, depth01: 0, flow01: 0.5, seam01: 0, conflu: 0, halfWidth: 64 } });   // 물가 현장(T1217 길은 현장 곁 물에서)
      const g1 = E.T1217_MARGIN ? V._t1217Day(f.vil, 7) : V._t1202FishBatch(f.vil, 7);
      const g2 = E.T1217_MARGIN ? V._t1217Day(f.vil, 8) : V._t1202FishBatch(f.vil, 8);
      scenes.push({ g1, g2, fish: f.v.storage.fish, rest: f.v._t1217Rest == null ? null : f.v._t1217Rest, cells: [...F.fishCells].sort().map(([k, r]) => k + ':' + r.s.toFixed(9)).join(','),
        buckets: [...F.fishBuckets].sort().map(([k, r]) => k + ':' + r.s.toFixed(9)).join(',') });
    }
    const st = V.t1217Stat(), s59 = V.t1659Stat();
    delete s59.on;   // 손잡이 글자 칸(팔이 켜졌나)은 지문에서 뺀다 — 값 · 장부 · 통계만
    const full = JSON.stringify({ scenes, t1217: st, t1659: s59 });
    out.push({ name: 'fp', ok: true, fp: require('crypto').createHash('sha256').update(full).digest('hex'), fishN: st.fishN, kg59: s59.kg, len: full.length, t1676: 't1676' in st });
  }
  process.stdout.write('@@RESULT ' + JSON.stringify(out) + '\n');
  process.exit(0);
}

// ───────────────────────── 본체
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + (e && e.stack ? e.stack.split('\n').slice(0, 2).join(' | ') : e)); } }
const KNOBS = ['T1610_FISH_ONCE', 'T1610_FISH_BATCH', 'T1610_FISH_R', 'T1596_FISH_DAY', 'T1218_FISH_CANON', 'T1217_MARGIN', 'T1225_FISH_CAPITAL', 'T1676_MUT', 'T1659_MUT', 'T1610_MUT', 'T1610_ROOT', 'T1676_W_MODE', 'T1659_W_MODE', 'T1610_W_MODE'];
function run(file, envX) {
  const env = { ...process.env, ...envX }; for (const k of KNOBS) if (!(k in envX)) delete env[k];
  const r = spawnSync(process.execPath, [file, '--worker'], { cwd: ROOT, env, encoding: 'utf8', timeout: 400000 });
  const m = /@@RESULT (.*)/.exec(r.stdout || ''); assert(m, '워커가 결과를 못 냈다: ' + (r.stderr || '').slice(-400));
  return JSON.parse(m[1]);
}
const reds = (res) => res.filter((x) => !x.ok).map((x) => x.name.split(' ')[0]);
const BASE = { T1596_FISH_DAY: '1', T1610_FISH_ONCE: '1', T1218_FISH_CANON: '1' };
const ON_ENV = { ...BASE, T1676_W_MODE: 'free', T1217_MARGIN: '1', T1610_FISH_BATCH: 'reach-free' };
for (const x of run(SELF, ON_ENV)) t('reach-free ' + x.name, () => assert(x.ok, x.msg));
const fpx = (envX) => run(SELF, { ...BASE, T1676_W_MODE: 'fp', ...envX })[0], fp = (envX) => fpx(envX).fp;
t("④ T1217 켬: 손잡이 끔 · 'reach' · '1' 의 하루 지문이 같다(T1217 길 그대로)", () => {
  const X = fpx({ T1217_MARGIN: '1' }), off = X.fp;
  assert(X.fishN > 0 && X.len > 1000 && X.t1676 === false, '[전제] T1217 길이 잡았다 · 표본 칸 없음: ' + JSON.stringify(X));
  assert.strictEqual(fp({ T1217_MARGIN: '1', T1610_FISH_BATCH: 'reach' }), off); assert.strictEqual(fp({ T1217_MARGIN: '1', T1610_FISH_BATCH: '1' }), off);
});
t("④ T1217 끔: 'reach-free' = 'reach' (하루 지문 · 장부 · 통계 글자 그대로)", () => {
  const X = fpx({ T1610_FISH_BATCH: 'reach' }), a = X.fp; assert(X.kg59 > 0, '[전제] reach 가 잡았다: ' + JSON.stringify(X));
  assert.strictEqual(fp({ T1610_FISH_BATCH: 'reach-free' }), a);
});
const T1659 = path.join(__dirname, 'test-t1659-fish-reach.js'), T1610 = path.join(__dirname, 'test-t1610-fish-once.js');
t('④ 끔 = 종전 바이트 — T1610 하네스 끔 워커(옛 제품 지문) · T1659 하네스 reach 워커가 다 초록', () => {
  assert.deepStrictEqual(reds(run(T1610, { T1610_W_MODE: 'off' })), []);
  assert.deepStrictEqual(reds(run(T1659, { ...BASE, T1659_W_MODE: 'reach', T1610_FISH_BATCH: 'reach' })), []);
});
const count = (f, s) => fs.readFileSync(path.join(ROOT, 'server', f), 'utf8').split(s).length - 1;
t('미끼 ① T1217 멈춤 술어를 끈 사본 → "②" 빨강', () => {
  assert.strictEqual(count(SITES.nostop[0], SITES.nostop[1]), 1, '바꾼 자리 1곳');
  assert.deepStrictEqual(reds(run(SELF, { ...ON_ENV, T1676_MUT: 'nostop' })), ['②']);
});
t('미끼 ② 마을 낚시 몫 mQ 를 되살린 사본 → "③" 빨강', () => {
  assert.strictEqual(count(SITES.quota[0], SITES.quota[1]), 1, '바꾼 자리 1곳');
  assert.deepStrictEqual(reds(run(SELF, { ...ON_ENV, T1676_MUT: 'quota' })), ['③']);
});
console.log(`PASS ${pass} FAIL ${fail}`);
process.exitCode = fail ? 1 : 0;
