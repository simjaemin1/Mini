// T2190 — 물 없는 여섯 마을: 깨는 자리(쉼터 문 앞) → 가장 가까운 민물(땅만 · 벽 센 길) · 무엇 · 셈 ms
//   node --experimental-sqlite far.js <base.db 사본> <out.json> [상한=400]
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39970)), DB_PATH: process.argv[2], ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const H = Zone.__testBind(), SV = Zone.__t2002Bind().SimVillages;
const CAP = +(process.argv[4] || 400), NAMES = (process.env.FAR_NAMES || '광산1,광산3,임업1,농촌1,임업4,농촌10').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (f) => { const t = process.hrtime.bigint(); const r = f(); return [r, Number(process.hrtime.bigint() - t) / 1e6]; };
(async () => {
  const VL = () => { try { return (SV.__t1461.st().villages || []); } catch (e) { return []; } };
  for (let i = 0; i < 300 && !VL().length; i++) await sleep(500);
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  const rows = [];
  for (const nm of NAMES) { const v = VL().find((q) => q.name === nm); const sh = SV.shelterOf(v.dbId);
    const [, wms] = T(() => H._t2182Wake(sh.x, sh.y));
    const [s0, ms0] = T(() => H._t2161Search(sh.x, sh.y, false, CAP));
    const [s1, ms1] = T(() => H._t2161Search(sh.x, sh.y, true, CAP));
    const kind = (w) => { if (!w) return null; const px = w[0] * 32 + 16, py = w[1] * 32 + 16; return H._wellCellAt && H._wellCellAt(px, py) ? '우물' : (H._streamDrinkAt && H._streamDrinkAt(px, py) ? '개울' : (H.isWaterTileLocal(px, py) ? '큰 물(민물)' : '?')); };
    const [L, msL] = T(() => s1 ? (H._t2182Legs(sh.x, sh.y, 1, Math.ceil(s1.d) + 15) || H._t2182Legs(sh.x, sh.y, undefined, Math.ceil(s1.d) + 15)) : null);
    const [line, msLine] = T(() => H._t2161WaterLine(sh.x, sh.y));
    const r = { name: nm, at: { x: Math.round(sh.x), y: Math.round(sh.y) }, wakeMs: Math.round(wms), terr: s0 && { d: +s0.d.toFixed(1), w: s0.w, kind: kind(s0.w) }, ms0: Math.round(ms0), wall: s1 && { d: +s1.d.toFixed(1), w: s1.w, kind: kind(s1.w) }, ms1: Math.round(ms1), legs: L && { len: +L.len.toFixed(1), legs: L.legs.length, list: L.legs }, msL: Math.round(msL), line: line && line.text, readOk: line && line.readOk, lineLegs: line && line.legList, msLine: Math.round(msLine) };
    //   영토 칸(`village_buildings` terr 행 = zone-local-db `eachVillageCell`) 안의 민물 칸 · 우물 칸 · 개울 칸
    try { const LDB = require(ROOT + '/server/zone-local-db.js'); let n = 0, fresh = 0, well = 0, strm = 0; LDB.eachVillageCell(v.dbId, 'terr', (cx, cy) => { n++; const px = cx * 32 + 16, py = cy * 32 + 16; if (H._t2161FreshAt(cx, cy)) fresh++; if (H._wellCellAt(px, py)) well++; if (H._streamDrinkAt(px, py)) strm++; }); r.terr = Object.assign(r.terr || {}, {}); r.territory = { cells: n, fresh, well, stream: strm }; } catch (e) { r.territory = { err: String(e.message).slice(0, 120) }; }
    rows.push(r); process.stdout.write(JSON.stringify(r) + '\n');
  }
  fs.writeFileSync(process.argv[3], JSON.stringify({ cap: CAP, rows }, null, 1)); process.stdout.write('@@done\n'); process.exit(0);
})();
