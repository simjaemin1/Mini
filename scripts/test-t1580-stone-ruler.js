#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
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

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
if (!process.env.T1580_MAIN) { try { execFileSync('git', ['-C', ROOT, 'worktree', 'remove', '--force', MAIN], { stdio: 'ignore' }); } catch (e) {} }
try { fs.rmSync(WD, { recursive: true, force: true }); } catch (e) {}
process.exit(fail ? 1 : 0);
