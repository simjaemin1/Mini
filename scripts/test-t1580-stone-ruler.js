#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 3   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1580-stone-ruler.js — 돌 문턱을 저울 안 값으로 · 전환 문을 한 자로(`T1545_JOB_SCALE` '1' · '2') [T1580 2026-12-03 · S5] ==
//
// ★사건(T1569): 굶는 농촌10 의 농부 23 → 7 은 전직이었다. ① `STONE_NET` 앞 return 이 저울을 건너뛰고 need 를 채집꾼으로 정했고
//   ② 전환 문이 얻는 쪽(`_needValueOf` × h)과 잃는 쪽(`opportunityCost` · h 없음)을 다른 자로 재 ③ 하루 ~120번 돌며 이틀에 16명이 갔다.
//   켬 = 돌 · 도구 결손 몫이 채집꾼 값 · 석공 값으로 저울에 들어가고(문턱 0) 전환 문이 한 자(`_t1580Gain` · `_t1580Cost`)로 잰다.
//
// ★재는 것(작은 세계 — 아이 프로세스: 손잡이는 실을 때 읽힌다 · 미끼는 실을 때 글자를 바꾼다)
//   ⓐ 굶는 마을 · 도구 모자람 · 돌 모자람 · land.stone 0.25 · 하루 120번 문을 돌려도 농부 → 채집꾼은 도구 결손 돌 몫만큼(0 ~ 1명 — 홍수 아님) ·
//      채집꾼이 맨손 농부로 빨려 나가지 않는다(채집꾼 수가 바닥으로 안 떨어진다). 손잡이 '1' · '2' 둘 다.
//   ⓑ 이어짐 · 부호 — 돌 재고 (결손 × 0.2 + 1) → 0 을 1 % 걸음으로 훑으면 채집 값은 단조 비증가 · 튀는 자리 0(걸음당 < 5 %) ·
//      돌 0 이면 문이 채집꾼으로 몇 명 보내되 몫이 차면 멈춘다 · 도구 재고 ↑ → 돌 프리미엄 ↓ · 석공 값 ↓.
//   ⓒ 끔 = 바이트 같음 — 5마을 300날 econ 지문이 갈라진 main(`git merge-base HEAD origin/main` 워크트리)과 같다.
//   미끼 둘: (1) 돌 그물 앞 return 을 켬에서도 타는 사본 → ⓐ · (2) 전환 문 얻는 쪽을 옛 자(`_needValueOf` × h)로 잰 사본 → ⓐ
//   미끼 셋째(T1602): (3) `_t1602ItemVal` 의 먹는 값을 되돌린 사본(`const eat = storageFoodPer(v, r) * W('food');` → `const eat = 0;`) → ⓓ 가 빨강 · ⓕ(어부 · 사냥은 ① 을 안 탄다)는 초록.
//
// ★[T1602 2026-12-04 · S5] 켬('1' · '2')에서만 — 저울이 직업 값을 그 마을에서 실제로 난 것의 쓸모로 읽는다(`sim/economy-sim.js` allocRealCandidates 위 머리말).
//   ① 채집 · 농부의 실현 값 = 품목마다 max(먹는 값 `storageFoodPer × W('food')`, 그 항의 종전 값식) · 농부 항에 낟알 셋  ② 실현과 땅 식(폴백 gain)을 s = m ÷ (m + 1) 로 잇기
//   ③ `_ratCandsOf` 땅 식 채집 먹을 것을 w('food') 로. 까닭: 굶는 마을에서 채집 값이 채소 시세(1 근처)로 재져 실현의 0.07 배로 눌려 저울이 채집꾼을 밭으로 다 옮겼다.
//   ⓓ 굶는 마을(곳간 0 · h 큼 · 채소 시세 1 · 식량 시세 150 · 채집꾼이 실제로 먹을 것을 냄 · 도구 모자람)에서 (가) 문을 열흘 돌려도 채집꾼이 바닥으로 안 떨어진다
//      (나) 피커 저울(`_t1545Ranked`)이 채집꾼을 농부의 0.3 배 아래로 안 매긴다(T1602 앞 0.03 배) (다) `allocRealCandidates` 가 매긴 채집 1인 값 ÷ (실현 먹을 것 × W('food') × period) ∈ [0.5, 2]
//      (땅 식 gain 은 종전 자(채소 시세)로 실현의 0.07 배를 넣는다 — 그 식이 ② 로 섞여도 값이 실현 쪽에 붙어야 한다). '1' · '2' 둘 다.
//   ⓔ 이어짐 — 채집꾼 수 0 → 1 → 2(T1226 꺼짐 = m = n)에서 값이 s 로 이어진다(n=0 은 gain 그대로 · n=1 은 (실현 + gain) ÷ 2 · n=2 는 (2 실현 + gain) ÷ 3 — 실현은 하네스가 낟알 · 열매 값을 직접 셈) ·
//      W('food') 를 1 % 걸음으로 훑으면(gain 은 ③ 처럼 W('food') 에 비례) 채집 값이 단조 비감소 · 걸음당 튐 < 5 %.
//   ⓕ 어부 · 사냥꾼은 ① 을 안 탄다(`_T1602_JOBS`) — 같은 입력에서 값 = s × (q ÷ n × 종전 값식 × period) + (1 − s) × gain(하네스가 직접 셈 · ② 는 모든 직업에 걸리니 s 로 섞는다) ·
//      그 입력은 ① 을 걸면 값이 갈리게(먹는 값 > 시장 값) 잡았다 — 거짓으로 `_T1602_JOBS` 를 바꾼 사본이 아니라 종전 식을 하네스가 센다.
//   ⚠[T1602 가 켬 '1' 도 바꾼다는 카드 약속] t1545 · t1555 하네스를 새 약속에 맞춘 자리는 그 파일 머리에 적었다.
//
// 실행: node scripts/test-t1580-stone-ruler.js     env: T1580_MAIN(대조 나무 · 기본 = merge-base 워크트리)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const WD = fs.mkdtempSync(path.join(os.tmpdir(), 't1580-'));

