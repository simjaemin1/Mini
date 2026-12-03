#!/usr/bin/env node
// @regress
// @bait 2   ← [T1567] 미끼 둘 — 끔에서 새 갈래를 타는 사본(바꾼 자리 1곳) · 저울에서 걸음 값을 뺀 사본(바꾼 자리 1곳)
// === scripts/test-t1567-fish-spot.js — 어부 몸 자리 고르기 저울(T1567_FISH_SPOT · 끔 기본) =========================
//   ⓐ 빈 물 옆에 찬 물이 있으면 옮긴다(작은 세계 · 실제 생활 틱 + `_t1567Pick` · 씨 굴림이 마음 p 를 따른다)
//   ⓑ 찬 물이 너무 멀면 안 옮긴다 · 거리를 조금씩 바꾸면 옮길 마음이 이어서 바뀐다(튀는 자리 0 · 부호 · 단위를 바꿔도 같은 답)
//   ⓒ 끔 = 종전 줄과 바이트 같음(생활 틱 자취 + 씨 굴림 수 — 새 갈래를 지운 사본과 맞댄다 · env 없음 · '0' · '')
//   날짜 · 벽시계 0 — 판 시계는 주입(날 20 · 하루 1,440,000 ms).
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const VFILE = path.join(ROOT, 'server/villages.js');

// 사본 자리(정확히 1곳씩) — 워커가 제품 글자를 바꿔 싣는다
const SITES = {
  oracle: ['if (T1567_FISH_SPOT && _lifeEcon().fishActOn(vil.econ) && (npc._fishSpotX == null', 'if (false && (npc._fishSpotX == null'],     // 새 갈래를 지운 종전 글자(대조)
  offcopy: ['if (T1567_FISH_SPOT && _lifeEcon().fishActOn(vil.econ) && (npc._fishSpotX == null', 'if (_lifeEcon().fishActOn(vil.econ) && (npc._fishSpotX == null'],   // 미끼 ① 끔에서도 새 갈래
  nowalk: ['for (let i = 0; i < cands.length; i++) { const c = cands[i], t = c.d / v + c.w;', 'for (let i = 0; i < cands.length; i++) { const c = cands[i], t = c.w;'],   // 미끼 ② 걷는 값 0
};

