'use strict'; // T2404 계측(제품 무변) — 가방에 들 수 있는 먹을 것(먹는 표 · 열량 표 · 낚시 · 채집 · 특산 이름표) 가운데 상하는 표(`Lots.isLot`)에 없는 것. 쓰는 법: node 계측/T2404_2026-12-26/items.js [나무]
const path=require('path'),R=path.resolve(process.argv[2]||path.join(__dirname,'..','..')),S=(f)=>require(path.join(R,f));S('scripts/lib-port').noCentral();
Object.assign(process.env,{ZONE_ID:'hanbando',PORT:'39881',DB_PATH:path.join(S('scripts/lib-tmp').dir('t2404i'),`i-${process.pid}.db`),ENABLE_VILLAGES:'1',ENABLE_WILDLIFE:'0',ENABLE_BANDITS:'0',ENABLE_ROADS:'0',VILLAGE_MAX:'2'});
const l=console.log;console.log=console.warn=console.error=()=>{};
setTimeout(()=>{const H=S('server/zone.js').__testBind(),K=S('server/kcal.js'),Sp=S('server/spoil.js'),W=S('server/weights.js'),F=S('server/fishing.js'),FE=H.FOOD_EFFECTS||{},L=H.ITEM_LABEL_SERVER||{},M=H.SimVillages.playerVillageDepositMap()||{},X=S('server/specialty.js').RESOURCES;
const ids=new Set([...Object.keys(L),...Object.keys(FE),...F.FISH_ITEMS,...Object.keys(M),...Object.keys(X)]),out=[];
for(const id of [...ids].sort()){const eat=!!FE[id],k=K.kcalOf(id)||0,fish=F.FISH_ITEMS.includes(id);if(!(eat||k>0||fish||['acorn','chestnut','mulberry_fruit','grape'].includes(id)))continue;out.push([id,L[id]||(X[id]&&X[id].ko)||'',H.Lots.isLot(id)?'상함':'안 상함',Sp.shelfOf(id),eat?'먹음':'-',Math.round(k),fish?'물고기':'-',M[id]||'-',X[id]?X[id].category:'-'].join('\t'));}
l('품목\t이름\t상하는 표\t보관일\t먹기\tkcal\t낚시\t넣는 칸\t특산');l(out.join('\n'));process.exit(0);},3000);
