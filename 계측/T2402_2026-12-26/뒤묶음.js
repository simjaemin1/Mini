'use strict'; // T2402 계측 — 앞 묶음은 성하고(서늘한 곳에 둔 것) 뒤 묶음이 다 상한 날고기 열 개를 부탁 · 거래소 · 기부 문에 냄. 쓰는 법: node 계측/T2402_2026-12-26/뒤묶음.js
const path=require('path'),R=path.join(__dirname,"..",".."),S=(f)=>require(path.join(R,f));S('scripts/lib-port').noCentral();
Object.assign(process.env,{ZONE_ID:'hanbando',PORT:'39871',DB_PATH:'/tmp/t2402-edge.db',ENABLE_VILLAGES:'1',ENABLE_WILDLIFE:'0',ENABLE_BANDITS:'0',ENABLE_ROADS:'0',VILLAGE_MAX:'2'});
(async()=>{const _l=console.log;console.log=console.warn=console.error=()=>{};const H=S('server/zone.js').__testBind(),SV=H.SimVillages,GL=S('server/granary-lots.js');
for(let i=0;i<100&&!(SV.eventLedger&&(SV.clientVillages()||[]).length);i++)await new Promise(r=>setTimeout(r,100));H.__e2eFreezeZoneDay(true);
const C=t=>t*32+16,v=SV.clientVillages()[0],vil=SV.villageByDbId(v.id),L=SV.eventLedger,sto=vil.econ.storage,got=[];
for(const door of ['ask','trade','give']){for(const r of L.board(v.id))L.claim(v.id,r.item,1e9);sto.meat=0;sto.stone=5000;GL.sync([vil.econ]);if(door==='ask')L.loadRequest(v.id,{item:'meat',qty:1000,filled:0,rewItem:'stone',rewQty:4000,day:0});
const p={pid:door,playerId:door,id:door,name:'x',persistent:false,x:C(v.cx),y:C(v.cy),floor:0,isNpc:false,hunger:50,thirst:60,hp:100,maxHp:100,inventory:{meat_raw:10},toolItems:[],equipment:[],equipSlots:{},equipped:null,craftSkill:{},oreLedger:{},oreCarry:{},dishes:[],lots:{},vx:0,vy:0,vp:0,ws:{readyState:1,send:s=>got.push(JSON.parse(s))}};
H.Lots.reconcile(p,'meat_raw',p.inventory,H.zoneGameDay());const a=H.Lots.of(p,'meat_raw'),b=a[0];b.n=5;b.e=1000;a.unshift(Object.assign({},b,{n:5,e:0.5,k:b.k-1000}));
const n=got.length;if(door==='ask')H.tryVillageDeliver(p,v.id,'meat');else if(door==='trade')H.tryVillageTradeExec(p,v.id,'meat','stone',10);else H.tryVillageDonate(p,v.id,{meat_raw:10});
_l(door,JSON.stringify(p.inventory),'meat',sto.meat,JSON.stringify((GL.ledger(vil.econ,'meat')||[]).map(r=>[r.it,r.u,r.f0])),got.slice(n).filter(m=>m.type==='notice').map(m=>m.text).join('|'));}
process.exit(0);})();
