#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게
// === scripts/test-t1565-fire-fuel.js — T1565 덧붙임 둘: 플레이어의 불은 덩이로 땔감을 먹는다 · 넣은 만큼 타고 다 타면 꺼진다 · 불 곁 따뜻함은 거리 · 세기 · 지붕 몫에 이어서 ===
//   손잡이 `T1565_FIRE_FUEL`(끔 기본 · `'1'` 만 켬). 판(일꾼)마다 새 모듈 캐시 · 손잡이 · 미끼는 자식 프로세스 env 로(규약 ⑨). 날짜 · 벽시계는 박지 않는다(게임 날 · 시계는 일꾼이 주입).
//   식: `server/fire-fuel.js` 머리글 · 품목 표: `server/fire-items.js`. 일꾼은 존을 띄워 건물 · 플레이어 몸 · 짐을 만들고 · 부모는 순수 함수(`fire-fuel`)와 일꾼 결과를 단언한다.
//   ⓐ 넣은 만큼 타고 꺼진다 — 한데(ρ 0) 통나무 하나가 꼭 τ 2.12 h 에 꺼짐 · 섞어 넣은 불(통나무 · 잔가지 · 판자 · 숯 · 풀 · 건축 품목)의 꺼지는 때 = 독립 잘게 적분(별도 셈)과 같음
//   ⓑ 꺼진 불 곁 추위 = 불 없는 자리(꺼지기 직전 φ 는 0 에 닿아 있다 — 계단 0)
//   ⓒ 거리 이음 — 불 세기 s ∈ {0.3, 1, 4} 에서 0.25 m(8 px) 걸음마다 φ 차 ≤ 2·8/(R√s) · 추위 · 마름 차도 그 몫 · 불은 하나 하나의 φ 중 가장 큰 것
//   ⓓ 꺼진 불에서 조리 거절("불이 꺼져 있습니다") · 다시 넣으면 된다
//   ⓔ 저장 글로 되살려도 남은 덩이 · 시간이 같음 · 첫 땔감이 또 안 듦 · 옛 꼴(단 수)은 통나무 덩이로 옮겨짐
//   ⓕ 끔 = 바이트 같음 — 불 곁 99 / 101 px · 건물 칸 불변 · 조리 · 넣기가 품목을 안 먹음 · 마름 값
//   ⓖ 지붕 몫 이음 — ρ 0 → 1 을 0.01 걸음으로: 타는 빠르기 · s 의 걸음 차가 0.01 몫 안(계단 0)
//   ⓗ 열 보존 — ρ ∈ {0, 0.5, 1} × n ∈ {1, 3} 에서 평생 낸 열 = 넣은 E 합(존 쓸기 사다리꼴 적분 · 걸음 크기를 바꿔도 같음)
//   ⓘ 못 넣는 것(q 미확인 하나 · τ 미확인 하나 · 돌 든 것 하나) 거절 말 · 짐 그대로 · 레시피로 풀리는 것은 재료 덩이로
//   ⓙ 부호 — 땔감 ↑ → 꺼질 때까지 ↑ · ρ ↑ → 빠르기 ↓ · 지붕 아래 n ↑ → 빠르기 ↑ · 한데 큰 불 → 따뜻함 닿는 거리 ↑
//   미끼 둘(제품 한 곳씩 · 바뀐 곳 정확히 1곳을 센다 · 어느 단언이 빨강인지 못 박는다):
//     A 끔 길에서 불이 땔감을 세는(첫 땔감을 넣는) 사본(`_ffTouch` 손잡이 거름을 뺌)  → ⓕ 빨강
//     B 지붕 몫을 반올림해 0/1 로 가른 사본(`_ffEnv` 의 ρ)                            → ⓖ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');

const BAITS = {
  A: { file: 'server/zone.js', from: "  if (!T1565_FIRE_FUEL || !_ffManaged(b)) return null;\n  if (!b.data) b.data = {};", to: "  if (!_ffManaged(b)) return null;\n  if (!b.data) b.data = {};" },
  B: { file: 'server/zone.js', from: "const rho = Math.min(1, Math.max(0, +_ffRoofFn(b) || 0));", to: "const rho = Math.round(Math.min(1, Math.max(0, +_ffRoofFn(b) || 0)));" },
};