if (process.argv.includes('--worker')) {
  const mode = process.env.T1567_T_MODE || '';
  const Module = require('module'), orig = Module._extensions['.js'];
  let rngN = 0;
  Module._extensions['.js'] = function (m, file) {
    if (file === path.join(ROOT, 'server/seed-rand.js')) {   // 씨 굴림 수를 센다(villages 가 싣는 순간 쥔 함수가 이 껍질이다)
      orig(m, file); const sr = m.exports.seedRand; m.exports.seedRand = function () { rngN++; return sr.apply(this, arguments); }; return;
    }
    const sub = SITES[process.env.T1567_T_SUB || ''];
    if (file !== VFILE || !sub) return orig(m, file);
    let src = fs.readFileSync(file, 'utf8');
    const n = src.split(sub[0]).length - 1;
    assert.strictEqual(n, 1, 'exactly one substitution site');
    src = src.replace(sub[0], sub[1]);
    process.stderr.write('T1567_SUB_SITES=' + n + '\n');
    m._compile(src, file);
  };
  const V = require('../server/villages'), P = V.__labProbe;
  const E = require('../sim/economy-sim'), E2 = require('../sim/economy-sim-v2');
  const F = require('../server/fishing');
  const out = {};

  if (mode === 'pure') {   // ⓑ 저울 — 순수 함수
    const S = P._t1567Probe.scale, v = 64 / 1000, W0 = F.CFG.WAIT_MAX_MS, Wf = F.CFG.WAIT_BASE_MS;
    // ⓐ 가까운 찬 물 → 마음 > 0
    const near = S(W0, [{ d: 200, w: Wf }], v);
    assert(near.p > 0 && near.j === 0, 'ⓐ 빈 물 옆에 찬 물이 있으면 옮길 마음이 선다');
    // ⓑ 먼 찬 물 → 0 (걷는 값이 이긴다)
    const far = S(W0, [{ d: 3000, w: Wf }], v);
    assert.strictEqual(far.p, 0, 'ⓑ 찬 물이 너무 멀면 안 옮긴다');
    assert.strictEqual(far.j, -1);
    // 튀는 자리 0: 1 px 씩 0 ~ 3000 — 이웃 차 ≤ (1 px ÷ v) ÷ W_h(립시츠) · 부호(멀수록 줄거나 같다)
    let prev = null, maxJump = 0, mono = true, zeroAt = null;
    for (let d = 0; d <= 3000; d++) {
      const p = S(W0, [{ d, w: Wf }], v).p;
      if (prev !== null) { const j = Math.abs(p - prev); if (j > maxJump) maxJump = j; if (p > prev + 1e-15) mono = false; }
      if (zeroAt === null && p === 0) zeroAt = d;
      prev = p;
    }
    const lip = (1 / v) / W0;
    assert(maxJump <= lip + 1e-12, `ⓑ 거리를 1 px 바꾸면 마음은 많아야 ${lip} 바뀐다(튄 값 ${maxJump})`);
    assert(mono, 'ⓑ 부호 — 멀수록 옮길 마음은 줄거나 같다');
    assert(Math.abs(zeroAt - v * (W0 - Wf)) <= 1, 'ⓑ 마음이 0 이 되는 거리 = 걸음 × (여기 기다림 − 저기 기다림)');
    // 부호 — 저기 기다림이 길수록 · 여기 기다림이 짧을수록 줄어든다
    assert(S(W0, [{ d: 300, w: 9000 }], v).p < S(W0, [{ d: 300, w: 6000 }], v).p, '부호 — 저기 물이 덜 찼으면 마음이 준다');
    assert(S(12000, [{ d: 300, w: 6000 }], v).p < S(W0, [{ d: 300, w: 6000 }], v).p, '부호 — 여기 물이 더 찼으면 마음이 준다');
    // 단위를 바꿔도 같은 답 — 거리를 칸(32 px)으로 · 시간을 초로
    for (const d of [0, 100, 640, 1200]) {
      const a = S(W0, [{ d, w: Wf }], v).p;
      const b = S(W0, [{ d: d / 32, w: Wf }], v / 32).p;
      const c = S(W0 / 1000, [{ d, w: Wf / 1000 }], v * 1000).p;
      assert(Math.abs(a - b) < 1e-12 && Math.abs(a - c) < 1e-12, `단위 무관 d=${d}: ${a} ${b} ${c}`);
    }
    // 코너 — 같은 물(같은 기다림) · 모든 물이 빔 · 여기 물 없음 · 후보 없음
    assert.strictEqual(S(Wf, [{ d: 32, w: Wf }], v).p, 0, '같은 원판(같은 물)이면 안 옮긴다');
    assert.strictEqual(S(W0, [{ d: 32, w: W0 }], v).p, 0, '모든 물이 비면 안 옮긴다');
    assert.strictEqual(S(Infinity, [{ d: 5000, w: Wf }], v).p, 1, '여기서 영영 안 물면 닿는 물로 간다');
    assert.strictEqual(S(W0, [], v).p, 0, '후보가 없으면 머문다');
    // 둘 가운데 걸음 + 기다림이 짧은 쪽
    assert.strictEqual(S(W0, [{ d: 900, w: Wf }, { d: 300, w: 9000 }], v).j, 1);
    out.zeroAt = zeroAt; out.maxJump = maxJump; out.near = near.p;
    console.log(JSON.stringify(out));
    return;
  }

  // ── 작은 세계 — 마을 하나 · 동서로 긴 강(가로 줄) · 북쪽 물가 줄이 영토 · 어부 몸 하나 ──
  const DAY = 1440000, D = 20; let now = D * DAY + DAY * 0.35;
  const ccx = 400, ccy = 400, X0 = 300, X1 = 560, players = new Map();
  const K = (x, y) => Math.floor(x / 32) + ',' + Math.floor(y / 32);
  const water = new Set();
  const pools = process.env.T1567_T_POOLS;   // 'a,b' — 물을 두 웅덩이로만(마음 측정용)
  if (pools) { for (const px of pools.split(',').map(Number)) for (let x = px - 4; x <= px + 4; x++) for (let y = 410; y <= 416; y++) water.add(x + ',' + y); }
  else for (let x = X0; x <= X1; x++) for (let y = 410; y <= 416; y++) water.add(x + ',' + y);
  const isW = (x, y) => water.has(K(x, y));
  const sp = { water: true, seam01: 0, conflu: false, depth01: 0, kind: 'river' };
  const deps = { players, broadcast() {}, moveSpeed: 64, dayPhaseRatio: 0.7, worldPhase: () => 0.35, anyViewerNear: () => false, isWaterTileLocal: isW,
    t312FishTargetAt: (p) => { for (let dy = 0; dy <= 96; dy += 32) if (isW(p.x, p.y + dy)) return { x: p.x, y: p.y + dy, sp }; return null; },
    t312DrawFishAt: (cx, cy, kg, t) => F.drawWholeStock(cx, cy, kg / F.CFG.KG_PER_STOCK, t) > 0 };
  P._t400Probe.setup({ deps, db: { insertVillageBuilding: () => 1 }, dayMs: DAY, epoch: 0, zoneId: 't1567', tickCtx: { now } });
  const world = E2.createWorldV2({ seed: 42, villageCount: 1 });
  E.bindProductionActs(world);
  P._t400Probe.setup({ world });
  const econ = world.villages[0]; econ.counts = { fisher: 1 };
  const terr = new Set([ccx + ',' + ccy]);
  if (pools) for (const px of pools.split(',').map(Number)) terr.add(px + ',409'); else for (let x = X0; x <= X1; x++) terr.add(x + ',409');
  const vil = { dbId: 7, name: 'fish', ccx, ccy, econ, npcPids: [1], _terrSet: terr, _farmSet: new Set(), _drySet: new Set(), _potSet: new Set(),
    _crop: new Map(), _cropClaim: new Set(), _claim: new Set(), _site: null, _houseCells: [], _granList: [], _maxRPx: 200 };
  const npc = { pid: 1, isNpc: true, simJob: 'fisher', simVillageId: 7, x: ccx * 32 + 16, y: 409 * 32 + 16, hp: 100, maxHp: 100,
    npcHomeX: ccx * 32, npcHomeY: ccy * 32, inventory: {}, simLonOff: 0 };
  players.set(1, npc);
  P._memberProbe.setup({}, [vil]);
  const empty = (cx0, cx1) => { for (let x = cx0; x <= cx1; x++) for (let y = 405; y <= 421; y++) F.fishCells.set(x + '_' + y, { s: 0, t: now }); };
  const tick = () => { const r = V.npcLifeTick(npc, now); if (npc.targetX != null) { npc.x = npc.targetX; npc.y = npc.targetY; } return r; };

  if (mode === 'trace') {   // ⓒ 생활 틱 자취(끔 · 대조 사본이 같은 글자를 내야 한다)
    const rows = [];
    for (let i = 0; i < 400; i++) {
      tick();
      if (i === 0) { const c0 = Math.floor(npc._workSite.x / 32); empty(c0 - 8, c0 + 8); }   // 일터 둘레 물을 비운다(켬이면 저울이 기울 자리)
      rows.push([i, npc._lifeAct, Math.round(npc.x), Math.round(npc.y), npc._fishSpotX, npc._fishSpotY, npc._fishT, npc._workSite && [npc._workSite.x, npc._workSite.y],
        npc._t312U || 0, JSON.stringify(npc.inventory), npc._t340 ? npc._t340.biteAt : null]);
      now += 1000;
    }
    out.rows = rows; out.rngN = rngN; out.stat = P._t1567Probe.stat();
    console.log(JSON.stringify(out));
    return;
  }
  if (mode === 'move' || mode === 'far') {   // ⓐ · ⓑ 실제 생활 틱 — 켬
    tick();   // 첫 틱이 그날 일터를 잡는다
    const ws0 = { x: npc._workSite.x, y: npc._workSite.y }, c0 = Math.floor(ws0.x / 32);
    if (mode === 'move') empty(c0 - 8, c0 + 8); else empty(c0 - 60, c0 + 60);   // ⓑ 찬 물은 60 칸(1,920 px) 밖에만 — 걸음 1,280 px 너머(빈 26 s ↔ 찬 6 s · 64 px/s)
    let moved = null;
    for (let i = 0; i < 600 && !moved; i++) { now += 1000; tick(); if (npc._workSite.x !== ws0.x || npc._workSite.y !== ws0.y) moved = { x: npc._workSite.x, y: npc._workSite.y, i }; }
    const W = (x, y) => { const t = deps.t312FishTargetAt({ x, y }); return F.expectedWaitMs(t.sp, F.stockRatioAt(Math.floor(t.x / 32), Math.floor(t.y / 32), now)); };
    out.ws0 = ws0; out.moved = moved; out.stat = P._t1567Probe.stat(); out.d = moved ? Math.hypot(moved.x - ws0.x, moved.y - ws0.y) : null;
    out.wBefore = W(ws0.x, ws0.y); out.wAfter = moved ? W(moved.x, moved.y) : null;
    if (mode === 'move') {
      assert(moved, 'ⓐ 빈 물 옆에 찬 물이 있으면 옮긴다(생활 틱)');
      assert(out.wAfter < out.wBefore, 'ⓐ 옮긴 자리의 입질 기댓값이 더 짧다');
      assert(Math.abs(npc._fishSpotX - moved.x) < 1e-9 && Math.abs(npc._fishSpotY - moved.y) < 1e-9, 'ⓐ 자리 = 일터(출근 문이 옛 앵커로 끌지 않는다)');
    } else {
      assert(out.wBefore > F.CFG.WAIT_BASE_MS, 'ⓑ [전제] 여기 물은 비었다');
      assert.strictEqual(moved, null, 'ⓑ 찬 물이 너무 멀면 안 옮긴다(생활 틱)');
      assert(out.stat.q > 10, 'ⓑ [전제] 저울이 실제로 여러 번 섰다');
    }
    console.log(JSON.stringify(out));
    return;
  }
  if (mode === 'dice') {   // ⓐ 씨 굴림이 마음 p 를 따른다 — 웅덩이 둘(빈 쪽 = 일터 · 찬 쪽 = 640 px 밖)
    tick();
    const ws0 = { x: npc._workSite.x, y: npc._workSite.y }, c0 = Math.floor(ws0.x / 32);
    empty(c0 - 6, c0 + 6);
    const sites = vil._jobSites.fisher, other = sites.find((q) => q.x !== ws0.x);
    const d = Math.hypot(other.x - ws0.x, other.y - ws0.y), v = 64 / 1000;
    const p = P._t1567Probe.scale(F.CFG.WAIT_MAX_MS, [{ d, w: F.CFG.WAIT_BASE_MS }], v).p;
    let mv = 0; const N = 400;
    for (let i = 0; i < N; i++) {
      npc._workSite = { x: ws0.x, y: ws0.y, day: D }; npc._fishSpotX = ws0.x; npc._fishSpotY = ws0.y;
      P._t1567Probe.pick(vil, npc, sites, npc._workSite, 12345, D, now + i * 1000);
      if (npc._workSite.x !== ws0.x) mv++;
    }
    out.d = d; out.p = p; out.frac = mv / N;
    assert(p > 0.2 && p < 0.8, 'ⓐ [전제] 마음이 0 과 1 사이');
    assert(Math.abs(out.frac - p) < 0.08, `ⓐ 씨 굴림의 옮긴 몫이 마음을 따른다(p ${p.toFixed(3)} · 옮김 ${out.frac})`);
    console.log(JSON.stringify(out));
    return;
  }
  throw new Error('mode?');
}

