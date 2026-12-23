'use strict';
// T2358 계측(제품 무변) — 캔 금 · 은 돌덩이를 가려낸 것으로 광석 부탁을 채울 수 있나(가을 세계)
//   쓰는 법: node orepay.js <세계 db> 240 '[["a",20880,109392,"silver"]]'
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..', '..');
const [WORLD, DAYN, SITES] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config'));
const TMP = path.join(os.tmpdir(), `t2358vein-${process.pid}.db`); if (WORLD !== 'none') fs.copyFileSync(WORLD, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0' });
(async () => {
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); console.log = _l;
  await new Promise((r) => setTimeout(r, 2500));
  const T = require(path.join(ROOT, 'server/terrain.js')), t = T.ZONE_TERRAIN.hanbando;
  _l('광맥', t.ores.length, '큰 것', t.ores.filter((o) => !o.minor).length, '반경(칸) 큰', [...new Set(t.ores.filter((o) => !o.minor).map((o) => Math.round(o.radius / 32)))].slice(0, 12).join(','), '작은', [...new Set(t.ores.filter((o) => o.minor).map((o) => Math.round(o.radius / 32)))].slice(0, 12).join(','));
  const V = H.SimVillages.clientVillages(), S = JSON.parse(SITES || '[]'); if (!S.length) for (const v of V) S.push([v.name, v.cx * 32 + 16, v.cy * 32 + 16, null]);
  const cc = (q) => q * 32 + 16;


  const SV=H.SimVillages; for(const [nm,it,met] of [['어촌1','ore_gold','gold'],['임업1','ore_silver','silver']]){ const v=V.find(q=>q.name===nm); 
   const bd=SV.villageBoard?SV.villageBoard(v.id):null; _l(nm,'판',JSON.stringify(bd).slice(0,400));
   const pl={playerId:'q',id:'q',name:'q',x:cc(v.cx),y:cc(v.cy),inventory:{ore_chunk:7},oreLedger:{[met]:7},toolItems:[],craftSkill:{},ws:{readyState:1,send:(m)=>{const j=JSON.parse(m); if(j.type==='notice')_l('  알림',j.text);}}};
   try{H.trySortOre(pl);}catch(e){_l('  sort 뒤 오류',e.message);} _l('  가방',JSON.stringify(pl.inventory));
   for(const t of [it,met]){ const bag={...pl.inventory}; const r=SV.villageDeliver(v.id,pl.x,pl.y,bag,t,1,()=>1); _l('  납품',t,JSON.stringify(r).slice(0,200)); }
   { const r=SV.villageDeliver(v.id,pl.x,pl.y,{[it]:2},it,1,()=>1); _l('  견줌: 생광석을 들면',JSON.stringify(r).slice(0,200)); } }
  fs.rmSync(TMP, { force: true }); process.exit(0);
})();
