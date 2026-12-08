'use strict';
// (@regress 없음 — T1864 계측 · 읽기만 · 제품 0) 마을 몸의 "집 안": 존 판정(underRoofAt) ↔ 집 발자국 기하(태그 바닥 행 렉트) ↔ 활성 청크.
//   켜기: NODE_OPTIONS --require 이 파일 · T1864_DIAG=<폴더> (· T1864_DAYS=30). zone 아이에서만. 출력 <폴더>/t1864.jsonl
//   기하 = 존 메모리 `buildings` 의 floor 행 중 태그(hut · bld · gran) 렉트 안 칸 — `rooms.js villageRoofOf` 그 술어를 행에 직접(바닥 조회 = 활성 청크 격자를 안 거침).
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1864_DIAG && /server[\/\\]zone\.js$/.test(A1))) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(process.env.T1864_DIAG, 't1864.jsonl'), MAXD = +(process.env.T1864_DAYS || 30);
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
let cur = -1, n = 0;
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== cur) { cur = day; try { dump(day); } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ d: day, err: String(e && e.stack).slice(0, 600) }) + '\n'); } catch (e2) {} } }
  return _t.apply(this, arguments);
};
const NIGHT = new Set(['취침', '휴식']);
function dump(day) {
  if (++n > MAXD) return;
  const zm = require.cache[path.join(ROOT, 'server', 'zone.js')], Z = zm && zm.exports; if (!Z || !Z.__testBind) { fs.appendFileSync(OUT, JSON.stringify({ d: day, noZone: !!zm }) + '\n'); return; }
  const T = Z.__testBind(), R = require(path.join(ROOT, 'server', 'rooms')), SZ = T.BUILDING_SIZE || 32;
  // 기하 지도: 칸 → 지붕 종류(태그 floor 행 · 렉트 안)
  const geo = new Map(); let floors = 0, tagged = 0;
  for (const b of T.buildings.values()) { if (!b || b.type !== 'floor') continue; floors++;
    const d = b.data || {}; const kind = d.hut ? (d.shelter ? 'shelter' : 'hut') : d.bld ? 'bld' : d.gran ? 'gran' : null; if (!kind) continue;
    const cx = Math.floor(b.x / SZ), cy = Math.floor(b.y / SZ), f = b.floor || 0;
    if (R.villageRoofOf(b, cx, cy)) { tagged++; geo.set(cx + ',' + cy + ',' + f, kind); } }
  const o = { d: day, n: 0, noBed: 0, floors, tagged, bed: { zone: 0, geo: 0, act: 0, geoAct: 0, room: 0, kind: {} }, night: { n: 0, zone: 0, geo: 0, act: 0, kind: {} }, all: { zone: 0, geo: 0 } };
  for (const p of T.players.values()) { if (!p || !p.isNpc || p.simVillageId == null || !(p.hp > 0)) continue; o.n++;
    const hx = Math.floor(p.x / SZ), hy = Math.floor(p.y / SZ), hf = p.floor || 0;
    const zH = R.underRoofAt(hx, hy, hf), gH = geo.get(hx + ',' + hy + ',' + hf);
    if (zH) o.all.zone++; if (gH) o.all.geo++;
    if (NIGHT.has(p._lifeAct)) { o.night.n++; if (zH) o.night.zone++; if (gH) { o.night.geo++; o.night.kind[gH] = (o.night.kind[gH] || 0) + 1; } if (T.isPositionActive(p.x, p.y)) o.night.act++; }
    if (p.npcBedX == null) { o.noBed++; continue; }
    const bx = Math.floor(p.npcBedX / SZ), by = Math.floor(p.npcBedY / SZ);
    const zB = R.underRoofAt(bx, by, 0), gB = geo.get(bx + ',' + by + ',0'), aB = T.isPositionActive(p.npcBedX, p.npcBedY);
    if (zB) o.bed.zone++; if (gB) { o.bed.geo++; o.bed.kind[gB] = (o.bed.kind[gB] || 0) + 1; } if (aB) o.bed.act++; if (gB && aB) o.bed.geoAct++;
    if (R.roomAt(bx, by, 0)) o.bed.room++;
  }
  fs.appendFileSync(OUT, JSON.stringify(o) + '\n');
}
