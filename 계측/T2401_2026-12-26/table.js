'use strict';
// T2401 계측(제품 무변) — 닭고기(`meat_chicken`)가 길마다 무엇으로 세어지나: 잡기 → 가르기 → 먹기 · 상하기 · 굽기 · 훈제 · 상자 · 기부 · 거래소 · 부탁 · 되사기. 진짜 존 함수로 한 번씩
//   쓰는 법: node 계측/T2401_2026-12-26/table.js [나무 자리]   (다른 나무를 주면 그 코드로 · 짐승은 곁에 세운다 — 찾아가는 걸음만 건너뜀)
const path = require('path'), R = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), S = (f) => require(path.join(R, f));
S('scripts/lib-port').noCentral();
const TMP = path.join(S('scripts/lib-tmp').dir('t2401tab'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(S('scripts/lib-port').port(39995)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });
const B = 'meat_chicken';
(async () => {
  const _l = console.log; console.log = console.warn = console.error = () => {};
  const H = S('server/zone.js').__testBind(), SV = H.SimVillages, K = S('server/kcal.js'), W = S('server/weights.js'), Sp = S('server/spoil.js'), GL = S('server/granary-lots.js'), A = S('server/animals.js'), Z = S('server/zone-config.js').ZONES;
  for (let i = 0; i < 100 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  H.__e2eFreezeZoneDay(true);
  const J = JSON.stringify, C = (t) => t * 32 + 16, v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), L = SV.eventLedger, sto = vil.econ.storage, got = [];
  let seq = 0;
  const man = (inv) => { const id = 'h' + seq++; return { pid: id, playerId: id, id, name: '사냥꾼', persistent: false, x: C(v.cx), y: C(v.cy), floor: 0, isNpc: false, hunger: 50, thirst: 60, hp: 1e6, maxHp: 1e6, inventory: inv, toolItems: [{ id: 'sp', type: 'crude_blade', d: 1e5, max: 1e5 }], equipment: [], equipSlots: {}, equipped: 'sp', craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vx: 0, vy: 0, lastAttackAt: 0, lastRangedAt: 0, vp: 0, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; };
  const run = (f) => { const n = got.length; let e = ''; try { f(); } catch (x) { e = ' !' + x.message; } return got.slice(n).map((x) => x.text).filter(Boolean).join(' | ') + e; };
  _l(`■ 열량 ${K.kcalOf(B) || '없음'} · ${W.kgOf(B)} kg · 보관 ${Sp.shelfOf(B)}날 · 묶음 품목 ${H.Lots.isLot(B)} · 넣기 표 ${SV.playerVillageDepositMap()[B] || '없음'} · 부탁 몫 ${J(L.deliverable.hunt.get('meat'))}`);
  for (const id of ['pheasant', 'quail']) {
    const p = man({}), m = H.spawnMob(id, { x: p.x + 10, y: p.y }); let hits = 0;
    for (; hits < 100 && H.mobs.has(m.mid); hits++) { p.x = m.x - 10; p.y = m.y; p.lastAttackAt = 0; await H.tryAttack(p); await new Promise((r) => setTimeout(r, 30)); }
    const cp = [...H.corpses.values()].find((c) => c.killerPid === p.playerId); if (cp) { p.x = cp.x; p.y = cp.y; run(() => H.butcherCorpse(p, cp.cid)); }
    _l(`■ 잡기 ${id} — 한반도에 저절로 섬 ${A.huntableInBiome(Z.hanbando.biome, 'hanbando').includes(id)} · ${hits}대 → 가른 뒤 ${J(p.inventory)}`);
  }
  for (const it of ['meat_raw', B]) {
    _l(`\n[${it}]`);
    let p = man({ [it]: 3 }); let t = run(() => H.doEat(p, it, 1)); _l(`  먹기: 허기 50 → ${p.hunger} · 남은 ${p.inventory[it]} · ${t}`);
    _l(`  굽기: 이 고기를 쓰는 요리 ${J(Object.entries(H.COOK_RECIPES || {}).filter(([, r]) => r.cost && r.cost[it]).map(([k]) => k))} · 갈무리(훈제 등) ${J(Object.entries(Sp.PRESERVE).filter(([, r]) => [].concat(r.from).includes(it)).map(([k]) => k))}`);
    _l(`  상함: 날 0 ~ 6 신선도 ${[0, 1, 2, 3, 4, 5, 6].map((d) => +Sp.ofAges(it, [{ d: 0, n: 1 }], d).fresh.toFixed(2)).join(' ')}`);
    p = man({ [it]: 3 }); let s0 = Object.assign({}, sto); t = run(() => H.tryVillageDonate(p, v.id, { [it]: 2 })); _l(`  곳간 기부 2개: 남은 ${p.inventory[it]} · 칸 ${J(Object.keys(sto).filter((k) => sto[k] !== s0[k]).map((k) => [k, +(sto[k] - (s0[k] || 0)).toFixed(3)]))} · ${t}`);
    p = man({ [it]: 20 }); sto.stone = 5000; t = run(() => H.tryVillageTradeExec(p, v.id, it === B ? B : 'meat', 'stone', 5)); _l(`  거래소에 돌로 팔기: 남은 ${p.inventory[it]} · 돌 ${p.inventory.stone || 0} · ${t}`);
    for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); L.loadRequest(v.id, { item: 'meat', qty: 20, filled: 0, rewItem: 'stone', rewQty: 80, day: 0 });
    p = man({ [it]: 20 }); sto.meat = 0; GL.sync([vil.econ]); t = run(() => H.tryVillageDeliver(p, v.id, 'meat', undefined)); _l(`  고기 부탁 20에 스무 개: 남은 ${p.inventory[it]} · 돌 ${p.inventory.stone || 0} · 고기 칸 ${sto.meat} · 장부 ${J((GL.ledger(vil.econ, 'meat') || []).map((r) => [r.it, r.u]))} · ${t}`);
    if (sto.meat > 0) { for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); const b = man({ stone: 3000 }); t = run(() => H.tryVillageTradeExec(b, v.id, 'stone', 'meat', 100)); const g = Object.keys(b.inventory).find((k) => /^meat/.test(k) && b.inventory[k] > 0); _l(`  다른 사람이 그 고기 칸을 돌로 삼: ${J(b.inventory)} · ${t}`);
      if (g) { t = run(() => H.doEat(b, g, 1)); _l(`  산 것을 먹기: 허기 50 → ${b.hunger} · ${t}`); } }
  }
  // 반쯤 묵은(신선도 0.5) 것 · 다 상한 것을 내면 — 나이는 상함까지 간 몫(0 ~ 1)
  for (const [it, age] of [[B, 0.5], [B, 1], ['meat_raw', 0.5], ['meat_raw', 1]]) {
    for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); L.loadRequest(v.id, { item: 'meat', qty: 20, filled: 0, rewItem: 'stone', rewQty: 80, day: 0 });
    const p = man({ [it]: 20 }); sto.meat = 0; sto.stone = 5000; GL.sync([vil.econ]); H.Lots.reconcile(p, it, p.inventory, H.zoneGameDay()); for (const r of H.Lots.of(p, it)) r.e = age * Sp.shelfOf(it);
    const t = run(() => H.tryVillageDeliver(p, v.id, 'meat', undefined)); _l(`\n[묵은 ${it} · 상함까지 ${age}] 고기 칸 ${sto.meat} · 장부 ${J(GL.ledger(vil.econ, 'meat') || [])} · ${t}`);
    for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); const b = man({ stone: 3000 }); _l(`  돌로 삼: ${run(() => H.tryVillageTradeExec(b, v.id, 'stone', 'meat', 100))}`);
  }
  process.exit(0);
})().catch((e) => { process.stdout.write(e.stack + '\n'); process.exit(1); });