// ── 아이 ──
if (process.env.T1580_CHILD) {
  const tree = process.env.T1580_TREE || ROOT;
  const MUT = process.env.T1580_MUT ? JSON.parse(process.env.T1580_MUT) : null;
  if (MUT) {
    const Module = require('module'); const _c = Module.prototype._compile; const SIM = path.join('sim', 'economy-sim.js');
    Module.prototype._compile = function (content, filename) {
      if (filename.endsWith(SIM)) { const n = content.split(MUT[0]).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n })); process.exit(0); } content = content.replace(MUT[0], MUT[1]); globalThis.__mutN = n; }
      return _c.call(this, content, filename);
    };
  }
  const E = require(path.join(tree, 'sim', 'economy-sim.js'));
  const out = { mut: globalThis.__mutN || 0 };
  const mode = process.env.T1580_CHILD;
  const recount = (v) => { for (const k in v.counts) v.counts[k] = 0; for (const n of v.npcs) v.counts[n.currentJob] = (v.counts[n.currentJob] || 0) + 1; };
  //   굶는 마을 — 곳간 0 · 도구 0 · 돌 0 · land.stone 0.25 · 농부 20 · 사냥꾼 9 · 채집꾼 10 · 나무꾼 1(자리 안)
  const mkV = (stone) => {
    const v = E.createVillage({ name: '시험', initialPop: 40, fertility: 1, water: 0, game: 0.6, wood: 1, ore: 0.5, stone: 0.25 });
    for (const k in v.storage) v.storage[k] = 0;
    v.storage.stone = stone || 0; v.storage.food = +(process.env.T1580_FOOD || 0);
    let i = 0; for (const n of v.npcs) { n.currentJob = i < 20 ? 'farmer' : (i < 29 ? 'hunter' : (i < 39 ? 'forager' : 'lumberjack')); n.lastJobChangeDay = -999; i++; }
    recount(v); return v;
  };
  const W = (v) => ({ picker: 'rational', day: 100, villages: [v] });
  if (mode === 'door') {
    const v = mkV(+(process.env.T1580_STONE || 0)), w = W(v), c0 = Object.assign({}, v.counts);
    out.c0 = { farmer: c0.farmer, forager: c0.forager }; out.gap = Math.max(0, E.toolDepCount ? 0 : 0);
    let moved = 0, toForager = 0, minForager = c0.forager;
    for (let k = 0; k < 120; k++) {
      for (const n of v.npcs) n.lastJobChangeDay = -999;
      const b = v.counts.forager || 0, J0 = v.npcs.map((n) => n.currentJob); E._autoSwitchJobForTest(v, 100, w);
      const a = v.counts.forager || 0; if (a < b) moved++;
      v.npcs.forEach((n, i) => { if (J0[i] === 'farmer' && n.currentJob === 'forager') toForager++; });
      minForager = Math.min(minForager, a);
    }
    out.c1 = {}; for (const k in v.counts) if (v.counts[k] !== (c0[k] || 0)) out.c1[k] = v.counts[k] - (c0[k] || 0);
    out.toForager = toForager; out.fromForager = moved; out.minForager = minForager;
  } else if (mode === 'run') {
    const V2 = require(path.join(tree, 'sim', 'economy-sim-v2.js'));
    const w = V2.createWorldV2({ seed: 42, villageCount: 5, namePool: ['가', '나', '다', '라', '마'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
    for (let d = 0; d < 300; d++) V2.tickWorldV2(w);
    out.print = w.villages.map((v) => [v.name, v.npcs.length, JSON.stringify(Object.keys(v.counts || {}).sort().map((k) => [k, v.counts[k]])), Math.round((E.totalFoodEquivalent(v) || 0) * 1000)].join(':')).join('|');
    out.pop = w.villages.reduce((s, v) => s + v.npcs.length, 0);
  } else if (mode === 'sweep') {
    const v = mkV(0), w = W(v), h = E.t1545Hunger(v);
    const oracle = E.JOBS && E.JOBS.farmer; void oracle;
    // 도구 결손 = 도구 쓰는 일꾼 − 도구 재고(곳간 0 이라 일꾼 수) — 재고 칸을 0 에서 채워 가며 본다
    const wf = (k) => 1; const wfn = (r) => 1; void wf; void wfn;
    const ww = (r) => 1;
    const gap = v.npcs.filter((n) => E.JOBS[n.currentJob] && E.JOBS[n.currentJob].toolDependent).length;
    out.gapN = gap; out.h = h;
    const S = []; for (let s = gap * 0.2 + 1; s > 0.01; s *= 0.99) S.push(s); S.push(0);
    out.vals = S.map((s) => { v.storage.stone = s; return [s, E.t1580Val(v, 'forager', ww, h, 0, 1)]; });
    // 도구 재고 부호
    v.storage.stone = 0;
    const sg = []; for (const t of [0, gap * 0.25, gap * 0.5, gap * 0.75, gap]) { v.storage.tool = t; sg.push([t, E.t1580Val(v, 'forager', ww, h, 0, 1), E.t1580Val(v, 'mason', ww, h, 0, 1)]); }
    out.tool = sg; v.storage.tool = 0;
    // 문 — 돌 0 · 도구 모자람: 반복 호출로 채집꾼이 몇 명 늘고 멈추는가(먼저 채집꾼을 0 으로 비워 농부로 돌린다)
    v.storage.stone = 0;
    for (const n of v.npcs) if (n.currentJob === 'forager') n.currentJob = 'farmer'; recount(v);
    const grow = []; const wd = W(v);
    for (let k = 0; k < 160; k++) { for (const n of v.npcs) n.lastJobChangeDay = -999; E._autoSwitchJobForTest(v, 100, wd); if (k % 40 === 39) grow.push(v.counts.forager || 0); }
    out.grow = grow; out.fAfter = v.counts.farmer;
  } else if (mode === 'starve' || mode === 'cont' || mode === 'oldjobs') {   // ★[T1602 ⓓ ⓔ ⓕ] 굶는 마을 · 실현 EMA 와 그날 산출 버퍼(`dailyProductionBuf`)를 같은 값으로 넣는다(접어도 안 변한다)
    const PR = { food: 150, vegetable: 1, herb: 1, meat: 1, hide: 1, fish: 1, wood: 1, stone: 1, fruit: 1, mushroom: 1, chestnut: 1, walnut: 1, honey: 1, grape: 1, wheat: 1, rice: 1, barley: 1 };
    const mk2 = (nf, nh, nfo) => {
      const v = E.createVillage({ name: '시험', initialPop: 40, fertility: 1, water: 0.5, game: 0.6, wood: 1, ore: 0.5, stone: 0.25 });
      for (const k in v.storage) v.storage[k] = 0;
      let i = 0; for (const n of v.npcs) { n.currentJob = i < nf ? 'farmer' : (i < nf + nh ? 'hunter' : (i < nf + nh + nfo ? 'forager' : 'lumberjack')); n.lastJobChangeDay = -999; i++; }
      recount(v); return v;
    };
    const FOOD_ITEMS = (v, y) => Object.keys(y).filter((r) => r !== 'pebble' && r !== 'twig' && r !== 'stone');
    if (mode === 'starve') {
      const v = mk2(4, 9, 14), N = 14, y = E.foragerYieldsFor(v), e = {};
      for (const r of FOOD_ITEMS(v, y)) e[r] = y[r] * N;       // 채집꾼 14 명이 하루에 낸 것(1인 = 노란 열매 · 채소 · 버섯 …)
      e.food = 4 * 1.5; e.wheat = 4 * 0.5; e.meat = 9;           // 농부 4 · 사냥꾼 9
      const wd = { picker: 'rational', day: 100, villages: [v], priceFn: () => PR };   // 식량 시세 150(곳간 바닥) · 채소 1 근처
      out.c0 = v.counts.forager; out.h = E.t1545Hunger(v);
      let minF = 99;
      for (let d = 0; d < 10; d++) {
        wd.day = 100 + d; v._allocEma = Object.assign({}, e); v.dailyProductionBuf = Object.assign({}, e); v._allocDay = wd.day - 1;
        for (const n of v.npcs) n.lastJobChangeDay = -999;
        E._autoSwitchJobForTest(v, wd.day, wd); minF = Math.min(minF, v.counts.forager || 0);
      }
      out.minF = minF; out.fEnd = v.counts.forager;
      // 피커 저울 — 농부 자리가 열린 새 마을(위 문이 사람을 옮겨 놓았으니 처음 모양으로 다시)
      const u = mk2(4, 9, 14); u._allocEma = Object.assign({}, e); u.dailyProductionBuf = Object.assign({}, e); u._allocDay = 99;
      const wu = { picker: 'rational', day: 100, villages: [u], priceFn: () => PR };
      const R = E._t1545Ranked(u, wu, u.counts, Math.max(0.3, (u.land.fertility + u.land.wood + u.land.stone) / 3), E.jobCapacity(u), E.t1545Hunger(u));
      const rv = {}; for (const c of R) rv[c[0]] = c[1];
      out.rankF = rv.forager || 0; out.rankFarm = rv.farmer || 0;
      // 1인 값 ÷ (실현 먹을 것 × W('food') × period) — 같은 자
      const t = mk2(4, 9, 14); t._allocEma = Object.assign({}, e); t.dailyProductionBuf = Object.assign({}, e); t._allocDay = 90;
      let eat = 0; for (const r of FOOD_ITEMS(t, y)) eat += y[r] * E.storageFoodPer(t, r);
      const per = eat * PR.food * 100;
      const o = E.allocRealCandidates(t, { day: 100, villages: [t] }, [['forager', per * 0.07], ['farmer', 1000]], { period: 100, counts: t.counts, w: (r) => PR[r] || 1, forageYields: () => E.foragerYieldsFor(t), JOBS: E.JOBS });
      out.ratio = o && o[0] ? o[0][1] / per : -1; out.per = per;
    } else if (mode === 'cont') {
      const v = mk2(4, 9, 14), y = E.foragerYieldsFor(v);
      const mix = FOOD_ITEMS(v, y);
      const run = (n, f, G) => {   // 채집꾼 n 명 · 1인 실현 = y · 식량 시세 f · 땅 식 G → 채집 값
        const t = mk2(4, 9, 14); const e = {}; for (const r of mix) e[r] = y[r] * n; t._allocEma = e; t.dailyProductionBuf = Object.assign({}, e); t._allocDay = 90;
        const W = (r) => r === 'food' ? f : (PR[r] || 1);
        const cnt = Object.assign({}, t.counts, { forager: n });
        const o = E.allocRealCandidates(t, { day: 100, villages: [t] }, [['forager', G]], { period: 100, counts: cnt, w: W, forageYields: () => E.foragerYieldsFor(t), JOBS: E.JOBS });
        return o && o[0] ? o[0][1] : null;
      };
      // 하네스가 직접 센 1인 실현 값 = Σ y × max(먹는 값 · 채소 + 0.6 약초 시장 값) × period (돌 항 0)
      const t0 = mk2(4, 9, 14);
      const real = (f) => { let s = 0; for (const r of mix) s += y[r] * Math.max(E.storageFoodPer(t0, r) * f, 1 + 0.6 * 1); return s * 100; };
      out.G = 3000; out.real150 = real(150);
      out.v = [0, 1, 2].map((n) => run(n, 150, 3000));
      // 훑기 — f 20 → 400 을 1 % 걸음(G 는 ③ 처럼 f 에 비례)
      const S = []; for (let f = 20; f < 400; f *= 1.01) S.push(f);
      out.sw = S.map((f) => [f, run(10, f, 20 * (f + 0.6))]);
    } else {
      const v = mk2(4, 9, 14), n = 9;
      const q = { fish: 3.3, meat: 4.1 }; const G = { fisher: 5000, hunter: 7000 };
      const out2 = {};
      for (const job of ['fisher', 'hunter']) {
        const t = mk2(4, 9, 14); const res = job === 'fisher' ? 'fish' : 'meat';
        t._allocEma = { [res]: q[res] }; t.dailyProductionBuf = { [res]: q[res] }; t._allocDay = 90;
        const cnt = Object.assign({}, t.counts, { [job]: n });
        const o = E.allocRealCandidates(t, { day: 100, villages: [t] }, [[job, G[job]]], { period: 100, counts: cnt, w: (r) => PR[r] || 1, forageYields: () => E.foragerYieldsFor(t), JOBS: E.JOBS });
        const sOld = n / (n + 1);
        const oldForm = (q[res] / n) * (job === 'fisher' ? PR.fish : PR.meat + 0.3 * PR.hide) * 100;   // 종전 식(q ÷ n × 값식 × period · 사냥 위험 칸 없음)
        const withT1602 = (q[res] / n) * (E.storageFoodPer(t, res) * PR.food) * 100;                 // ① 을 걸었다면(먹는 값이 이긴다)
        out2[job] = { got: o && o[0] ? o[0][1] : null, want: sOld * oldForm + (1 - sOld) * G[job], alt: sOld * withT1602 + (1 - sOld) * G[job] };
      }
      out.jobs = out2;
    }
  }
  process.stdout.write('\n@@' + JSON.stringify(out));
  process.exit(0);
}
const child = (mode, env, tree) => {
  const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', timeout: 600000, maxBuffer: 64 << 20,
    env: Object.assign({}, process.env, { T1580_CHILD: mode, T1580_TREE: tree || ROOT, T1545_JOB_SCALE: '', NODE_OPTIONS: '' }, env) });
  const s = String(r.stdout || ''); const i = s.lastIndexOf('@@');
  try { return JSON.parse(s.slice(i + 2)); } catch (e) { return { err: (r.stderr || '').slice(-400) }; }
};
const KN = ['1', '2'];
// ⓐ 판정(미끼도 같은 함수로 잰다) — 농부 → 채집꾼은 ≤ 1(돌 몫) · 채집꾼은 한 명도 안 빠져나간다 · 농부가 쏟아지지 않는다(순감 ≤ 2)
const aOK = (d) => d.c0 && d.toForager <= 1 && d.fromForager === 0 && d.minForager >= d.c0.forager && (d.c1.farmer || 0) >= -2;

