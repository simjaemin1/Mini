// T2113 덧 — 땔감 켬 세계의 마을 사람 불(live-d100b 저장본 · 실제 시계 한 밤 · 틀 0 · 값 무변).
//   불 꼴을 셋으로 가른다: ⓐ 땔감 먹는 모닥불(_ffManaged) — 주인 갈래별 · 켜짐 ⓑ 화덕(T1066 시설 · hearth) — 움집 캐리어 주인 갈래(마을 집 · 쉼터 · 플레이어 움집)
//   ⓒ 도적 은거지 불(_camp1079). 30초마다 줄 · 현지 몫이 밤(≥ 0.7)을 지나 해 뜬 뒤 끝.
//   node --experimental-sqlite d100night.js <w.db>
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39980)), DB_PATH: process.argv[2], T1565_FIRE_FUEL: '1', T2071_FIRE_ON_FLOOR: '1',
  VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', VILLAGE_NPC_CAP: 'Infinity', VILLAGE_CARAVAN_MAX: '0', T315_MAPBEDS: '1', T627_TRIP_DAY: '1', T696_WAL: '0', T941_BATTLE_DAY: '1', T1013_BAND_DAY: '1', T990_ECON_DAY: '1', T640_BOOT_SLICE: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const t0 = Date.now();
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), F = Zone.__t1565Bind(), S = B.BUILDING_SIZE;
const C = require(ROOT + '/server/zone-config'); const HH = require(ROOT + '/server/hut-hearth');
const done = (o) => { process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r3 = (v) => Math.round(v * 1000) / 1000;
const xc = H.ZONE.worldOffsetX + H.ZONE.zoneWidth / 2;
const lp = () => r3(C.localPhase(xc, Date.now()));
const who = (o) => { o = String(o || ''); return o.startsWith('npc_simvil_') ? 'npc_simvil' : o.startsWith('npc_') ? 'npc' : (o === 'bandit_den' ? 'bandit_den' : (o ? (/^p|^acc|^g/.test(o) ? 'player?' : o.slice(0, 12)) : '(없음)')); };
(async () => {
  const SV = Zone.__t2002Bind().SimVillages; const VL = () => { const V = SV.villages; return V instanceof Map ? Array.from(V.values()) : (Array.isArray(V) ? V : Object.values(V || {})); };
  for (let i = 0; i < 600 && !VL().length; i++) await sleep(500);
  const out = { bootSec: Math.round((Date.now() - t0) / 1000), vils: VL().length, on: [F.T1565_FIRE_FUEL, F.T2071_FIRE_ON_FLOOR], day: H.zoneGameDay(), lp0: lp() };
  const snap = () => {
    const now = Date.now(), r = { t: r3((now - t0) / 60000), lp: lp(), managed: {}, managedLit: 0, camp1079: 0, campOther: 0, hearth: {}, carrierTypes: {} };
    for (const b of B.buildings.values()) {
      if (b.type === 'campfire') {
        if (b.data && b.data._camp1079) r.camp1079++;
        else if (F._ffManaged ? F._ffManaged(b) : (!b.hearth && (b.floor | 0) === 0)) { const k = who(b.ownerId); r.managed[k] = (r.managed[k] || 0) + 1; try { const v = F._ffView(b, now); if (v && v.lit) r.managedLit++; } catch (e) {} }
        else r.campOther++;
      }
      if (HH.isCarrier(b, S)) { const own = F._t2096OwnHut ? F._t2096OwnHut(b) : null; const k = who(b.ownerId) + (own ? '·내움집' : ''); r.carrierTypes[k] = (r.carrierTypes[k] || 0) + 1; }
    }
    const facs = F._facilities ? F._facilities() : [];
    for (const f of facs) if (f.hearth) { const k = who(f.carrier && f.carrier.ownerId) + ':' + f.hearth; r.hearth[k] = (r.hearth[k] || 0) + 1; }
    r.people = Array.from(B.players.values()).filter((p) => p.isNpc).length;
    return r;
  };
  // 쉼터 — 'shelter' 행 수 · 그 둘레 캐리어
  out.shelterRows = Array.from(B.buildings.values()).filter((b) => b.type === 'shelter').length;
  out.shelterCarrierOwners = {};
  for (const b of B.buildings.values()) if (b.type === 'shelter') { const c = Array.from(B.buildings.values()).find((q) => HH.isCarrier(q, S) && Math.abs(q.x - b.x) < 8 * S && Math.abs(q.y - b.y) < 8 * S); const k = c ? who(c.ownerId) : '(캐리어 없음)'; out.shelterCarrierOwners[k] = (out.shelterCarrierOwners[k] || 0) + 1; }
  const tl = [snap()]; let sawNight = false; const end = Date.now() + 30 * 60000; let last = Date.now();
  while (Date.now() < end) {
    await sleep(5000); const L = lp(); if (L >= 0.7) sawNight = true;
    if (Date.now() - last >= 60000) { last = Date.now(); tl.push(snap()); }
    if (sawNight && L > 0.03 && L < 0.5) break;
  }
  tl.push(snap()); out.tl = tl; out.sawNight = sawNight; out.dayEnd = H.zoneGameDay();
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
