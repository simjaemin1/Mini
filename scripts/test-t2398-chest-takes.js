#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 3
// === scripts/test-t2398-chest-takes.js — T2398: 상자는 무게가 있는 물건이면 받는다 · 놓기 전에 막는 문 = 서버 겹침 문 ==========
// ★왜: 상자의 손 목록이 146가지에서 멈춰 삯 곡식(`food`) · 잔가지 · 광물 · 낚은 물고기를 거절했다(보고/T2397). 화면의 `isPlacementBlocked` 는 존 원점을 빼서
//   한반도 존에서 한 번도 안 걸렸고, 움집 안에 상자를 놓으면 3초 막대가 다 차고서야 거절됐다.
//   ① 정본(무게표 · 이름표)의 품목이 다 들어감 — 안 받는 것은 개체 도구 · 장비 · 돌덩이뿐 · 표에 새로 선 품목은 저절로
//   ② 받는 품목 전부를 진짜 `tryChestPut` → `tryChestTake` 로 왕복 — 개수 · 개체 kg · 로트(얻은 순간 · 노출) · 신선도 그대로
//   ③ 거절 · 모자람 글에 코드 이름이 안 샘
//   ④ 진짜 움집 · 벽 · 계단 · 모닥불 · 남의 땅 둘레에서 화면의 문(제품 글자 그대로)과 진짜 `_tryBuildAt` 의 답이 칸마다 같음
//   미끼 셋: ㉠ 정본에서 읽는 줄을 뺀 존 → ① 빨강 · ㉡ 원점을 도로 뺀 화면 → ④ 빨강 · ㉢ 땅 임자를 접속 번호로 보는 화면 → ④ 빨강(제 집터를 막음)
// 실행: node scripts/test-t2398-chest-takes.js   (몇 초)
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const LB = require('./lib-bait');
const ADD = '!(k in EQUIPMENT_RECIPES)) CHEST_ALLOWED_ITEMS.add(k);';
const NEW = 'zz_t2398';   // 무게표에 새로 선 품목(제품에 없는 이름)

