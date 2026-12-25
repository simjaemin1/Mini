'use strict';
// T2395 계측(제품 무변) — 고기 품목마다: 어느 짐승이 내나 · 존 첫 스폰에 드나 · 진짜 존 함수로 잡아 가른 것 · 열량 줄 · 넣기 표 칸 · 고기 부탁이 받나 · 거래소가 사고파나
//   쓰는 법: node 계측/T2395_2026-12-25/table.js [--되사기]   (짐승은 `spawnMob` 으로 곁에 세운다 — 찾아가는 걸음만 건너뜀)
const path = require('path'), R = path.join(__dirname, '..', '..'), S = (f) => require(path.join(R, f));
S('scripts/lib-port').noCentral();
const TMP = path.join(S('scripts/lib-tmp').dir('t2395tab'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(S('scripts/lib-port').port(39995)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });
const MEAT = ['meat_raw', 'meat_game', 'meat_bear', 'meat_beef', 'meat_mutton', 'meat_pork', 'meat_chicken', 'duck_meat'];
const ONLY_SWAP = process.argv.includes('--되사기');
(async () => {
  const _l = console.log; console.log = console.warn = console.error = () => {};
  const H = S('server/zone.js').__testBind(), SV = H.SimVillages, A = S('server/animals.js'), K = S('server/kcal.js'), W = S('server/weights.js'), Ev = S('server/events.js'), Z = S('server/zone-config.js').ZONES;
  for (let i = 0; i < 100 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  H.__e2eFreezeZoneDay(true);
  const say = (...a) => _l(...a), C = (t) => t * 32 + 16, v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), M = SV.playerVillageDepositMap(), D = SV.eventLedger.deliverable, sto = vil.econ.storage, got = [];
  const man = (inv) => ({ pid: 'h', playerId: 'h', id: 'h', name: '사냥꾼', persistent: false, x: C(v.cx), y: C(v.cy), floor: 0, isNpc: false, hunger: 50, thirst: 60, hp: 1e6, maxHp: 1e6, inventory: inv, toolItems: [{ id: 'sp', type: 'crude_blade', d: 1e5, max: 1e5 }], equipment: [], equipSlots: {}, equipped: 'sp', craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vx: 0, vy: 0, lastAttackAt: 0, lastRangedAt: 0, vp: 0, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } });
  const land = Object.keys(Z).filter((z) => !Z[z].isOcean && !Z[z].cleanZone);
  const src = {}; for (const id of Object.keys(A.ANIMALS)) for (const it of Object.keys(A.dropsOf(id, 'hanbando') || {})) if (MEAT.includes(it)) (src[it] = src[it] || []).push(id);
  say('존 biome', Z.hanbando.biome, '· 땅 존', land.length);
  for (const it of ONLY_SWAP ? [] : MEAT) {
    say(`\n■ ${it} · 열량 ${K.kcalOf(it) || '없음'} · ${W.kgOf(it)} kg · 넣기 표 칸 ${M[it] || '없음'} · 고기 부탁 ${Ev.requestItems(D, 'meat').includes(it) ? '받음' : '안 받음'}${D.hunt.get('meat') && D.hunt.get('meat')[it] ? ' 몫 ' + D.hunt.get('meat')[it] : ''}`);
    for (const id of src[it] || []) {
      if (it === 'meat_game' && id !== 'deer') continue;
      const at = land.filter((z) => A.huntableInBiome(Z[z].biome, z).includes(id)), p = man({}), m = H.spawnMob(id, { x: p.x + 10, y: p.y });
      let hits = 0; for (; hits < 400 && H.mobs.has(m.mid); hits++) { p.hp = 1e6; p.isDown = false; p.x = m.x - 10; p.y = m.y; p.lastAttackAt = 0; await H.tryAttack(p); await new Promise((r) => setTimeout(r, 30)); }
      const cp = [...H.corpses.values()].find((c) => c.killerPid === 'h'); if (cp) { p.x = cp.x; p.y = cp.y; H.butcherCorpse(p, cp.cid); }
      say(`   ${id}(${A.ANIMALS[id].ko}${A.ANIMALS[id].breeding ? ' · 가축' : ''}) 첫 스폰 존 ${at.length}곳${at.includes('hanbando') ? '(한반도 ○)' : '(한반도 ✗)'} · 잡기 ${H.mobs.has(m.mid) ? '✗' : '○'} ${hits}대 → ${JSON.stringify(p.inventory)}`);
    }
    const q = SV.villageTradeQuote(v.id, C(v.cx), C(v.cy), 'food', it, 1, null, {}); say(`   거래소에서 이 이름으로 사기: ${q && q.err ? '✗ ' + q.err : '○'}`);
  }
  // 거래소에 남이 판 곰고기를 되사면 곰고기로 나오나 — 곳간 칸 대표(사슴·들짐승고기)로 산다
  const txt = (n) => got.slice(n).map((x) => x.text).filter(Boolean).join(' | ');
  say('\n■ 되사기 — 사슴·들짐승고기 칸을 비우고 한 사람이 곰고기를 돌로 팔고, 다른 사람이 돌로 그 칸을 삼');
  const GL = S('server/granary-lots.js'); sto.meat_game = 0; GL.sync([vil.econ]); sto.stone = 5000; sto.food = 500;
  const a = man({ meat_bear: 80 }); let n0 = got.length; H.tryVillageTradeExec(a, v.id, 'meat_game', 'stone', 40);
  say('   판 뒤 칸', sto.meat_game, '· 장부', JSON.stringify((GL.ledger(vil.econ, 'meat_game') || []).map((r) => [r.it, r.u])), '·', txt(n0));
  const b = man({ stone: 3000 }); n0 = got.length; H.tryVillageTradeExec(b, v.id, 'stone', 'meat_game', 300); say('   산 사람 가방', JSON.stringify(b.inventory), txt(n0));
  process.exit(0);
})().catch((e) => { process.stdout.write(e.stack + '\n'); process.exit(1); });
