// 마을 가운데 960px 안 풀 자리: 갈대(지형 · forage) ↔ 덤불 수 — 51 마을
process.env.ZONE_ID='hanbando';const path=require('path'),ROOT='/home/user/wa';
const {ZONES}=require(ROOT+'/server/zone-config'),T=require(ROOT+'/server/terrain');T.setZonesMeta&&T.setZonesMeta(ZONES);
const F=require(ROOT+'/server/forage');const vs=T.getZoneVillages('hanbando');
const ctx={forestMult:(x,y)=>T.getForestMultiplier('hanbando',x,y),isRock:(x,y)=>T.isRockCellLocal('hanbando',x,y),isWater:(x,y)=>T.isWaterCellLocal('hanbando',x,y)};
const out=[];for(const v of vs){let n=0,d0=1e9;const R=9600;for(let dy=-R;dy<=R;dy+=32)for(let dx=-R;dx<=R;dx+=32){const d=Math.hypot(dx,dy);if(d>R||(d>960&&d>=d0))continue;const x=v.x+dx,y=v.y+dy;if(ctx.isWater(x,y)||ctx.isRock(x,y))continue;const s=F.sourceAt(x,y,ctx);if(s&&s.kind==='fiber'){if(d<=960)n++;d0=Math.min(d0,d);}}out.push([v.name,n,Math.round(d0)]);if(v.name==='농촌10')console.log('농촌10',n,d0);}
console.log('마을',out.length,'960px 안 풀 0인 마을',out.filter(o=>!o[1]).map(o=>o[0]+':'+o[2]).join(' '));
