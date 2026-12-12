'use strict';
// (@regress 없음 — T2074 계측 · 제품 0 · 세계 판 0) 저장본 DB 에서 집마다 마을 가림(villageShelter)과 겨울밤 바람 노출을 잰다.
//   가림 = villages.js `shelterAt` 식 그대로(반경 = 저장된 `_t740Side._maxRPx` · 가장자리 몫 0.35 · smoothstep · 마을 가운데 = ccx·SZ+SZ/2).
//   노출 = `server/wind.js exposureAt(x, y, day, shelter)` 그대로 · 지형 술어 = zone `isRockTileLocal`(셀 가운데 · 존 밖 = 트임) · `getForestMultiplier` 와 같은 꼴.
//   쓰는 법: node houses.js <w.db> <날> [out.json]   (better-sqlite3 · 읽기 전용)
const path = require('path');
const ROOT = path.join(__dirname, '../..');
const Database = require(path.join(ROOT, 'node_modules/better-sqlite3'));
const Terr = require(path.join(ROOT, 'server/terrain'));
const Wind = require(path.join(ROOT, 'server/wind'));
const ZW = 70016, ZH = 130016, Z = 'hanbando', SZ = 32, EDGE = 0.35;
Wind.bindTerrain({
  isRock: (x, y) => { if (x < 0 || y < 0 || x >= ZW || y >= ZH) return false; const tx = Math.floor(x / 32), ty = Math.floor(y / 32); return Terr.isRockCellLocal(Z, tx * 32 + 16, ty * 32 + 16); },
  forestMult: (x, y) => { try { return Terr.getForestMultiplier(Z, x, y); } catch (e) { return 1; } },
});
const [dbp, dayS, out] = process.argv.slice(2);
const DAY = +dayS;
const db = new Database(dbp, { readonly: true, fileMustExist: true });
const vils = db.prepare('select id, name, cx, cy, econ_state from villages').all().map((r) => {
  let R = null, pop = null;
  try { const e = JSON.parse(r.econ_state); const s = e && e._t740Side; if (s && Number.isFinite(+s._maxRPx)) R = +s._maxRPx; pop = Array.isArray(e.npcs) ? e.npcs.length : null; } catch (e) {}
  // 부팅 반경 = 가장 먼 마을 행 + 3칸 · 경계(hall bnd) + 2칸(villages.js 부팅 식) — T2005 켬 = 저장 값과 큰 쪽
  const far = db.prepare('select max((cx-?)*(cx-?)+(cy-?)*(cy-?)) m from village_buildings where village_id = ?').get(r.cx, r.cx, r.cy, r.cy, r.id).m;
  let Rb = (Math.max(4, Math.sqrt(far || 0)) + 3) * SZ;
  const hall = db.prepare("select data from village_buildings where village_id = ? and type = 'hall'").get(r.id);
  try { const bnd = hall && JSON.parse(hall.data).bnd; if (Array.isArray(bnd) && bnd.length) { let m = 0; for (let i = 0; i < bnd.length; i += 3) { const d = Math.hypot(bnd[i], bnd[i + 1]); if (d > m) m = d; } Rb = Math.max(Rb, (m + 2) * SZ); } } catch (e) {}
  return { id: r.id, name: r.name, ccx: r.cx, ccy: r.cy, Rsaved: R, Rboot: Math.round(Rb), R: process.env.T2074_R === 'saved' ? R : Math.max(R || 0, Math.round(Rb)), pop };   // T2074_R=saved = T2005 끔(저장 값만)
});
function shelterAt(px, py) {   // villages.js shelterAt 글자 그대로(state.villages → vils)
  let best = 0;
  for (const vil of vils) {
    const R = Math.max(200, vil.R || 800);
    const dx = (vil.ccx * SZ + SZ / 2) - px, dy = (vil.ccy * SZ + SZ / 2) - py;
    const d2 = dx * dx + dy * dy;
    if (d2 >= R * R) continue;
    const inner = R * (1 - Math.max(0.02, Math.min(0.9, EDGE)));
    const d = Math.sqrt(d2);
    let s = d <= inner ? 1 : 1 - (d - inner) / (R - inner);
    s = s * s * (3 - 2 * s);
    if (s > best) { best = s; if (best >= 0.9999) break; }
  }
  return +best.toFixed(4);
}
const houses = db.prepare("select village_id v, cx, cy from village_buildings where type = 'house'").all();
const rows = houses.map((h) => { const x = h.cx * SZ + SZ / 2, y = h.cy * SZ + SZ / 2, sh = shelterAt(x, y); return { v: h.v, cx: h.cx, cy: h.cy, sh, wx: +Wind.exposureAt(x, y, DAY, sh).toFixed(4), wx0: +Wind.exposureAt(x, y, DAY, 0).toFixed(4) }; });
const res = { db: dbp, day: DAY, season: +Wind.seasonWind(DAY).toFixed(3), vils, houses: rows };
if (out) require('fs').writeFileSync(out, JSON.stringify(res));
const b = (s) => s >= 0.9999 ? '1' : s >= 0.5 ? '0.5~1' : s > 0 ? '<0.5' : 'out';
const tot = {}; for (const r of rows) tot[b(r.sh)] = (tot[b(r.sh)] || 0) + 1;
console.log(JSON.stringify({ day: DAY, season: res.season, houses: rows.length, bins: tot, wxMax: Math.max(...rows.map((r) => r.wx)) }));
