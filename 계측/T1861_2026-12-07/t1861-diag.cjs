'use strict';
// (@regress 없음 — T1861 계측 · 읽기만) 마을 몸이 집 안(지붕 아래)인가 — 날마다 몸 전부: 침대 곁 · 지금 자리 지붕 · 침대 자리 지붕 · 바닥 행 · 마을 태그 · 하는 일.
//   켜기: NODE_OPTIONS --require 이 파일 · T1861_DIAG=<폴더>. zone 아이에서만. 출력 <폴더>/diag.jsonl
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1861_DIAG && /server[\/\\]zone\.js$/.test(A1))) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(process.env.T1861_DIAG, 'diag.jsonl');
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
let cur = -1, n = 0;
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== cur) { cur = day; try { dump(day); } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ d: day, err: String(e && e.stack).slice(0, 400) }) + '\n'); } catch (e2) {} } }
  return _t.apply(this, arguments);
};
function dump(day) {
  if (++n > 400) return;
  const zm = require.cache[path.join(ROOT, 'server', 'zone.js')], Z = zm && zm.exports; if (!Z || !Z.__t1861Bind) { fs.appendFileSync(OUT, JSON.stringify({ d: day, noZone: !!zm }) + '\n'); return; }
  const H = Z.__t1861Bind(), R = require(path.join(ROOT, 'server', 'rooms'));
  const o = { d: day, n: 0, bed: 0, roofHere: 0, roofBed: 0, floorBed: 0, tagBed: 0, noBed: 0, beh: {}, act: {}, ex: [] };
  for (const p of H.players.values()) { if (!p || !p.isNpc || p.simVillageId == null || !(p.hp > 0)) continue; o.n++;
    const bx = p.npcBedX != null ? p.npcBedX : p.npcHomeX, by = p.npcBedY != null ? p.npcBedY : p.npcHomeY;
    o.beh[p.behavior] = (o.beh[p.behavior] || 0) + 1; o.act[p._lifeAct || '-'] = (o.act[p._lifeAct || '-'] || 0) + 1;
    if (R.underRoofAt(Math.floor(p.x / 32), Math.floor(p.y / 32), p.floor || 0)) o.roofHere++;
    if (bx == null) { o.noBed++; continue; }
    if (Math.hypot(p.x - bx, p.y - by) < 48) o.bed++;
    const cx = Math.floor(bx / 32), cy = Math.floor(by / 32);
    if (R.underRoofAt(cx, cy, 0)) o.roofBed++;
    let ft = null; try { ft = R._D ? null : null; } catch (e) {}
    if (o.ex.length < 3) o.ex.push({ x: Math.round(p.x), y: Math.round(p.y), bx, by, beh: p.behavior, act: p._lifeAct, sj: p.simJob, hx: p.npcHomeX, hy: p.npcHomeY });
  }
  fs.appendFileSync(OUT, JSON.stringify(o) + '\n');
}
