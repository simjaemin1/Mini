// T2055 덧 — 탈 수 있는 것 전수(지금 표 · 고침 0): 넣을 수 있는 것(낱 + 레시피로 풀리는 것) · 못 넣는 것(회부 목록) · 목록 밖이나 탈 만한 것
//   node burnables.js > burnables.json
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39850)), DB_PATH: `/tmp/t2055-burn-${process.pid}.db`, T1565_FIRE_FUEL: '1', ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _l;
const Fz = Zone.__t1565Bind(), R = Fz.BUILDING_RECIPES;
const I = require(ROOT + '/server/fire-items'), F = require(ROOT + '/server/fire-fuel'), W = require(ROOT + '/server/weights');
const r2 = (v) => Math.round(v * 100) / 100;
const kgSrc = (k) => (W.CORE_KG && Object.prototype.hasOwnProperty.call(W.CORE_KG, k)) ? 'CORE' : (W.DERIVED_KG && Object.prototype.hasOwnProperty.call(W.DERIVED_KG, k)) ? 'DERIVED' : (W.ITEM_ALIAS && W.ITEM_ALIAS[k]) ? 'ALIAS' : W.kgOf(k) == null ? '빈칸(기본 1.0)' : 'specialty';
const env0 = { rho: 0, Dr: 1 };
const feed = Fz.feedableKeys().map((k) => {
  const L = I.lumpsOf(k, R), lumps = F.addLumps([], L), E = F.heatSum(lumps), b = I.BASE[k];
  return { k, kind: b ? '낱' : '레시피', lumps: L.map((x) => x.k + '×' + x.n).join(' '), kg: r2(W.kgOfOrDefault ? W.kgOfOrDefault(k) : W.kgOf(k)), kgSrc: kgSrc(k), q: b ? b.q : null, tau: b ? b.tau : null, E: r2(E),
    outH: r2(F.outH(lumps, env0)), s0: r2(F.sOf(lumps, env0)), srcEmpty: b ? !(b.src && b.src.length) : null };
});
const no = [].concat(I.NO_Q.map((k) => ({ k, why: 'q 미확인' })), I.NO_TAU.map((k) => ({ k, why: 'τ 미확인' })), I.STONY.map((k) => ({ k, why: '돌 든 레시피' })))
  .map((o) => Object.assign(o, { kg: r2(W.kgOf(k(o))), kgSrc: kgSrc(o.k) }));
function k(o) { return o.k; }
const listed = new Set([].concat(Fz.feedableKeys(), I.NO_Q, I.NO_TAU, I.STONY));
const re = /wood|log|twig|plank|pillar|rafter|charcoal|coal|fiber|thatch|straw|bark|cone|bone|oil|fat|tallow|wax|resin|dung|hide|leather|pelt|fur|grass|reed|bamboo|hemp|flax|cotton|paper|scroll|cork|rubber|latex|sheaf|husk|nut|peat|sulfur|item_/;
const outside = W.allIds().filter((x) => re.test(x) && !listed.has(x)).map((x) => ({ k: x, kg: r2(W.kgOf(x)), kgSrc: kgSrc(x), recipe: R[x] ? Object.keys(R[x]).filter((q) => q[0] !== '_').join('+') : null }));
const want = ['straw', 'bark', 'pine_cone', 'dung', 'oil', 'animal_fat', 'peat', 'reed'];
const absent = want.filter((x) => !W.allIds().includes(x));
process.stdout.write(JSON.stringify({ feed, no, outside, absentIds: absent, D_OPEN: r2(F.D_OPEN) }, null, 1) + '\n');
try { require('fs').unlinkSync(process.env.DB_PATH); } catch (e) {}
process.exit(0);
