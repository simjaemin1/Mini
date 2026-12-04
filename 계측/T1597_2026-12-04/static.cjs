'use strict';
// 순수 지도/상수 계산. 서버·세계를 띄우지 않는다. 초기 정의이며 현재 벌채후 관측 아님.
const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'../..');
const A=require(root+'/server/animals'),W=require(root+'/server/weights'),K=require(root+'/server/kcal'),Z=require(root+'/server/zone-config').ZONES.hanbando,T=require(root+'/server/terrain');
const ids=A.huntableInBiome(Z.biome,'hanbando'),peace=ids.filter(id=>!A.ANIMALS[id].aggressive),density=peace.reduce((s,id)=>s+(A.ANIMALS[id].spawn_density||.03),0);
const species=[...new Set([...ids,"deer","wild_boar","arctic_hare","water_deer"])].map(id=>{const a=A.ANIMALS[id],drops=A.dropsOf(id,'hanbando'),meat=Object.entries(drops).filter(([i])=>/^meat|quail_meat/.test(i)).map(([item,n])=>({item,n,unitKg:W.kgOf(item),kg:n*W.kgOf(item),kcalPerKg:K.kcalPerKg(item),kcal:n*K.kcalOf(item),econ:K.econUnitsOf(item,n)}));return{id,ko:a.ko,seedCount:peace.includes(id)?Math.max(1,Math.round(300*(a.spawn_density||.03)/density)):null,aggressive:a.aggressive,biomeSeedEligible:ids.includes(id),drops,meat,dropKg:A.dropKgRow(id,'hanbando')}});
fs.writeFileSync(__dirname+'/species.json',JSON.stringify({base:'55fbc2eaa',scope:'한반도 일반 몹 초기 시딩 정의, 현재수 아님; aggressive=false는 식성분류와 다름',species},null,2)+'\n');
const nx=Math.ceil(Z.zoneWidth/32),ny=Math.ceil(Z.zoneHeight/32);let forest=0,water=0,rock=0,open=0;const t=Date.now();
for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const px=x*32+16,py=y*32+16;if(T.getForestMultiplier('hanbando',px,py)<=1.2)continue;forest++;if(T.isWaterCellLocal('hanbando',px,py))water++;else if(T.isRockCellLocal('hanbando',px,py))rock++;else open++;}
fs.writeFileSync(__dirname+'/forest.json',JSON.stringify({base:'55fbc2eaa',scope:'초기 지도 셀중심 forestMult>1.2; seam 포함, 지형 물/바위 제외. 해안 타일/벌채/건축/개간 미적용. 현재 실제 숲 아님',nx,ny,forest,water,rock,open,km2:open/1e6,seconds:(Date.now()-t)/1000},null,2)+'\n');