// ── 러너 ──
let pass = 0, fail = 0;
function run(mode, env = {}, sub) {
  const e = { ...process.env, ENABLE_VILLAGES: '0', VILLAGE_LIFE: '1', T312_FISH_ACT: '1', T1528_BODY_FIRST: 'fisher', T1567_T_MODE: mode, ...env };
  if (!('T1567_FISH_SPOT' in env)) delete e.T1567_FISH_SPOT;
  delete e.T1567_T_SUB; if (sub) e.T1567_T_SUB = sub;
  return spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 64 << 20 });
}
const last = (r) => JSON.parse(r.stdout.trim().split('\n').at(-1));
function check(name, fn) { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + String(e.message).split('\n')[0]); } }

check('ⓑ 순수 저울 — 가까우면 옮김 · 멀면 0 · 1 px 튀는 자리 0 · 부호 · 단위 무관', () => { const r = run('pure'); assert.strictEqual(r.status, 0, r.stderr); });
check('ⓐ 생활 틱 — 빈 물 옆 찬 물로 옮긴다(켬)', () => { const r = run('move', { T1567_FISH_SPOT: '1' }); assert.strictEqual(r.status, 0, r.stderr); assert(last(r).moved); });
check('ⓑ 생활 틱 — 찬 물이 너무 멀면 머문다(켬)', () => { const r = run('far', { T1567_FISH_SPOT: '1' }); assert.strictEqual(r.status, 0, r.stderr); });
check('ⓐ 씨 굴림 몫 = 옮길 마음(켬 · 웅덩이 둘 640 px)', () => { const r = run('dice', { T1567_FISH_SPOT: '1', T1567_T_POOLS: '400,420' }); assert.strictEqual(r.status, 0, r.stderr); });
let ref = null;
check('ⓒ [대조] 새 갈래를 지운 종전 글자의 자취', () => { const r = run('trace', {}, 'oracle'); assert.strictEqual(r.status, 0, r.stderr); assert(r.stderr.includes('T1567_SUB_SITES=1')); ref = last(r); assert(ref.rows.length === 400 && ref.rngN > 0, '[전제] 자취가 있고 씨 굴림이 있다(자명 통과 아님)'); });
for (const flag of [undefined, '0', '']) check('ⓒ 끔(' + JSON.stringify(flag) + ') = 종전 자취 바이트 같음 · 씨 굴림 수 같음', () => {
  const r = run('trace', flag === undefined ? {} : { T1567_FISH_SPOT: flag }); assert.strictEqual(r.status, 0, r.stderr);
  const o = last(r);
  assert.strictEqual(JSON.stringify(o.rows), JSON.stringify(ref.rows), '끔 = 종전 줄 그대로(자취)');
  assert.strictEqual(o.rngN, ref.rngN, '끔 = 씨 굴림 수 같음');
  assert.strictEqual(o.stat.q, 0, '끔 = 저울이 한 번도 안 선다');
});
check('ⓒ 켬은 자취가 다르다(같은 세계 · 자명 통과 아님)', () => {
  const r = run('trace', { T1567_FISH_SPOT: '1' }); assert.strictEqual(r.status, 0, r.stderr);
  assert.notStrictEqual(JSON.stringify(last(r).rows), JSON.stringify(ref.rows));
});
// 미끼 — 바꾼 자리 정확히 1곳 · 빨강이 되는 단언 줄을 이름으로
check('미끼 ① 끔에서 새 갈래를 타는 사본 → "끔 = 종전 줄 그대로(자취)" 빨강', () => {
  const r = run('trace', {}, 'offcopy'); assert.strictEqual(r.status, 0, r.stderr);
  assert(r.stderr.includes('T1567_SUB_SITES=1'), '바꾼 자리 1곳');
  let red = null; try { assert.strictEqual(JSON.stringify(last(r).rows), JSON.stringify(ref.rows), '끔 = 종전 줄 그대로(자취)'); } catch (e) { red = e.message; }
  assert(red && red.startsWith('끔 = 종전 줄 그대로(자취)'), '자취 단언이 빨강이어야 한다');
});
check('미끼 ② 저울에서 걷는 값을 뺀 사본 → "ⓑ 찬 물이 너무 멀면 안 옮긴다" 빨강', () => {
  const r = run('pure', {}, 'nowalk');
  assert(r.stderr.includes('T1567_SUB_SITES=1'), '바꾼 자리 1곳');
  assert.notStrictEqual(r.status, 0);
  assert(r.stderr.includes('AssertionError') && r.stderr.includes('ⓑ 찬 물이 너무 멀면 안 옮긴다'), r.stderr.slice(-400));
});
console.log(`PASS ${pass} FAIL ${fail}`);
process.exitCode = fail ? 1 : 0;