if (process.argv.includes('--worker')) {
  const bait = process.env.T1565_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      src = src.replace(B.from, B.to);
      process.stderr.write('T1565_BAIT_SITES=1\n');
      m._compile(src, file);
    };
  }
  (async () => {
    const TMP = `/tmp/test-t1565-${process.pid}.db`;
    const rmTmp = () => { for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } };
    rmTmp(); process.on('exit', rmTmp);
    Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(38650)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0',
      ENABLE_BANDITS: '0', ENABLE_ROADS: '0', CRAFT_COOK_MS: '300' });
    const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
    const Body = require('../server/body');
    const E1 = require('../sim/economy-sim'), E2 = require('../sim/economy-sim-v2');
    const W = require('../server/weights'), Items = require('../server/fire-items');
    const Zone = require(path.join(ROOT, 'server', 'zone.js'));
    const H = Object.assign({}, Zone.__testBind(), Zone.__t1565Bind());
    const out = { on: H.T1565_FIRE_FUEL };
    let GT = 320.25, NOW = 1000000, RHO = 0, PLAYERS = [];
    H._ffSetT(() => GT); H._ffSetNow(() => NOW); H._ffSetRoof(() => RHO); H._ffSetPlayers(() => PLAYERS);
    const tick = (dt) => { GT += dt; NOW += 2000; H._ffSweep(); };                 // 게임 날 dt 만큼 가고 쓸기 한 번
    const _pcM = new Map();
    const pcOf = (day) => { let v = _pcM.get(day); if (v === undefined) { v = E1.t1518FuelPC({ _coldStress: E2.coldStressAt(day, 0) }); _pcM.set(day, v); } return v; };  // 독립 식(econ 두 함수 그대로 — 존이 부르는 그 함수)
    let PAD = 0;   // 시설 색인이 건물 개수로 새로 만들어진다 — 불을 만들 때마다 개수가 바뀌게 받침 건물 하나(벽 · 먼 데)를 얹는다
    const mkFire = (id, x, y, data) => { H.buildings.set('pad' + (++PAD), { id: 'pad' + PAD, dbId: null, type: 'wall', ownerId: 'tc_own', x: 1000 + PAD * 40, y: 100, floor: 0, data: {} }); const b = { id, dbId: null, type: 'campfire', ownerId: 'tc_own', ownerName: 'tc_own', x, y, floor: 0, data: data || {} }; H.buildings.set(id, b); return b; };
    const lumpData = (lumps) => ({ fire: { v: 2, lumps, at: GT, lit: lumps.length > 0 } });
    const dropFire = (b) => { H.buildings.delete(b.id); H._ffSet.delete(b.id); };
    const mkP = (x, y, inv) => { const msgs = []; return { pid: 'p_own', playerId: 'tc_own', name: 'own', persistent: false,
      ws: { readyState: 1, send: (s) => { try { msgs.push(JSON.parse(s)); } catch (e) {} } }, _msgs: msgs, x, y, vx: 0, vy: 0, floor: 0, hp: 100, maxHp: 100,
      hunger: 100, thirst: 100, inventory: Object.assign({}, inv), equipment: [], equipSlots: {}, craftSkill: {}, dishes: [] }; };
    const note = (p) => (p._msgs.filter((m) => m.type === 'notice').map((m) => m.text).slice(-1)[0] || '');
    const base = { day: 320, night: true, warmth: 0 };     // 겨울밤 들판 · 맨몸(몸 쪽 식은 게임 날 값만 본다)
    // 독립 셈: 덩이 표(별도 구현 — 존 · fire-fuel 을 안 부른다) · 한 걸음 RK2 로 잘게 적분
    const Ek = (k) => W.kgOf(k) * Items.BASE[k].q, ck = (k) => Math.sqrt(Ek(k)) / Items.BASE[k].tau;
    const DOPEN = 19 / 3.5 * 14.7, E_UNIT = W.kgOf('wood') * 14.7;
    // → { out(게임 날), emitted(MJ) } — 처음 t0 · 덩이 이름들 · ρ · n(곁 사람 몫) · 걸음 h(시간)
    const finely = (t0, keys, rho, n, h) => {
      let s = keys.map((k) => Math.sqrt(Ek(k))), t = t0, emitted = 0; const c = keys.map(ck);
      const gP = (ss, tt) => { const P = ss.reduce((a, x, i) => a + (x > 0 ? 2 * c[i] * x : 0), 0), Dr = n * pcOf(Math.floor(tt + 1e-12)) * E_UNIT / 24; return { P, g: (1 - rho) + rho * Dr / (P + Dr) }; };
      for (let it = 0; it < 4e7; it++) {
        if (!s.some((x) => x > 0)) break;
        const a1 = gP(s, t), mid = s.map((x, i) => (x > 0 ? Math.max(0, x - c[i] * a1.g * h / 2) : 0)), a2 = gP(mid, t + h / 48);   // 중점법(RK2)
        emitted += a2.P * a2.g * h;
        s = s.map((x, i) => (x > 0 ? Math.max(0, x - c[i] * a2.g * h) : 0)); t += h / 24;
      }
      return { out: t, emitted };
    };
    out.noFire = Body.coldTarget(base);
    out.hot = Body.coldTarget(Object.assign({}, base, { nearFire: true }));
    out.dry = { none: Body._dryFactor({}), indoor: Body._dryFactor({ indoor: true }), fire: Body._dryFactor({ nearFire: true }) };
    const FX = 6400, FY = 6400;
    const f1 = mkFire('ff1', FX, FY);
    const p = mkP(FX + 40, FY, { wood: 5, berry: 6 });
    if (!H.T1565_FIRE_FUEL) {
      // ── ⓕ 끔 — 종전 글자: 불 곁 참/거짓 · 건물 칸 불변 · 조리 · 마름 · 넣기가 아무것도 안 먹는다
      out.off = {
        touch: H._ffTouch(f1, 1), data: JSON.stringify(f1.data), lit: H._ffLit(f1, 1),
        near99: H.isNearCampfire(mkP(FX + 99, FY, {})), near101: H.isNearCampfire(mkP(FX + 101, FY, {})), near0: H.isNearCampfire(mkP(FX, FY, {})),
      };
      H.doCook(p, 'berry_jam');
      out.off.cook = { berry: p.inventory.berry, note: note(p) };
      const q = mkP(FX + 40, FY, { wood: 5, twig: 2, item_wall: 1, charcoal: 1 }), data0 = JSON.stringify(f1.data);
      out.off.feed = { ret: [H.doFireFeed(q, 'ff1'), H.doFireFeed(q, 'ff1', 'twig'), H.doFireFeed(q, 'ff1', 'item_wall')], inv: JSON.stringify(q.inventory), same: JSON.stringify(f1.data) === data0 };
      process.stdout.write('\n@@T1565@@' + JSON.stringify(out)); process.exit(0);
    }
    // ── 첫 땔감 — 새로 놓는 불 = 모닥불 레시피 통나무(낱 품목 키 · 개수 읽기) · 되살림이 또 주지 않는다
    const recipeWood = H.BUILDING_RECIPES.item_campfire.wood;
    H._ffTouch(f1, 1);
    out.seed = { lumps: JSON.parse(JSON.stringify(f1.data.fire.lumps)), seeded: H._ffStat.seeded, lit: f1.data.fire.lit, recipeWood, at: f1.data.fire.at, E: Ek('wood') };
    // ── ⓐ 한데(ρ 0) 통나무 하나가 꼭 τ 에 꺼진다
    RHO = 0;
    { const b = mkFire('a1', FX + 3000, FY, lumpData([['wood', Ek('wood')]])); const g0 = GT;
      H._ffTouch(b, 1); const v0 = H._ffView(b, 1); out.one = { hrs: v0.hrs, items: v0.items, s: v0.s };
      tick(2.12 / 24 - 0.0005); out.one.litNear = b.data.fire.lit; tick(0.001); out.one.litAfter = b.data.fire.lit; out.one.outH = (b.data.fire.at - g0) * 24; out.one.inSet = H._ffSet.has('a1');
      dropFire(b); GT = 320.25; }
    // ── ⓐ 섞어 넣은 불 — 넣기 한 번에 한 개 · 꺼지는 때 = 독립 잘게 적분
    const mixInv = { wood: 2, twig: 2, plank: 1, charcoal: 1, fiber: 2, item_wall: 1 }, mixKeys = ['wood', 'wood', 'twig', 'twig', 'plank', 'charcoal', 'fiber', 'fiber', 'plank', 'plank'];
    out.mix = [];
    for (const rho of [0, 0.5]) {
      RHO = rho; GT = 320.1;
      const b = mkFire('mx' + rho, FX + 3300, FY + 300, lumpData([])); H._ffTouch(b, 1);
      const q = mkP(FX + 3300, FY + 300, mixInv); const t0 = GT, w0 = Object.assign({}, q.inventory);
      const rets = []; for (const k of ['wood', 'wood', 'twig', 'twig', 'plank', 'charcoal', 'fiber', 'fiber', 'item_wall']) rets.push(H.doFireFeed(q, 'mx' + rho, k));
      const view = H._ffView(b, 1);
      let n = 0; while (b.data.fire.lit && n++ < 5000) tick(0.0005);
      const fine = finely(t0, mixKeys, rho, 1, 2e-4);
      out.mix.push({ rho, rets, items: view.items, invLeft: JSON.stringify(q.inventory), hrsAtFeed: view.hrs, outH: (b.data.fire.at - t0) * 24, fineH: (fine.out - t0) * 24, fineEmit: fine.emitted, totalE: mixKeys.reduce((a, k) => a + Ek(k), 0) });
      dropFire(b);
    }
    // ── 꺼짐 · ⓑ 꺼진 불 곁 추위
    RHO = 0; GT = 320.25;
    const fb = mkFire('fb', FX + 3600, FY, lumpData([['wood', Ek('wood')]])); H._ffTouch(fb, 1);
    const pb = mkP(FX + 3640, FY, { wood: 5, berry: 6 });
    tick(2.12 / 24 - 1 / 86400); const phiBefore = H._t1565Phi(pb, NOW); const phi50 = H._t1565Phi(mkP(FX + 3650, FY, {}), NOW);
    out.beforeOut = { lit: fb.data.fire.lit, phi: phiBefore, phi50, s: fb._ffSv };
    tick(0.0002); out.afterOut = { lit: fb.data.fire.lit, near: H.isNearCampfire(pb), phi: H._t1565Phi(pb, NOW), inSet: H._ffSet.has('fb'), out: H._ffStat.out, saved: H._ffStat.saved, data: JSON.stringify(fb.data.fire) };
    out.cold = { unlit: Body.coldTarget(Object.assign({}, base, (out.afterOut.phi > 0 ? { fireF: out.afterOut.phi } : {}), { nearFire: out.afterOut.near })), lit: out.hot };
    // ── ⓓ 꺼진 불에서 조리 안 됨 → 다시 넣으면 된다
    H.doCook(pb, 'berry_jam'); out.cookOut = { berry: pb.inventory.berry, note: note(pb), unlitNear: H._ffUnlitNear(pb), fac: !!H.facilityFor(pb, 'cook') };
    const re = H.doFireFeed(pb, 'fb', 'wood'); out.refeed = { ret: re, lit: fb.data.fire.lit, near: H.isNearCampfire(pb), hrs: fb.data.fire.hrs, wood: pb.inventory.wood };
    H.doCook(pb, 'berry_jam'); out.cookIn = { berry: pb.inventory.berry, note: note(pb) };
    // 넣기 틈 — 통나무 없이 · 먼 데서
    { const q = mkP(FX + 3640, FY, { wood: 0 }); out.noWood = { ret: H.doFireFeed(q, 'fb', 'wood'), note: note(q) }; const r = mkP(FX + 4400, FY, { wood: 3 }); out.far = { ret: H.doFireFeed(r, 'fb', 'wood'), wood: r.inventory.wood }; }
    dropFire(fb);
    // ── ⓔ 저장 → 되살림(같은 게임 시각 · 서버가 꺼진 동안은 안 탄다) · 옛 꼴 옮김
    RHO = 0.5; GT = 320.3;
    { const b = mkFire('rs1', FX + 5000, FY, lumpData([])); H._ffTouch(b, 1); const q = mkP(FX + 5000, FY, { wood: 2, twig: 1, charcoal: 1 });
      for (const k of ['wood', 'wood', 'twig', 'charcoal']) H.doFireFeed(q, 'rs1', k);
      const snap = JSON.stringify(b.data); const snapAt = JSON.parse(snap).fire.at;
      tick(0.03); tick(0.03);                                      // 저장 뒤에도 한참 탄다(저장 시각과 지금이 다르다)
      const b2 = mkFire('rs1r', FX + 8000, FY + 3000, JSON.parse(snap)); const seeded0 = H._ffStat.seeded, mig0 = H._ffStat.migrated;
      // 되살림 불은 같은 ρ · n 이라야 견줄 수 있다(자리가 달라 n 이 다를 수 있는 것을 막는다)
      const v1 = H._ffView(b, 1), v2 = H._ffTouch(b2, 4) && H._ffView(b2, 5);
      out.reload = { v1, v2, seededSame: H._ffStat.seeded === seeded0, migSame: H._ffStat.migrated === mig0, snapAt, now: GT, lumps1: b.data.fire.lumps, lumps2: b2.data.fire.lumps };
      dropFire(b); dropFire(b2);
      // 옛 꼴(앞 걸음 · 단 수) → 통나무 덩이
      const bo = mkFire('old1', FX + 5300, FY, { fire: { fuel: 2.5, at: GT, lit: true, hrs: 1 } }); H._ffTouch(bo, 1);
      out.migrateOld = { lumps: JSON.parse(JSON.stringify(bo.data.fire.lumps)), migrated: H._ffStat.migrated - mig0, v: bo.data.fire.v, E: Ek('wood') }; dropFire(bo);
    }
    // ── ⓒ 거리 이음 — 불 세기 s 를 {0.3, 1, 4} 로 맞춰 놓고 0 ~ 640 px 를 8 px(0.25 m) 걸음으로 훑는다(ρ 0 · 시간 안 감 → s 고정)
    RHO = 0; GT = 320.25; out.sweeps = {};
    for (const sWant of [0.3, 1, 4]) {
      const k = 8, R = Math.pow(sWant * DOPEN / (2 * ck('wood') * k), 2);
      const b = mkFire('sw' + sWant, FX + 9000, FY + 5000, lumpData(Array.from({ length: k }, () => ['wood', R]))); H._ffTouch(b, 1); const v = H._ffView(b, 1);
      H._ffSweep();
      const rows = [];
      for (let i = 0; i <= 80; i++) {
        const d = i * 8, q = mkP(FX + 9000 + d, FY + 5000, {});
        const near = H.isNearCampfire(q), phi = near ? 1 : H._t1565Phi(q, NOW);
        const ctx = Object.assign({}, base, { nearFire: near }, (!near && phi > 0) ? { fireF: phi, fireDryF: phi } : null);
        rows.push({ d, near, phi, t: Body.coldTarget(ctx), dry: Body._dryFactor(ctx) });
      }
      out.sweeps[sWant] = { s: v.s, rows }; dropFire(b);
    }
    out.R = 100; out.stepPx = 8;
    // 불이 둘이면 더하지 않는다(가장 가까운 하나)
    { const k = 8, R = Math.pow(1.0 * DOPEN / (2 * ck('wood') * k), 2);
      const g1 = mkFire('t1', FX + 9000, FY + 7000, lumpData(Array.from({ length: k }, () => ['wood', R]))), g2 = mkFire('t2', FX + 9400, FY + 7000, lumpData(Array.from({ length: k }, () => ['wood', R])));
      H._ffTouch(g1, 1); H._ffTouch(g2, 1); H._ffSweep();
      const q = mkP(FX + 9200, FY + 7000, {}); out.two = { phi: H._t1565Phi(q, NOW), phi1: Math.min(1, g1._ffSv * (100 / 200) * (100 / 200)) }; dropFire(g1); dropFire(g2); }
    // ── ⓖ 지붕 몫 이음 — 한 덩이 모음 · 같은 n(=1) · ρ 를 0.01 걸음으로
    { const b = mkFire('rg', FX + 9000, FY + 9000, lumpData([['wood', Ek('wood')], ['wood', 0.3 * Ek('wood')], ['twig', Ek('twig')]])); H._ffTouch(b, 1);
      const day = Math.floor(GT), rows = [];
      for (let i = 0; i <= 100; i++) {
        RHO = i / 100; const v = H._ffView(b, 1), env = H._ffEnv(b, day), D = env.rho * env.Dr + (1 - env.rho) * 79.8;
        rows.push({ rho: RHO, s: b._ffSv, Q: b._ffSv * D, D, Dr: env.Dr });
      }
      out.roofSteps = rows; RHO = 0; dropFire(b); }
    // ── ⓗ 열 보존 — 존 쓸기를 사다리꼴로 적분(평생 낸 열 = 넣은 E 합) · ρ × n
    out.cons = [];
    for (const rho of [0, 0.5, 1]) for (const n of [1, 3]) {
      RHO = rho; PLAYERS = Array.from({ length: n }, () => ({ x: FX + 11000, y: FY + 11000, floor: 0 }));
      const keys = ['wood', 'wood', 'plank', 'charcoal'];
      const b = mkFire('co' + rho + '_' + n, FX + 11000, FY + 11000, lumpData([])); 
      const Dof = () => { const e = H._ffEnv(b, Math.floor(GT + 1e-12)); return e.rho * e.Dr + (1 - e.rho) * 79.8; };
      for (const dt of (rho === 1 ? [0.05, 0.02] : [0.005, 0.0025])) {
        GT = 320.1; b.data.fire = lumpData(keys.map((k) => [k, Ek(k)])).fire; b._ffS = undefined; H._ffSet.delete(b.id); H._ffTouch(b, 1);
        let emit = 0, q0 = b._ffSv * Dof(), guard = 0, tPrev = GT;
        while (b.data.fire.lit && guard++ < 200000) {
          tick(dt);
          if (b.data.fire.lit) { const q1 = b._ffSv * Dof(); emit += 0.5 * (q0 + q1) * dt * 24; q0 = q1; tPrev = GT; }
          else emit += 0.5 * q0 * (b.data.fire.at - tPrev) * 24;      // 구간 도중에 꺼졌다 — 꺼진 때까지만(그 끝에서 빠르기는 0 에 닿는다)
        }
        out.cons.push({ rho, n, dt, emit, totalE: keys.reduce((a, k) => a + Ek(k), 0), outDays: b.data.fire.at - 320.1 });
      }
      PLAYERS = []; dropFire(b);
    }
    // n = max(1, Σ φ_j) — 아무도 없어도 한 사람 몫 · 100 px 안 셋 = 3 · 200 px 에 여덟 = 8 × 0.25 = 2
    { const b = mkFire('nn', FX + 12000, FY, lumpData([['wood', 10]])); const at = (d) => ({ x: FX + 12000 + d, y: FY, floor: 0 });
      const nOf = (arr) => { PLAYERS = arr; return H._ffN(b); };
      out.n = { none: nOf([]), three: nOf([at(0), at(50), at(100)]), eight200: nOf(Array.from({ length: 8 }, () => at(200))), four200: nOf(Array.from({ length: 4 }, () => at(200))), upstairs: nOf([{ x: b.x, y: b.y, floor: 1 }]) };
      PLAYERS = []; dropFire(b); }
    // ── ⓘ 못 넣는 것 · 레시피로 풀리는 것
    { RHO = 0; GT = 320.25; const b = mkFire('rj', FX + 13000, FY, lumpData([])); H._ffTouch(b, 1);
      const inv = { bamboo: 2, coal: 1, item_workbench: 1, stone: 2, item_wall: 1, item_drying_rack: 1, item_campfire: 1, item_stair: 1, thatch: 1 }; const q = mkP(FX + 13000, FY, inv);
      out.reject = {};
      for (const k of ['bamboo', 'coal', 'item_workbench', 'stone']) { const before = JSON.stringify(q.inventory); const ret = H.doFireFeed(q, 'rj', k); out.reject[k] = { ret, note: note(q), same: JSON.stringify(q.inventory) === before, lumps: b.data.fire.lumps.length }; }
      out.recipe = {};
      for (const k of ['item_wall', 'item_drying_rack', 'item_campfire', 'item_stair', 'thatch']) { const n0 = b.data.fire.lumps.length, ret = H.doFireFeed(q, 'rj', k); const ls = b.data.fire.lumps.slice(n0).map((l) => l[0]); out.recipe[k] = { ret, lumps: ls, left: q.inventory[k] }; }
      out.recipe.kgSum = {}; for (const k of ['item_wall', 'item_drying_rack', 'item_campfire', 'item_stair', 'item_floor', 'item_fence', 'item_chest', 'item_door']) out.recipe.kgSum[k] = W.kgOf(k);
      out.feedable = H.feedableKeys(); dropFire(b); }
    // 마을 화덕 · 은거지 불 — 관리 대상이 아니다(늘 탄다)
    { const den = mkFire('den1', FX + 5000, FY + 5000, { _camp1079: 1 }); const hth = mkFire('hth1', FX + 5200, FY + 5000, {}); hth.hearth = 'yard'; out.unmanaged = { den: H._ffLit(den, 9), denData: JSON.stringify(den.data), hth: H._ffLit(hth, 9), hthData: JSON.stringify(hth.data) }; dropFire(den); dropFire(hth); }
    // 이미 놓인 불 셋(칸 없음) — 첫 만남에 첫 땔감
    { const s0 = H._ffStat.seeded; const ids = ['m1', 'm2', 'm3'].map((k, i) => mkFire(k, FX + 14000 + i * 300, FY + 2000, {})); ids.forEach((b) => H._ffTouch(b, 8));
      out.placed = { n: H._ffStat.seeded - s0, lumps: ids.map((b) => b.data.fire.lumps.map((l) => l[0]).join(',')) }; ids.forEach(dropFire); }
    // ── ⓙ 부호(존 값) — 한데 큰 불은 따뜻함 닿는 거리가 더 멀다
    { RHO = 0; GT = 320.25; const mk = (id, y, n) => mkFire(id, FX + 15000, y, lumpData(Array.from({ length: n }, () => ['wood', Ek('wood')])));
      const a = mk('sa', FY + 14000, 1), c = mk('sc', FY + 15000, 4); H._ffTouch(a, 1); H._ffTouch(c, 1); H._ffSweep();
      const reach = (b) => { let d = 100; while (d < 1000 && FireFuelPhi(b, d) > 0.5) d += 1; return d; };
      const FireFuelPhi = (b, d) => H._t1565Phi({ x: b.x + d, y: b.y + (b.y === FY + 14000 ? 0 : 0), floor: 0 }, ++NOW + 5000);
      out.reach = { small: reach(a), big: reach(c), sSmall: a._ffSv, sBig: c._ffSv }; dropFire(a); dropFire(c); }
    process.stdout.write('\n@@T1565@@' + JSON.stringify(out));
    process.exit(0);
  })().catch((e) => { process.stderr.write('WORKER_ERR ' + (e && e.stack || e) + '\n'); process.exit(2); });
  return;
}