if (process.env.T2398_CHILD) {
  const TMP = require('./lib-tmp').dir('t2398');
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46180)), DB_PATH: path.join(TMP, 'z.db'), ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0',
    VILLAGE_DAY_MS: String(3600 * 1000) });
  const out = { baitN: 0 };
  if (process.env.T2398_CHILD === 'bait') {
    const M = require('module'), c0 = M.prototype._compile, zf = path.join(ROOT, 'server', 'zone.js');
    M.prototype._compile = function (src, f) { if (f === zf) { const r = LB.swap(src, ADD, '!(k in EQUIPMENT_RECIPES)) void 0;'); out.baitN = r.n; src = r.src; } return c0.call(this, src, f); };
  }
  const S0 = require(path.join(ROOT, 'server', 'specialty.js'));
  S0.RESOURCES[NEW] = { ko: '시험품', weight: 1.5, category: 'agri' };
  console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server', 'zone.js')).__testBind();
  H.__e2eFreezeZoneDay(true);
  const { Weights, Lots, Carry } = H, Spoil = require(path.join(ROOT, 'server', 'spoil.js')), Body = require(path.join(ROOT, 'server', 'body.js'));
  const finish = () => { process.stdout.write('@@' + JSON.stringify(out) + '\n', () => process.exit(0)); };
  const man = (name, x, y) => {
    const got = [], p = { pid: 'p_' + name, playerId: 'ts_' + name, id: 'ts_' + name, name, persistent: false, x, y, vx: 0, vy: 0, floor: 0, hp: 100, maxHp: 100, hunger: 60, thirst: 60, inventory: {}, toolItems: [], equipment: [], equipSlots: {},
      craftSkill: {}, dishes: [], lots: {}, oreLedger: {}, oreCarry: {}, got, ws: { readyState: 1, send: (s) => { try { got.push(JSON.parse(s)); } catch (e) {} } } };
    Body.ensure(p); H.players.set(p.pid, p); return p;
  };
  const said = (p, f) => { const n = p.got.length, r = f(); return { r, t: p.got.slice(n).filter((m) => m.type === 'notice').map((m) => m.text).join(' / ') }; };

  // ① 목록
  const inst = new Set([...Object.keys(H.TOOL_MAX_DURABILITY), ...Object.keys(H.EQUIPMENT_RECIPES)]);
  const ids = Weights.allIds(), has = (k) => H.CHEST_ALLOWED_ITEMS.has(k);
  out.table = ids.length; out.size = H.CHEST_ALLOWED_ITEMS.size;
  out.refused = ids.filter((k) => !has(k)); out.refusedNotInst = out.refused.filter((k) => !inst.has(k));
  out.named = Object.fromEntries(['food', 'twig', 'pebble', 'iron_ore', 'copper', 'crucian', 'salmon', 'grilled_crucian', 'acorn', 'item_chest', 'fresh_water', NEW].map((k) => [k, has(k)]));
  out.chunk = has('ore_chunk');
  const META = ['floor', 'hp', 'damaged', 'tribe_id', ...H.GuildTreasuryMeta || require(path.join(ROOT, 'server', 'guild-treasury.js')).META_KEYS];
  out.clash = [...H.CHEST_ALLOWED_ITEMS].filter((k) => META.includes(k) || k.startsWith('_'));
  if (process.env.T2398_CHILD === 'bait') { finish(); return; }

  (async () => {
    // ② 왕복 — 품목마다 새 가방: 개체 다섯(kg 다 다름) · 로트 둘(두 날 · 어제)
    const day = H.zoneGameDay(), bx = { id: 'b_t2398', dbId: null, type: 'chest', ownerId: 'ts_a', ownerName: 'a', x: 5010, y: 5000, data: { wood: 0, stone: 0, floor: 0 }, floor: 0 };
    H.buildings.set(bx.id, bx);
    const snap = (p, k) => JSON.stringify({ n: p.inventory[k] || 0, kg: Carry.entries(p, k).map((e) => [e.kg, e.d]), lots: Lots.of(p, k).map((l) => [l.k, l.n, +(+l.e || 0).toFixed(5)]), fresh: Lots.isLot(k) ? +Spoil.bestOf(k, Lots.of(p, k), day).toFixed(5) : null });
    const bad = []; let lotN = 0, aged = 0, trips = 0;
    for (const k of H.CHEST_ALLOWED_ITEMS) {
      const p = man('a', 5000, 5000); p.inventory[k] = 5;
      if (Lots.isLot(k)) { lotN++; Lots.note(p, k, 2, day - 2); Lots.note(p, k, 3, day - 1); }
      for (let i = 0; i < 5; i++) Carry.noteInstance(p, k, Weights.kgOf(k) * (1 + i / 10), day - 1);
      H.sendInventory(p);
      const s0 = snap(p, k); if (Lots.isLot(k) && JSON.parse(s0).fresh < 1) aged++;
      H.tryChestPut(p, bx.id, k, 5);
      const mid = [bx.data[k], p.inventory[k]].join();
      await H.tryChestTake(p, bx.id, k, 5);
      const s1 = snap(p, k); trips++;
      if (mid !== '5,0' || s0 !== s1 || bx.data[k] !== 0 || bx.data._led || bx.data._lots) bad.push([k, mid, s0, s1]);
      delete bx.data[k]; delete bx.data._led; delete bx.data._lots;
    }
    out.trip = { n: trips, lotN, aged, bad: bad.slice(0, 4), badN: bad.length };

    // ③ 글
    const q = man('a', 5000, 5000); q.inventory = { saw: 1, ore_chunk: 3.5 };
    out.words = [said(q, () => H.tryChestPut(q, bx.id, 'saw', 1)).t, said(q, () => H.tryChestPut(q, bx.id, 'ore_chunk', 1)).t, said(q, () => H.tryChestPut(q, bx.id, 'food', 1)).t];
    { const n = q.got.length; await H.tryChestTake(q, bx.id, 'saw', 1); await H.tryChestTake(q, bx.id, 'food', 1); out.words.push(...q.got.slice(n).filter((m) => m.type === 'notice').map((m) => m.text)); }

    // ④ 진짜 움집 둘레 — 존의 답과 화면의 답
    const T = 32, C = (t) => t * T + T / 2, SX = 1285, SY = 1325, A = man('b', C(SX), C(SY));
    A.toolItems.push({ id: 't1', type: 'pickaxe', d: 100, max: 100 }); Object.assign(A.inventory, { wood: 99, stone: 99, pillar: 20, rafter: 20, thatch: 20, fiber: 50 });
    H.tryClaim(A, 'personal'); H.tryHutStart(A, A.x, A.y, 'small');
    const site = [...H.buildings.values()].find((b) => b.type === 'hut_site' && b.data.owner === A.playerId);
    for (let i = 0; i < 4 && site; i++) H.tryHutAdvance(A, site.id);
    out.hut = { floors: [...H.buildings.values()].filter((b) => b.type === 'floor' && b.ownerId === A.playerId).length, claims: [...H.claims.values()].filter((c) => c.ownerPid === A.playerId).length };
    H.claims.set('t2398x', { id: 't2398x', kind: 'personal', ownerPid: 'ts_other', x: (SX + 3) * T, y: (SY + 3) * T, w: T, h: T });
    H.claims.set('t2398m', { id: 't2398m', kind: 'personal', ownerPid: A.playerId, x: SX * T, y: (SY - 4) * T, w: T, h: T });   // 빈 내 땅 한 칸(제 땅을 막으면 드러남)
    const put = (type, dx, dy, dir) => { const b0 = new Set(H.buildings.keys()), r = said(A, () => H._tryBuildAt(A, type, 0, type === 'wall' || type === 'door' ? dir : null, dir, { skipCost: true, atX: C(SX + dx), atY: C(SY + dy) }));
      return { ok: r.r === true, t: r.t, ids: [...H.buildings.keys()].filter((k) => !b0.has(k)) }; };
    const undo = (r) => { const x = A.x, y = A.y, cl = H.claims.get('t2398x'); H.claims.delete('t2398x'); for (const id of r.ids) { const b = H.buildings.get(id); if (!b || (b.floor || 0) !== 0) continue; A.x = b.x; A.y = b.y; H.doDismantleBuilding(A, id); } A.x = x; A.y = y; if (cl) H.claims.set('t2398x', cl); if (r.ids.some((id) => H.buildings.has(id))) out.left = (out.left || 0) + 1; };   // 정본 헐기 — 벽 색인까지 지운다
    out.extra = [put('wall', -3, -2, 'N'), put('door', -3, 3, 'E'), put('campfire', 3, -3, null), put('stair', -4, 1, 'N'), put('fence', 3, 0, 'N')].map((r) => r.ok ? 1 : r.t);
    const Z = require(path.join(ROOT, 'server', 'zone-config.js')).ZONES.hanbando, ox = Z.worldOffsetX, oy = Z.worldOffsetY;
    out.origin = [ox, oy];
    const src = fs.readFileSync(path.join(ROOT, 'public', 'client', '32-m-render.js'), 'utf8');
    const cut = (s) => { const i = s.indexOf('  function isPlacementBlocked('), j = s.indexOf('\n  }\n', i); return s.slice(i, j + 4); };
    const mk = (s) => new Function('conns', 'myFloor', 'myPlayerId', 'myPid', '_t1423NoAbs', '_t1423NoAt', 'lotPreviewWho', cut(s) + '\n; return isPlacementBlocked;')(
      new Map([['hanbando', { meta: { worldOffsetX: ox, worldOffsetY: oy }, buildings: H.buildings, claims: H.claims }]]), 0, A.playerId, A.pid, { on: false }, () => false, () => A.playerId);
    const G = { now: mk(src) }, b1 = LB.chain(src, [["Math.abs(ox + b.x - wx) < 32 && Math.abs(oy + b.y - wy) < 32", "Math.abs(b.x - ox - wx) < 32 && Math.abs(b.y - oy - wy) < 32"]]), b2 = LB.swap(src, 'if (cl.ownerPid !== who &&', 'if (cl.ownerPid !== myPid &&');
    G.sign = mk(b1.src); G.pid = mk(b2.src); out.baits = { sign: b1.n, pid: b2.n };
    const KIND = [['chest', [null]], ['workbench', [null]], ['campfire', [null]], ['floor', [null]], ['fence', ['N']], ['stair', ['N', 'W']], ['wall', ['N', 'S', 'E', 'W']], ['door', ['N', 'E']]];
    const why = {}, diff = { now: [], sign: [], pid: [] }; let n = 0, shut = 0, hutShut = 0;
    for (const [type, dirs] of KIND) for (const dir of dirs) for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) {
      if (Math.hypot(dx, dy) * T > 159) continue;
      const cx = SX + dx + ox / T, cy = SY + dy + oy / T, ans = {};
      for (const g of Object.keys(G)) ans[g] = !!G[g]('item_' + type, cx, cy, dir || 'N');
      const r = put(type, dx, dy, dir); undo(r); n++;
      if (!r.ok) { shut++; why[r.t.slice(0, 14)] = (why[r.t.slice(0, 14)] || 0) + 1; if (type === 'chest' && Math.abs(dx) < 2 && Math.abs(dy) < 2) hutShut += ans.now ? 1 : 0; }
      for (const g of Object.keys(G)) if (ans[g] !== !r.ok) diff[g].push([type, dir, dx, dy, r.t || '됨']);
    }
    out.door = { n, shut, hutShut, why, diff: { now: diff.now.slice(0, 6), nowN: diff.now.length, signN: diff.sign.length, pidN: diff.pid.length } };
    finish();
  })().catch((e) => { out.err = String(e && e.stack); finish(); });
  return;
}

