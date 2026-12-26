'use strict';
// T2401 덧(제품 무변) — 짐 한도 둘: 같은 짐을 지고 화면 짐 줄(`carry.payload`)과 캐는 문(`mineOreCell`)이 각각 뭐라 하나. 맨몸 · 지게(+20 kg)
const path = require('path'), R = path.join(__dirname, '..', '..'), S = (f) => require(path.join(R, f));
S('scripts/lib-port').noCentral();
const TMP = path.join(S('scripts/lib-tmp').dir('t2401carry'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(S('scripts/lib-port').port(46100)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
const say = console.log; console.log = console.warn = console.error = () => {};
const H = S('server/zone.js').__testBind(), Carry = S('server/carry.js'), CH = S('server/chunk.js'), Sp = S('server/specialty.js'), biome = S('server/zone-config.js').ZONES.hanbando.biome;
let cell = null;
for (let k = 0; k < 60 && !cell; k++) for (const r of CH.generateChunkResources('hanbando', biome, k, k, CH.CHUNK_SIZE, new Set(), 0) || []) { const x = Math.floor(r.x / 32) * 32 + 16, y = Math.floor(r.y / 32) * 32 + 16; if (!H.isWaterTileLocal(x, y) && !H.isTerrainBlockedLocal(x, y)) { cell = { x, y }; break; } }
const got = [], p = { pid: 'c', playerId: 'c', name: 'c', ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) }, x: cell.x, y: cell.y, floor: 0, inventory: {}, equipment: [], equipSlots: {}, toolItems: [{ id: 'pk', type: 'pickaxe', d: 1e6, max: 100 }], equipped: 'pk', tribeId: null, hunger: 100, thirst: 100, oreCarry: {}, oreLedger: {}, craftSkill: {}, vp: 0, isDown: false, persistent: false };
H.players.set(p.pid, p);
for (const jige of [0, 20]) for (const lvl of [0, 10]) {
  p.equipment = jige ? [{ id: 'j', type: 'carrier', dura: 100, attrs: { load: jige } }] : []; p.equipSlots = jige ? { back: 'j', carrier: 'j' } : {}; p.craftSkill = { mining: lvl ? 1e6 : 0 };
  p.inventory = {};
  say(`\n■ ${jige ? '지게 진 몸(+' + jige + ' kg)' : '맨몸'} · 채굴 ${lvl ? '최고' : '처음'} · 한 덩이 평균 ${Sp.mineChunkKg(Sp.mineLevelF(p.craftSkill.mining)).toFixed(2)} kg · 한도: 짐 줄 ${Carry.payload(p).cap}`);
  for (const n0 of [20, 21, 22, 23, 24, 25, 26, 27, 34, 44]) {
    p.inventory = { ore_chunk: n0 }; p.lots = {}; p._mineT = 0; p._carryStage = 0; const n = got.length, c = Carry.payload(p); H.mineOreCell(p);
    const t = got.slice(n).filter((m) => m.type === 'notice').map((m) => m.text).join(' ');
    say(`  원석 ${n0} kg · 화면 ${c.kg}/${c.cap} ${c.over ? '넘음' : '안 넘음'} · 걸음 ×${c.moveMult} · 캐는 문 ${/가득/.test(t) ? '막음 — ' + t : '캠'}`);
  }
}
process.exit(0);