// ── 표 모드: (가) 불 하나 하루 땔감 (나) 겨울밤 한데서 나는 데 드는 짐의 무게 (다) 통나무 한 개 한데 열 꼴 세 점
if (process.argv.includes('--table')) {
  const E1 = require('../sim/economy-sim'), E2 = require('../sim/economy-sim-v2');
  const W = require('../server/weights'), F = require('../server/fire-fuel'), Items = require('../server/fire-items');
  const Carry = require('../server/carry'), PI = require('../server/player-items');
  const { WORLD } = require('../server/zone-config');
  const unit = F.E_WOOD_UNIT, T = {};
  const nightH = (1 - WORLD.dayPhaseRatio) * 24;
  T.nightH = +nightH.toFixed(2); T.unit = unit; T.dopen = F.D_OPEN;
  // (가) 하루 — 한데 s=1 · 지붕 아래 n=1 · n=6 (계절 둘 · 켠/끈 한 쌍은 같은 프로세스에서 못 고르므로 T1135 값은 env 로)
  const rows = [];
  for (const [lab, day] of [['봄(45)', 45], ['겨울(320)', 320]]) {
    const pc = E1.t1518FuelPC({ _coldStress: E2.coldStressAt(day, 0) });
    rows.push({ lab, pc: +pc.toFixed(4), open: { MJ: +(F.D_OPEN * 24).toFixed(1), logs: +(F.D_OPEN * 24 / unit).toFixed(2) }, n1: { MJ: +(pc * unit).toFixed(2), logs: +pc.toFixed(4) }, n6: { MJ: +(6 * pc * unit).toFixed(2), logs: +(6 * pc).toFixed(3) } });
  }
  T.day = rows; T.T1135 = process.env.T1135_FUEL_EQ === '1';
  // (나) 겨울밤 — 한데 s=1(측정 79.8 · 위끝 캠핑 안내 161.7)
  const carry = { cap: Carry.CFG.CAP_KG, lv0: PI.craftItem('carrier', 0, ['wood']).attrs.load, lv10: PI.craftItem('carrier', 10, ['wood']).attrs.load, curve: Carry.MOVE_CURVE };
  carry.capLv0 = carry.cap + carry.lv0; carry.capLv10 = carry.cap + carry.lv10;
  const Q = (D) => D * nightH, kg = (MJ, q) => MJ / q;
  const trips = (k) => ({ none: Math.ceil(k / carry.cap - 1e-9), lv0: Math.ceil(k / carry.capLv0 - 1e-9), lv10: Math.ceil(k / carry.capLv10 - 1e-9) });
  const mk = (D) => { const MJ = Q(D); const kgW = kg(MJ, Items.Q_WOOD), kgC = kg(MJ, Items.Q_CHARCOAL), kgG = kg(MJ, Items.Q_GRASS);
    return { D, MJ: +MJ.toFixed(1), wood: { logs: +(kgW / W.kgOf('wood')).toFixed(2), kg: +kgW.toFixed(1), trips: trips(kgW) }, charcoal: { n: +(kgC / W.kgOf('charcoal')).toFixed(1), kg: +kgC.toFixed(1), trips: trips(kgC) }, grass: { n: +(kgG / W.kgOf('fiber')).toFixed(0), kg: +kgG.toFixed(1), trips: trips(kgG) } }; };
  T.night = { measured: mk(F.D_OPEN), camping: mk(161.7), carry };
  // (다) 통나무 한 개 한데 열 꼴 세 점 — 낸 열의 빠르기 e(t) · 남은 열 R(t) · 불꽃 0.67 h(표 A 왼쪽 값 · 식에는 안 둔다)
  const w = F.prop('wood'), pt = (t) => { const x = Math.max(0, 1 - t / w.tau), R = w.E * x * x; return { t, e: +(2 * w.E / w.tau * x).toFixed(1), Rpct: +(100 * R / w.E).toFixed(1), Rleft: +R.toFixed(1) }; };
  T.logShape = [pt(0), pt(0.67), pt(w.tau)];
  T.logShape.check = F.burn([{ k: 'wood', R: w.E }], 0.67, { rho: 0, Dr: 1 }).lumps[0].R / w.E;
  process.stdout.write(JSON.stringify(T, null, 1) + '\n');
  process.exit(0);
}

