// 플레이어 0 ↔ 곁: 마을 집 안 모닥불 지붕 몫 · NPC 지붕 몫 · 상자 · 걸음
const path = require('path'), ROOT = process.argv[2] || '/home/user/roof';
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '38991', DB_PATH: '/tmp/t2002probe-' + process.pid + '.db', ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', CENTRAL_URL: 'http://127.0.0.1:9' });
const _l = console.log; console.log = () => {}; console.warn = () => {};
const Z = require(path.join(ROOT, 'server/zone.js')); const H = Z.__t2002Bind();
const S = H.BUILDING_SIZE, hx = 2000, hy = 2000, R = [hx - 5, hy - 5, hx, hy - 2];
H.SimVillages.t1438HouseAt = (r) => (r && r[0] === R[0] ? { roof: 0.4, frame: 0.8 } : null);
for (let x = R[0]; x <= R[2]; x++) for (let y = R[1]; y <= R[3]; y++) { const data = { floor: 0, hut: R.slice() }, X = x * S + S / 2, Y = y * S + S / 2; const dbId = H.db.insertBuilding({ type: 'floor', owner_id: 'npc_simvil_1', owner_name: 'v', x: X, y: Y, data: JSON.stringify(data) }); const b = { id: 'b' + dbId, dbId, type: 'floor', x: X, y: Y, floor: 0, ownerId: 'npc_simvil_1', data }; H.buildings.set(b.id, b); H.chunkManager.insertBuilding(b); }
const at = (cx, cy) => ({ x: cx * S + S / 2, y: cy * S + S / 2, floor: 0 });
const fire = Object.assign({ id: 'f', type: 'campfire' }, at(hx - 3, hy - 4)), npc = Object.assign({ pid: 'n', isNpc: true, simVillageId: 1 }, at(hx - 3, hy - 4));
const yard = Object.assign({ id: 'y', type: 'campfire' }, at(hx - 3, hy + 2));
const read = () => ({ mem: [...H.buildings.keys()].length, ind1867: H._t1867Indoor(npc), act: H.activeN(), ff: H.ffRoof(fire), ffYard: H.ffRoof(yard), ind: H.isIndoorAt(fire), ind2002: H._t2002Indoor(fire), npcRoof: H._t1438Roof(npc, H._t1867Indoor(npc)), chestIn: H._t1438PlaceFields ? JSON.stringify(H._t1438PlaceFields(Object.assign({ type: 'chest' }, fire), 'chest_in')) : null, walk: H._t1536WalkMul(Object.assign({}, npc)) });
H.updateActive(); H.rebuildSpatial(); const far = read();
const pl = Object.assign({ pid: 'pl', isNpc: false, hp: 100 }, at(hx - 3, hy - 4)); H.players.set('pl', pl);
H.updateActive(); H.rebuildSpatial(); const near = read();
H.players.delete('pl'); H.updateActive(); H.rebuildSpatial(); const gone = read();
console.log = _l; process.stdout.write('@@'+JSON.stringify({ on: H.T2002_ROOF_ANYWHERE, d: H.T1438_DECAY, far, near, gone })+'\n');
process.exit(0);