console.log('[T1580] 돌 문턱을 저울 안 값으로 · 전환 문을 한 자로');
// ⓐ 굶는 마을 · 도구 0 · 돌 0
for (const k of KN) for (const fd of ['0', '40']) {
  const d = child('door', { T1545_JOB_SCALE: k, T1580_FOOD: fd });
  ok(d.mut === 0 && aOK(d), `ⓐ 손잡이 ${k} · 곳간 ${fd} — 굶는 마을 · 도구 0 · 돌 0 · 하루 120번 문 — 농부 → 채집꾼 ≤ 1 · 채집꾼 이탈 0(홍수 아님)`,
    d.err ? d.err : `농부→채집꾼 ${d.toForager} · 채집꾼 이탈 ${d.fromForager} · 채집꾼 최저 ${d.minForager}/${d.c0 && d.c0.forager} · 변동 ${JSON.stringify(d.c1)}`);
}
// ⓑ 이어짐 · 부호
for (const k of KN) {
  const s = child('sweep', { T1545_JOB_SCALE: k, T1580_FOOD: '0' });
  const V = (s.vals || []).map((x) => x[1]);
  let mono = true, jump = 0; for (let i = 1; i < V.length; i++) { if (V[i] < V[i - 1] - 1e-9) mono = false; jump = Math.max(jump, Math.abs(V[i] - V[i - 1])); }
  jump /= Math.max(1e-9, V[V.length - 1] - V[0]);   // 걸음 ÷ 전체 오름폭(돌 프리미엄 띠 어귀에선 밑값이 작아 상대 비가 크게 보인다 — 폭으로 잰다)
  ok(V.length > 400 && mono && V[V.length - 1] > V[0] * 1.5, `ⓑ 손잡이 ${k} — 돌 재고 ↓ 이면 채집 값 단조 비감소 · 돌 0 에서 값이 뚜렷이 오른다`, `${V.length}점 · ${(V[0] || 0).toFixed(1)} → ${(V[V.length - 1] || 0).toFixed(1)}`);
  ok(V.length > 400 && jump < 0.03, `ⓑ 손잡이 ${k} — 돌 재고 1 % 걸음에 채집 값 오름폭의 < 3 %(튀는 자리 0)`, `가장 큰 걸음 = 전체 오름폭의 ${(jump * 100).toFixed(2)} %`);
  const T = s.tool || []; let dn = T.length > 2;
  for (let i = 1; i < T.length; i++) if (!(T[i][1] < T[i - 1][1] && T[i][2] < T[i - 1][2])) dn = false;
  ok(dn, `ⓑ 손잡이 ${k} — 도구 재고 ↑ → 채집 돌 프리미엄 ↓ · 석공 값 ↓(부호)`, T.map((x) => `${x[0]}:${x[1].toFixed(0)}/${x[2].toFixed(0)}`).join(' '));
  const G = s.grow || [];
  ok(G.length === 4 && G[0] >= 1 && G[3] === G[2] && G[3] < 20, `ⓑ 손잡이 ${k} — 돌 0 · 채집꾼 0 에서 문이 채집꾼을 보내고(≥ 1) 몫이 차면 멈춘다(마지막 두 표본 같음)`, `채집꾼 ${JSON.stringify(G)}`);
}
// ⓓ ⓔ ⓕ [T1602] 굶는 마을의 채집 값 · 이어짐 · 어부 사냥은 종전 길
const T26 = { T1226_JOB_FLEX: '' };   // T1226 꺼짐 = m = n
// ⓓ 판정(미끼도 같은 함수로 잰다) — (가) 열흘 문을 돌려도 채집꾼이 c0 − 2 아래로 안 떨어진다 (나) 저울이 채집꾼을 농부의 0.3 배 아래로 안 매긴다 (다) 1인 값 ÷ 실현 먹을 것 값 ∈ [0.5, 2]
const dOK = (d) => d.c0 > 0 && d.minF >= d.c0 - 2 && d.minF >= 1 && d.rankFarm > 0 && d.rankF >= 0.3 * d.rankFarm && d.ratio >= 0.5 && d.ratio <= 2;
for (const k of KN) {
  const d = child('starve', Object.assign({ T1545_JOB_SCALE: k }, T26));
  ok(d.mut === 0 && dOK(d), `ⓓ 손잡이 ${k} — 굶는 마을(h 큼 · 식량 시세 150 · 채소 1)이 채집꾼을 밭으로 다 옮기지 않는다 · 1인 값 ÷ 실현 먹을 것 값 ∈ [0.5, 2]`,
    d.err ? d.err : `채집꾼 ${d.c0} → 열흘 최저 ${d.minF} · 끝 ${d.fEnd} · h ${Math.round(d.h)} · 저울 채집 ÷ 농부 ${(d.rankF / d.rankFarm).toFixed(2)} · 값 비 ${(d.ratio || 0).toFixed(3)}`);
}
// ⓔ 이어짐 — n = 0 · 1 · 2 와 W('food') 훑기
const eOK = (d) => {
  if (!d.v || d.v.some((x) => x == null)) return false;
  const P = d.real150, G = d.G, near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
  return near(d.v[0], G) && near(d.v[1], (P + G) / 2) && near(d.v[2], (2 * P + G) / 3);
};
const eSweep = (d) => {
  const V = (d.sw || []).map((x) => x[1]); let mono = true, jump = 0;
  for (let i = 1; i < V.length; i++) { if (V[i] < V[i - 1] - 1e-9) mono = false; jump = Math.max(jump, Math.abs(V[i] - V[i - 1]) / Math.max(1e-9, V[i - 1])); }
  return { n: V.length, mono, jump };
};
for (const k of KN) {
  const d = child('cont', Object.assign({ T1545_JOB_SCALE: k }, T26));
  ok(d.mut === 0 && eOK(d), `ⓔ 손잡이 ${k} — 채집꾼 0 → 1 → 2 에서 채집 값이 s = m ÷ (m + 1) 로 이어진다(0 = gain 그대로 · 1 = (실현 + gain) ÷ 2 · 2 = (2 실현 + gain) ÷ 3)`,
    d.err ? d.err : `값 ${(d.v || []).map((x) => Math.round(x)).join(' / ')} · 하네스가 센 1인 실현 ${Math.round(d.real150)} · gain ${d.G}`);
  const q = eSweep(d);
  ok(q.n > 300 && q.mono && q.jump < 0.05, `ⓔ 손잡이 ${k} — W('food') 1 % 걸음으로 훑으면 채집 값 단조 비감소 · 걸음당 튐 < 5 %`, `${q.n}점 · 가장 큰 걸음 ${(q.jump * 100).toFixed(2)} %`);
}
// ⓕ 어부 · 사냥은 종전 길(① 을 안 탄다) — 직접 센 값 = s × 종전 식 + (1 − s) × gain · 그 입력은 ① 을 걸면 갈린다
const fOK = (d) => { if (!d.jobs) return false; for (const j of ['fisher', 'hunter']) { const x = d.jobs[j]; if (!(x && x.got != null && Math.abs(x.got - x.want) <= 1e-9 * Math.max(1, x.want) && Math.abs(x.alt - x.want) > 0.1 * x.want)) return false; } return true; };
for (const k of KN) {
  const d = child('oldjobs', Object.assign({ T1545_JOB_SCALE: k }, T26));
  const J = d.jobs || {};
  ok(d.mut === 0 && fOK(d), `ⓕ 손잡이 ${k} — 어부 · 사냥꾼은 ① 을 안 탄 종전 값(q ÷ n × 값식 × period 를 s 로 땅 식에 이은 것)과 같다(① 을 걸면 갈리는 입력)`,
    d.err ? d.err : ['fisher', 'hunter'].map((j) => J[j] ? `${j} ${J[j].got != null ? J[j].got.toFixed(2) : '?'} = ${J[j].want.toFixed(2)} (① 걸면 ${J[j].alt.toFixed(0)})` : j).join(' · '));
}
// ⓒ 끔 = main
let MAIN = process.env.T1580_MAIN;
if (!MAIN) {
  MAIN = path.join(WD, 'main');
  const base = execFileSync('git', ['-C', ROOT, 'merge-base', 'HEAD', 'origin/main'], { encoding: 'utf8' }).trim();
  execFileSync('git', ['-C', ROOT, 'worktree', 'add', '--detach', MAIN, base], { stdio: 'ignore' });
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(MAIN, 'node_modules'));
}
const A = child('run', {}), M = child('run', {}, MAIN);
ok(A.print && A.print === M.print, 'ⓒ 끔 = 갈라진 main — 5마을 300날 세계 지문(사람 · 직업 수 · 곳간)이 같다', A.print === M.print ? `사람 ${A.pop}` : `${(A.print || A.err || '').slice(0, 120)} ≠ ${(M.print || M.err || '').slice(0, 120)}`);
// 미끼(자명 통과 금지 · 바꾼 자리가 정확히 1)
const BA = ['if (!T1545_JOB_SCALE && STONE_NET_ON', 'if (STONE_NET_ON'];   // 돌 그물 앞 return 복원
const BB = ['const cost = T1545_JOB_SCALE ? _t1580Cost(n, v, w, _h80, counts) : opportunityCost(n, v, w);', 'const cost = opportunityCost(n, v, w);'];   // 전환 문 잃는 쪽을 옛 자(h 없음)로
{ const b = child('door', { T1545_JOB_SCALE: '1', T1580_FOOD: '0', T1580_MUT: JSON.stringify(BA) });
  ok(b.mut === 1 && !aOK(b), `미끼 돌 그물 앞 return 복원 — ⓐ 가 문다(바꾼 자리 ${b.mut})`, `농부→채집꾼 ${b.toForager} · 이탈 ${b.fromForager}`); }
{ const b = child('door', { T1545_JOB_SCALE: '1', T1580_FOOD: '0', T1580_MUT: JSON.stringify(BB) });
  ok(b.mut === 1 && !aOK(b), `미끼 전환 문 잃는 쪽 옛 자(h 없음) — ⓐ 가 문다(바꾼 자리 ${b.mut})`, `농부→채집꾼 ${b.toForager} · 이탈 ${b.fromForager}`); }
