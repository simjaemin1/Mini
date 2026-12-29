// T2449 — 피라미(견줌: 붕어)로 손님이 할 수 있는 것: 배부름 · 초 · 짐 · 삯. 진짜 존 함수(새 세계 · 이 프로세스 안) · 제품 0줄 · 판 0
//   node 계측/T2449_2026-12-29/minnow.js
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '../..'), fs = require('fs'); require(path.join(ROOT, 'scripts/lib-port')).noCentral();
const DB = `/tmp/t2449-minnow-${process.pid}.db`;
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39449', DB_PATH: DB, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });
const _l = console.log; console.log = console.warn = console.error = () => {};
(async () => {
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages, R = (f) => require(path.join(ROOT, 'server', f)), W = R('weights.js'), F = R('facility.js'), Sp = R('spoil.js'), day = R('kcal.js').dayHunger(), GL = R('granary-lots.js');
  for (let i = 0; i < 200 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100)); H.__e2eFreezeZoneDay(true);
  const v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), sto = vil.econ.storage, L = SV.eventLedger, M = SV.playerVillageDepositMap(), today = H.zoneGameDay(), FE = R('fish-grill.js'), out = {}; let seq = 0;
  let FX = H.FOOD_EFFECTS; if (!FX) { const K = R('kcal.js'); FX = new Proxy({}, { get: (_, k) => ({ hunger: K.hungerOf ? K.hungerOf(k) : K.kcalOf(k) * day / K.DAY_KCAL }) }); }
  const man = (inv) => { const id = 'mn' + seq++, got = []; return { got, pid: id, playerId: id, id, name: '손님', persistent: false, x: v.cx * 32 + 16, y: v.cy * 32 + 16, floor: 0, isNpc: false, isDown: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: inv, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vx: 0, vy: 0, lastAttackAt: 0, vp: 0, ws: { readyState: 1, send: (s) => { try { const m = JSON.parse(s); if (m.type === 'notice') got.push(m.text); } catch (e) {} } } }; };
  for (const k of ['minnow', 'crucian']) { const g = 'grilled_' + k, d = 'dried_' + k, o = out[k] = { kg: W.kgOfOrDefault(k), 구운허기: +(+FX[g].hunger).toFixed(2), 굽는초: F.CRAFT_MS.cook / 1000 }; o.굽는동안빠짐 = +(o.굽는초 * day / 1440).toFixed(2); o.하루치마리 = Math.ceil(day / o.구운허기); o.하루치굽는분 = +(o.하루치마리 * o.굽는초 / 60).toFixed(1);
    const r = Sp.resolveFrom(Sp.PRESERVE.dry_fish, { [k]: 5 }); o.말리기 = { out: r.out, 허기: +(+FX[r.out].hunger).toFixed(2), 분: r.days * 24, 보관일: Sp.shelfOf(r.out) }; o.훈제 = Object.entries(Sp.PRESERVE).filter(([, q]) => q.kind === 'cook' && [].concat(q.from).includes(k)).map(([id]) => id);
    o.요리줄 = Object.entries(H.COOK_RECIPES).filter(([, q]) => q.cost[k]).map(([id, q]) => id + JSON.stringify(q.cost));
    for (const q of [1, 3, 10]) { for (const x of L.board(v.id)) L.claim(v.id, x.item, 1e9); sto.fish = 0; sto.stone = 5000; GL.sync([vil.econ]); L.loadRequest(v.id, { item: M[k], qty: q, filled: 0, rewItem: 'stone', rewQty: 640 * q, day: 0 }); const p = man({ [k]: q }); H.tryVillageDeliver(p, v.id, M[k]); const left = L.board(v.id).find((x) => x.item === M[k]); (o.부탁 = o.부탁 || []).push(`${q}마리 부탁에 ${q}마리: 남음 ${left ? left.remain : 0} · 돌 ${p.inventory.stone || 0}`); }
    for (const n of [20, 200]) { sto.stone = 5000; GL.sync([vil.econ]); const p = man({ [k]: n * 2 }); H.tryVillageTradeExec(p, v.id, M[k], 'stone', n); o['거래소' + n] = [p.inventory, p.got]; } }
  out.미끼로씀 = /minnow|피라미/.test(fs.readFileSync(path.join(ROOT, 'server/fishing.js'), 'utf8').replace(/\/\/.*/g, '').split('\n').filter((l) => /bait|미끼/.test(l)).join());
  out.건조대 = H.BUILDING_RECIPES ? H.BUILDING_RECIPES.drying_rack : null; out.허기하루 = day;
  _l(JSON.stringify(out, null, 1)); for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(DB + s); } catch (e) {} } process.exit(0);
})().catch((e) => { _l(e.stack); process.exit(1); });