let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(flag, bait) {
  const env = Object.assign({}, process.env);
  delete env.T1565_FIRE_FUEL; delete env.T1565_BAIT;
  if (flag) env.T1565_FIRE_FUEL = flag;
  if (bait) env.T1565_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 280000 });
  let o = null; try { const s = r.stdout || '', i = s.lastIndexOf('@@T1565@@'); o = i >= 0 ? JSON.parse(s.slice(i + 9)) : null; } catch (e) { o = null; }
  return { o, stderr: r.stderr || '', status: r.status };
}
let F = null, Items = null, W = null, LOAD_ERR = '';   // 옛 제품엔 새 모듈이 없다 — 그래도 하네스는 죽지 않고 줄마다 빨강으로 남는다(옛 코드 빨강 자)
try { F = require('../server/fire-fuel'); Items = require('../server/fire-items'); W = require('../server/weights'); } catch (e) { LOAD_ERR = String(e && e.message); }
const Ek = (k) => W.kgOf(k) * Items.BASE[k].q;
const near = (a, b, tol, msg) => assert(Math.abs(a - b) <= tol, `${msg} — ${a} vs ${b} (허용 ${tol})`);
// 단언 묶음 — 켬 판 결과(on) · 끔 판 결과(off). 미끼는 이 묶음을 그대로 다시 돌려 "그 이름"이 빨강인지 본다.
const A = {
  'ⓐ 첫 땔감 = 모닥불 레시피 통나무(세 개) · 놓인 불 셋도 같은 첫 땔감': (on) => {
    assert.deepStrictEqual(on.seed.lumps.map((l) => l[0]), Array(on.seed.recipeWood).fill('wood'), `첫 땔감 ${JSON.stringify(on.seed.lumps)}`); assert.strictEqual(on.seed.recipeWood, 3);
    for (const l of on.seed.lumps) near(l[1], on.seed.E, 1e-6, '첫 통나무 열 = 3 kg × 14.7');
    assert.strictEqual(on.seed.seeded, 1); assert.strictEqual(on.placed.n, 3); for (const s of on.placed.lumps) assert.strictEqual(s, 'wood,wood,wood');
  },
  'ⓐ 한데(ρ 0) 통나무 하나가 꼭 τ = 2.12 h 에 꺼진다': (on) => {
    near(on.one.hrs, 2.12, 0.005, '불 창 꺼질 때까지'); assert.deepStrictEqual(on.one.items, [{ k: 'wood', n: 1 }]);
    assert.strictEqual(on.one.litNear, true, 'τ 직전 타는 중'); assert.strictEqual(on.one.litAfter, false, 'τ 직후 꺼짐'); near(on.one.outH, 2.12, 1e-6, '꺼진 때'); assert.strictEqual(on.one.inSet, false);
  },
  'ⓐ 넣은 만큼 타고 꺼진다 — 섞어 넣은 불의 꺼지는 때 = 독립 잘게 적분(ρ 0 · 0.5)': (on) => {
    for (const m of on.mix) {
      assert(m.rets.every((r) => r === true), `넣기 ${m.rets}`); assert.strictEqual(m.invLeft, '{"wood":0,"twig":0,"plank":0,"charcoal":0,"fiber":0,"item_wall":0}', '짐에서 한 개씩 나갔다');
      near(m.outH, m.fineH, 2e-3, `ρ ${m.rho} 꺼진 때(시간)`); near(m.hrsAtFeed, m.fineH, 6e-3, `ρ ${m.rho} 불 창 예보(소수 둘 반올림)`);
      near(m.fineEmit, m.totalE, 0.002 * m.totalE, `ρ ${m.rho} 독립 적분이 낸 열 = 넣은 열`);
    }
    const w = on.mix[0].items.find((x) => x.k === 'wood'), pl = on.mix[0].items.find((x) => x.k === 'plank');
    assert(w.n === 2 && pl.n === 3, `덩이 이름별 ${JSON.stringify(on.mix[0].items)} (통나무 2 · 판자 1 + 벽 둘 = 3)`);
    near(on.mix[0].outH, 2.12, 0.02, 'ρ 0 에서 가장 오래 타는 통나무 τ'); assert(on.mix[1].outH > 1.5 * on.mix[0].outH, '지붕 몫 0.5 는 더 오래 탄다');
  },
  'ⓑ 꺼진 불 곁 추위 = 불 없는 자리 · 꺼지기 직전 φ 는 0 에 닿아 있다(계단 0)': (on) => {
    assert.strictEqual(on.afterOut.lit, false); assert.strictEqual(on.afterOut.near, false, '꺼진 불은 불 곁이 아니다'); assert.strictEqual(on.afterOut.phi, 0, 'φ 0');
    assert.strictEqual(on.afterOut.inSet, false, '꺼진 불은 타는 목록에서 난다'); assert(on.afterOut.out >= 1, '꺼짐을 센다'); assert(on.afterOut.saved >= 1);
    assert.strictEqual(on.cold.unlit, on.noFire, `꺼진 불 곁 ${on.cold.unlit} = 불 없는 자리 ${on.noFire}`);
    assert(on.cold.lit === 0.05 && on.noFire > 0.2, `타는 불 곁 ${on.cold.lit} · 불 없는 겨울밤 ${on.noFire}`);
    assert(on.beforeOut.lit && on.beforeOut.s > 0 && on.beforeOut.s < 1e-3, `꺼지기 1초 전 s ${on.beforeOut.s}`); assert(on.beforeOut.phi50 < 2e-3, `꺼지기 1초 전 먼 데 φ ${on.beforeOut.phi50}`);
  },
  'ⓒ 거리 이음 — s ∈ {0.3, 1, 4} 에서 0.25 m(8 px) 걸음마다 φ 차 ≤ 2·8/(R√s) · 추위 · 마름 차도 그 몫': (on) => {
    for (const [sw, S] of Object.entries(on.sweeps)) {
      near(S.s, +sw, 0.02 * +sw, `일꾼이 맞춘 세기 ${sw}`); const s = S.s, bound = 2 * on.stepPx / (on.R * Math.sqrt(s)), span = on.noFire - on.hot;
      for (let i = 1; i < S.rows.length; i++) {
        const a = S.rows[i - 1], b = S.rows[i];
        assert(Math.abs(b.phi - a.phi) <= bound + 1e-9, `s ${sw} φ ${a.d} → ${b.d}: ${a.phi} → ${b.phi} (몫 ${bound.toFixed(4)})`);
        assert(Math.abs(b.t - a.t) <= bound * span + 3e-4, `s ${sw} 추위 ${a.d} → ${b.d}: ${a.t} → ${b.t} (몫 ${(bound * span).toFixed(4)})`);
        assert(Math.abs(b.dry - a.dry) <= bound * 0.95 + 1e-9, `s ${sw} 마름 ${a.d} → ${b.d}: ${a.dry} → ${b.dry}`);
        assert(b.phi <= a.phi + 1e-12, `단조 ${b.d}`); assert(b.t >= a.t - 1e-12, `추위 단조 ${b.d}`);
      }
      assert.strictEqual(S.rows[0].phi, 1, '불 자리 φ 1'); near(S.rows.find((r) => r.d === 8 * 80).phi, Math.min(1, s * Math.pow(on.R / 640, 2)), 1e-9, '640 px φ = s(R/d)²');
    }
  },
  'ⓒ 안쪽 0.05 그대로(s ≥ 1) · 불끼리 안 더한다 · 세기가 모자라면 안쪽도 엷다': (on) => {
    const S4 = on.sweeps[4].rows; for (const r of S4) if (r.d <= 200) assert.strictEqual(r.t, 0.05, `s 4 · d ${r.d} 추위 ${r.t}`);
    const S3 = on.sweeps[0.3].rows; assert(S3.find((r) => r.d === 96).phi < 0.5 && S3.find((r) => r.d === 96).t > 0.05 + 0.3 * (on.noFire - 0.05), '세기 0.3 의 96 px 은 따뜻함이 엷다');
    assert(Math.abs(on.two.phi - on.two.phi1) < 1e-9, `불 둘 = 가까운 하나의 φ(${on.two.phi} = ${on.two.phi1})`);
  },
  'ⓓ 꺼진 불에서 조리 안 됨 · 다시 넣으면 된다': (on) => {
    assert.strictEqual(on.cookOut.berry, 6, '재료 그대로'); assert(/불이 꺼져 있습니다/.test(on.cookOut.note), on.cookOut.note); assert(on.cookOut.unlitNear && !on.cookOut.fac);
    assert(on.refeed.ret && on.refeed.lit && on.refeed.hrs > 0 && on.refeed.wood === 4, '다시 넣으면 붙는다'); assert(on.cookIn.berry < 6, '다시 붙은 불에서 조리된다');
  },
  'ⓔ 저장 글로 되살려도 남은 덩이 · 시간이 같다 · 첫 땔감이 또 안 든다 · 옛 꼴은 통나무 덩이로': (on) => {
    const a = on.reload.v1, b = on.reload.v2; assert(b && a.lit && b.lit, '되살림이 탄다'); near(a.hrs, b.hrs, 1e-4, '남은 시간'); near(a.s, b.s, 1e-4, '세기');
    assert.deepStrictEqual(a.items, b.items, '덩이 이름 · 개수');
    assert.strictEqual(on.reload.lumps1.length, on.reload.lumps2.length); on.reload.lumps1.forEach((l, i) => { assert.strictEqual(l[0], on.reload.lumps2[i][0]); near(l[1], on.reload.lumps2[i][1], 1e-6, `남은 열 ${l[0]}`); });
    assert(on.reload.seededSame && on.reload.migSame, '되살림이 첫 땔감을 안 다시 준다 · 옮김도 안 센다'); assert(on.reload.now > on.reload.snapAt + 0.05, '저장 뒤 한참 탄 뒤 견줬다');
    assert.deepStrictEqual(on.migrateOld.lumps.map((l) => l[0]), ['wood', 'wood', 'wood']); near(on.migrateOld.lumps[0][1], on.migrateOld.E, 1e-6, '옛 꼴 둘은 통나무 한 개'); near(on.migrateOld.lumps[2][1], 0.5 * on.migrateOld.E, 1e-6, '옛 꼴 0.5 는 반 덩이');
    assert.strictEqual(on.migrateOld.migrated, 1); assert.strictEqual(on.migrateOld.v, 2);
  },
  'ⓖ 지붕 몫 이음 — ρ 0 → 1 을 0.01 걸음으로 타는 빠르기 · s 의 걸음 차가 0.01 몫 안(계단 0)': (on) => {
    const R = on.roofSteps; assert.strictEqual(R.length, 101);
    // 타는 빠르기 Q = P·g 는 ρ 에 곧게 — 걸음마다 전체 폭의 꼭 0.01
    const span = Math.abs(R[100].Q - R[0].Q); assert(span > 50, `타는 빠르기가 지붕에 따라 움직인다(${R[0].Q} → ${R[100].Q})`);
    for (let i = 1; i < R.length; i++) assert(Math.abs(R[i].Q - R[i - 1].Q) <= 0.01 * span * 1.000001, `빠르기 걸음 ${R[i - 1].rho} → ${R[i].rho}: ${R[i - 1].Q} → ${R[i].Q} (몫 ${(0.01 * span).toFixed(3)})`);
    for (let i = 1; i < R.length; i++) assert(R[i].Q < R[i - 1].Q, '지붕이 늘면 빠르기 ↓');
    // 세기 s = P·g ÷ D — 별도 셈(P = ρ 0 의 빠르기 · g · D 를 식 그대로)으로 잘게(0.0005) 훑어 한 걸음 몫(0.01 × 가장 가파른 기울기)을 구한다
    const P = R[0].Q, Dr = R[0].Dr, sOf = (rho) => P * ((1 - rho) + rho * Dr / (P + Dr)) / (rho * Dr + (1 - rho) * 79.8);
    let slope = 0; for (let i = 1; i <= 2000; i++) slope = Math.max(slope, Math.abs(sOf(i / 2000) - sOf((i - 1) / 2000)) / 0.0005);
    for (const r of R) near(r.s, sOf(r.rho), 2e-3, `존 세기 s(ρ ${r.rho}) = 식`);
    for (let i = 1; i < R.length; i++) assert(Math.abs(R[i].s - R[i - 1].s) <= 0.01 * slope * 1.0001, `세기 걸음 ${R[i - 1].rho} → ${R[i].rho}: ${R[i - 1].s} → ${R[i].s} (몫 ${(0.01 * slope).toFixed(4)})`);
  },
  'ⓗ 열 보존 — ρ ∈ {0, 0.5, 1} × n ∈ {1, 3} 에서 평생 낸 열 = 넣은 E 합 · 걸음 크기와 무관': (on) => {
    assert.strictEqual(on.cons.length, 12);
    for (const c of on.cons) near(c.emit, c.totalE, 0.008 * c.totalE, `ρ ${c.rho} n ${c.n} 걸음 ${c.dt}: 낸 열 ${c.emit.toFixed(2)} MJ`);
        const t = (rho, n) => on.cons.find((c) => c.rho === rho && c.n === n).outDays;
    assert(t(1, 3) < 0.45 * t(1, 1), '지붕 아래는 곁 사람이 셋이면 약 3 배 빨리 탄다'); near(t(0, 1), t(0, 3), 0.02, '한데는 곁 사람이 달라도 같다');
    for (const rho of [0, 0.5, 1]) { const f = on.cons.filter((c) => c.rho === rho && c.n === 1).map((c) => c.emit); assert(Math.abs(f[0] - f[1]) < 0.006 * on.cons[0].totalE, `ρ ${rho} 걸음 크기를 바꿔도 낸 열이 같다`); }
    assert.strictEqual(on.n.none, 1, '아무도 없어도 한 사람 몫'); assert.strictEqual(on.n.three, 3); near(on.n.eight200, 2, 1e-9, '200 px 여덟 = 2'); assert.strictEqual(on.n.four200, 1, '1 밑이면 1'); assert.strictEqual(on.n.upstairs, 1);
  },
  'ⓘ 못 넣는 것 — q 미확인(bamboo) · τ 미확인(coal) · 돌 든 것(작업대) · 돌 거절 말 · 짐 그대로 · 레시피로 풀리는 것은 재료 덩이로': (on) => {
    for (const k of ['bamboo', 'coal', 'item_workbench', 'stone']) { const r = on.reject[k]; assert.strictEqual(r.ret, false, k); assert.strictEqual(r.note, '이것은 불에 넣을 수 없습니다.', k); assert(r.same, `${k} 짐 그대로`); assert.strictEqual(r.lumps, 0, `${k} 불에 안 들어감`); }
    assert.deepStrictEqual(on.recipe.item_wall.lumps, ['plank', 'plank']); assert.deepStrictEqual(on.recipe.item_drying_rack.lumps, ['wood', 'wood', 'fiber', 'fiber', 'fiber', 'fiber']);
    assert.deepStrictEqual(on.recipe.item_campfire.lumps, ['wood', 'wood', 'wood']); assert.deepStrictEqual(on.recipe.item_stair.lumps, ['plank', 'plank', 'plank', 'plank']); assert.deepStrictEqual(on.recipe.thatch.lumps, ['thatch']);
    for (const k of Object.keys(on.recipe)) if (k !== 'kgSum') assert(on.recipe[k].ret && on.recipe[k].left === 0, `${k} 한 개가 나갔다`);
    // 품목 무게와 재료 무게 합이 맞는지(어긋나면 재료 쪽을 쓴다 — 표에 적는다)
    const rec = { item_wall: { plank: 2 }, item_floor: { plank: 1 }, item_door: { plank: 2 }, item_fence: { plank: 1 }, item_stair: { plank: 4 }, item_chest: { plank: 4 }, item_campfire: { wood: 3 }, item_drying_rack: { wood: 2, fiber: 4 } };
    for (const [k, r] of Object.entries(rec)) near(on.recipe.kgSum[k], Object.entries(r).reduce((a, [m, n]) => a + n * W.kgOf(m), 0), 1e-9, `${k} 무게 = 재료 합`);
  },
  'ⓙ 부호 — 땔감 ↑ → 꺼질 때까지 ↑ · ρ ↑ → 빠르기 ↓ · 지붕 아래 n ↑ → 빠르기 ↑ · 한데 큰 불 → 따뜻함 닿는 거리 ↑': (on) => {
    const wood = (n) => Array.from({ length: n }, () => ({ k: 'wood', R: Ek('wood') })), env = (rho, Dr) => ({ rho, Dr });
    for (const rho of [0.3, 0.5, 1]) { const o = [1, 2, 3, 4].map((n) => F.outH(wood(n), env(rho, 0.7))); for (let i = 1; i < o.length; i++) assert(o[i] > o[i - 1], `ρ ${rho} 땔감 ${i} → ${i + 1}: ${o[i - 1]} → ${o[i]}`); }
    { const half = [{ k: 'wood', R: 0.25 * Ek('wood') }], plus = half.concat(wood(1)); assert(F.outH(plus, env(0, 1)) > F.outH(half, env(0, 1)), '한데에서도 새 통나무는 꺼질 때를 늦춘다'); }
    const L = wood(2).concat([{ k: 'twig', R: Ek('twig') }]), Q = (rho, Dr) => F.pOf(L) * F.gOf(F.pOf(L), env(rho, Dr));
    let prev = Infinity; for (let i = 0; i <= 10; i++) { const q = Q(i / 10, 0.7); assert(i === 0 || q < prev, `ρ ${i / 10} 빠르기 ↓`); prev = q; }
    assert(Q(1, 2.1) > Q(1, 0.7), '지붕 아래 n ↑(D_지붕 ×3) → 빠르기 ↑'); near(Q(0, 2.1), Q(0, 0.7), 1e-12, '한데는 n 과 무관');
    assert(on.reach.big > on.reach.small + 20 && on.reach.sBig > 3 * on.reach.sSmall, `큰 불이 따뜻함 닿는 거리가 더 멀다: ${on.reach.small} → ${on.reach.big} px (s ${on.reach.sSmall} → ${on.reach.sBig})`);
    near(on.reach.big / on.reach.small, Math.sqrt(on.reach.sBig / on.reach.sSmall), 0.05, '닿는 거리 비 = √s 비');
  },
  '넣기 틈 — 통나무 없으면 안 되고 먼 데서도 안 된다 · 마을 화덕 · 은거지 불은 늘 탄다 · 칸을 안 단다': (on) => {
    assert.strictEqual(on.noWood.ret, false); assert(/없습니다/.test(on.noWood.note), on.noWood.note); assert.strictEqual(on.far.ret, false); assert.strictEqual(on.far.wood, 3);
    assert.strictEqual(on.unmanaged.den, true); assert.strictEqual(on.unmanaged.hth, true); assert.strictEqual(on.unmanaged.denData, '{"_camp1079":1}'); assert.strictEqual(on.unmanaged.hthData, '{}');
  },
  'ⓕ 끔 = 바이트 같음 — 불 곁 99 px 참 · 101 px 거짓 · 건물 칸 불변 · 조리 그대로 · 넣기가 품목을 안 먹음 · 마름 값': (on, off) => {
    assert.strictEqual(off.on, false);
    assert.strictEqual(off.off.touch, null); assert.strictEqual(off.off.data, '{}'); assert.strictEqual(off.off.lit, true);
    assert.strictEqual(off.off.near99, true); assert.strictEqual(off.off.near101, false); assert.strictEqual(off.off.near0, true);
    assert.strictEqual(off.off.cook.berry, 3, '끔: 불 곁에서 그냥 조리'); assert(!/꺼져/.test(off.off.cook.note));
    assert.deepStrictEqual(off.off.feed.ret, [false, false, false]); assert.strictEqual(off.off.feed.inv, '{"wood":5,"twig":2,"item_wall":1,"charcoal":1}', '끔: 넣기가 아무것도 안 먹는다'); assert.strictEqual(off.off.feed.same, true, '끔: 넣기가 건물 칸을 안 바꾼다');
    assert.deepStrictEqual(off.dry, { none: 1, indoor: 0.3, fire: 0.05 });
    assert.strictEqual(off.hot, 0.05); assert(off.noFire > 0.2);
  },
};
check('제품 모듈(fire-fuel · fire-items)이 있다', () => assert(!LOAD_ERR, LOAD_ERR));
const ON = run('1'), OFF = run('0');   // ★[T2113] 켬 기본 — 끔 팔은 '0'
check('일꾼 둘 rc 0', () => { assert(ON.o && OFF.o, 'worker 출력: ' + (ON.stderr + OFF.stderr).slice(-600)); assert.strictEqual(ON.o.on, true); });
if (ON.o && OFF.o) for (const k of Object.keys(A)) check(k, () => A[k](ON.o, OFF.o));
// 순수 함수 쪽 — 한 걸음으로 끝까지 태운 것과 잘게 쪼갠 것이 같다(걸음 크기와 무관) · 열 보존 · 끈 불은 안 탄다
check('ⓗ 순수 — 한 걸음 vs 천 걸음(걸음 크기와 무관) · 낸 열 = 넣은 열(ρ ∈ {0, 0.5, 1})', () => {
  for (const rho of [0, 0.5, 1]) {
    const L0 = F.addLumps([], [{ k: 'wood', n: 2 }, { k: 'twig', n: 3 }, { k: 'charcoal', n: 1 }, { k: 'fiber', n: 2 }, { k: 'plank', n: 1 }]), env = { rho, Dr: 0.73 }, E = F.heatSum(L0);
    const total = F.outH(L0, env), one = F.burn(L0, total * 2, env); near(one.emitted, E, 1e-9, `ρ ${rho} 한 걸음 열 ${one.emitted}`);
    let L = L0, em = 0, used = 0; const n = 1000; for (let i = 0; i < n; i++) { const r = F.burn(L, total / n * 1.0000001, env); L = r.lumps; em += r.emitted; used += r.used; }
    near(em, E, 1e-8, `ρ ${rho} 천 걸음 열`); near(used, total, 1e-6, `ρ ${rho} 천 걸음 시간`); assert.strictEqual(L.length, 0);
  }
});
// 미끼 — 바뀐 곳 1곳 · 그 이름의 단언이 빨강
const BAIT_EXPECT = {
  A: 'ⓕ 끔 = 바이트 같음 — 불 곁 99 px 참 · 101 px 거짓 · 건물 칸 불변 · 조리 그대로 · 넣기가 품목을 안 먹음 · 마름 값',
  B: 'ⓖ 지붕 몫 이음 — ρ 0 → 1 을 0.01 걸음으로 타는 빠르기 · s 의 걸음 차가 0.01 몫 안(계단 0)',
};
function baitRed(bait) {
  const r1 = run('1', bait), r0 = run(null, bait);
  assert(r1.stderr.includes('T1565_BAIT_SITES=1') && r0.stderr.includes('T1565_BAIT_SITES=1'), '미끼가 제품 한 곳을 바꿨다(1곳)');
  assert(r1.o && r0.o && !r1.stderr.includes('WORKER_ERR') && !r0.stderr.includes('WORKER_ERR'), '미끼 일꾼이 문법 오류로 죽지 않았다: ' + (r1.stderr + r0.stderr).slice(-300));
  let red = false; try { A[BAIT_EXPECT[bait]](r1.o, r0.o); } catch (e) { red = true; }
  assert(red, '그 단언이 빨강이어야 한다: ' + BAIT_EXPECT[bait]);
}
check('미끼 A — 바꾼 자리 1곳(끔 길에서 불이 첫 땔감을 센다): "ⓕ 끔 = 바이트 같음" 빨강', () => baitRed('A'));
check('미끼 B — 바꾼 자리 1곳(지붕 몫을 0/1 로 반올림): "ⓖ 지붕 몫 이음" 빨강', () => baitRed('B'));
console.log(`\n=== test-t1565-fire-fuel: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