const BC = ["const eat = storageFoodPer(v, r) * W('food');", 'const eat = 0;'];   // [T1602] ① 의 먹는 값을 되돌린 사본(품목 쓸모 값이 시장 값뿐)
{ const b = child('starve', Object.assign({ T1545_JOB_SCALE: '1', T1580_MUT: JSON.stringify(BC) }, T26)), f = child('oldjobs', Object.assign({ T1545_JOB_SCALE: '1', T1580_MUT: JSON.stringify(BC) }, T26));
  ok(b.mut === 1 && !dOK(b), `미끼 ① 먹는 값 되돌림(eat = 0) — ⓓ 가 문다(바꾼 자리 ${b.mut})`, `값 비 ${(b.ratio || 0).toFixed(3)} · 저울 채집 ÷ 농부 ${(b.rankF / b.rankFarm).toFixed(2)}`);
  ok(f.mut === 1 && fOK(f), `같은 사본(① 먹는 값 되돌림 · 변경 ${f.mut}곳)에서 ⓕ(어부 · 사냥은 ① 을 안 탄다)는 초록 그대로 — 빨강은 ⓓ 한 줄`, ''); }

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
if (!process.env.T1580_MAIN) { try { execFileSync('git', ['-C', ROOT, 'worktree', 'remove', '--force', MAIN], { stdio: 'ignore' }); } catch (e) {} }
try { fs.rmSync(WD, { recursive: true, force: true }); } catch (e) {}
process.exit(fail ? 1 : 0);