let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const run = (arm) => { const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2398_CHILD: arm }), encoding: 'utf8', timeout: 120000, maxBuffer: 1 << 26 });
  const l = String(r.stdout).split('\n').find((x) => x.startsWith('@@')); if (!l) { console.log(String(r.stderr).slice(-1500)); return null; } return JSON.parse(l.slice(2)); };
const R = run('main'), B = run('bait');
if (!R || !B || R.err) { console.log('  ✗ 아이가 답을 안 냄', R && R.err); process.exit(1); }
console.log('\n① 목록');
ok(Object.values(R.named).every(Boolean), '곡식 · 잔가지 · 자갈 · 광물 · 낚은 · 구운 물고기 · 도토리 · 가구 · 새로 선 품목을 받는다', JSON.stringify(R.named));
ok(R.refusedNotInst.length === 0 && R.refused.length > 0, `무게표 ${R.table} 가운데 안 받는 것은 개체 도구 · 장비뿐`, R.refused.join(' ') + (R.refusedNotInst.length ? ' ✗ ' + R.refusedNotInst.join(' ') : ''));
ok(R.chunk === false, '안 가려낸 돌덩이(kg · 숨은 장부)는 안 받는다');
ok(R.clash.length === 0, '받는 품목 이름이 상자 데이터의 다른 칸 이름과 안 겹친다', R.clash.join(' '));
console.log('\n② 왕복');
ok(R.trip.n === R.size && R.trip.badN === 0, `받는 품목 ${R.trip.n} 전부 — 개수 · 개체 kg · 로트 · 신선도 그대로`, R.trip.badN ? JSON.stringify(R.trip.bad) : '');
ok(R.trip.aged > 20, `그 가운데 상하는 품목 ${R.trip.lotN} · 넣기 전에 이미 신선도 1 밑인 것 ${R.trip.aged}(다시 찍히면 드러남)`);
console.log('\n③ 글');
ok(R.words.length === 5 && R.words.every((t) => t && !/[a-z_]/.test(t.replace(/kg/g, ''))) && /^곡식/.test(R.words[2]), '거절 · 모자람 글에 코드 이름이 없다', R.words.join(' | '));
console.log('\n④ 놓기 문');
ok(R.hut.floors === 9 && R.hut.claims === 9 && R.extra.every((x) => x === 1) && (R.origin[0] > 0 || R.origin[1] > 0), '선행: 움집 바닥 아홉 · 집터 아홉 · 벽 · 문 · 모닥불 · 계단 · 울타리가 섰고 존 원점이 0 이 아니다', JSON.stringify([R.hut, R.extra, R.origin]));
ok(R.door.hutShut === 9, '움집 바닥 아홉 칸 — 상자는 막대 앞에서 막힌다', String(R.door.hutShut));
ok(!R.left && R.door.diff.nowN === 0 && R.door.shut > 50 && R.door.shut < R.door.n, `화면의 답 = 서버의 답 · ${R.door.n} 물음(서버 거절 ${R.door.shut})`, JSON.stringify(R.door.why) + (R.door.diff.nowN ? ` ✗ ${R.door.diff.nowN} ` + JSON.stringify(R.door.diff.now) : ''));
console.log('\n미끼');
ok(B.baitN === 1 && !B.named.food && !B.named[NEW] && B.refusedNotInst.length > 200, '미끼 ㉠ 정본에서 읽는 줄을 뺀 존 ⇒ ① 빨강', `바꾼 자리 ${B.baitN} · 다시 거절 ${B.refusedNotInst.length}`);
ok(R.baits.sign === 1 && R.door.diff.signN > 0, '미끼 ㉡ 원점을 도로 뺀 화면 ⇒ ④ 빨강', `바꾼 자리 ${R.baits.sign} · 어긋남 ${R.door.diff.signN}`);
ok(R.baits.pid === 1 && R.door.diff.pidN > 0, '미끼 ㉢ 땅 임자를 접속 번호로 보는 화면 ⇒ ④ 빨강', `바꾼 자리 ${R.baits.pid} · 어긋남 ${R.door.diff.pidN}`);
console.log(`\n=== T2398: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
