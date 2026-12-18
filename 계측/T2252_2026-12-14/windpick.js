const path='/home/user/Mini-fw/server/';
const Wind = require(path+'wind'), Terr = require(path+'terrain'), C = require(path+'zone-config');
Wind.bindTerrain({ isRock: (x, y) => { if (x < 0 || y < 0 || x >= 70016 || y >= 130016) return false; return Terr.isRockCellLocal('hanbando', Math.floor(x / 32) * 32 + 16, Math.floor(y / 32) * 32 + 16); },
  forestMult: (x, y) => { try { return Terr.getForestMultiplier('hanbando', x, y); } catch (e) { return 1; } } });
const { DatabaseSync } = require('node:sqlite'); const d = new DatabaseSync('/tmp/t2243-base320.db');
const rows = d.prepare('select id,name,cx,cy,econ_state from villages').all();
const DAY = +process.argv[2] || 691; console.log('wind', JSON.stringify(Wind.windVec ? Wind.windVec(DAY) : null));
const water = (x,y)=>{ try { return Terr.isWaterTileLocal ? Terr.isWaterTileLocal('hanbando', x, y) : false } catch(e){return false} };
const out = [];
for (const r of rows) { let ls = 0; try { ls = JSON.parse(r.econ_state).land.size } catch (e) {}
  const tr = Math.round(Math.sqrt(((ls ? ls * 25 : 2800)) / Math.PI) * 32);
  const cx = r.cx * 32 + 16, cy = r.cy * 32 + 16;
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; for (const f of (process.env.FS ? process.env.FS.split(",").map(Number) : [0.6, 0.8, 1.0])) { const x = cx + Math.cos(a) * tr * f, y = cy + Math.sin(a) * tr * f;
    if (Terr.isRockCellLocal('hanbando', Math.floor(x/32)*32+16, Math.floor(y/32)*32+16) || water(x,y)) continue;
    out.push({ v: r.name, id: r.id, deg: Math.round(k * 22.5), f, tr, x: Math.round(x), y: Math.round(y), e: +Wind.exposureAt(x, y, DAY, 0).toFixed(3) }); } } }
out.sort((a, b) => b.e - a.e); console.log(JSON.stringify(out.slice(0, 8)));
