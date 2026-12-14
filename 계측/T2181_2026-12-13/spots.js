// (@regress 없음 — T2181 진단 표 · 제품 무변) 세 자리(임업2 개울 칸 · 어촌1 · 임업2 물가 덤불)에서 옛(단계 0 = 종전 차례) ↔ 새(단계 2) E 셋을 잰다 · 실행: node 계측/T2181_2026-12-13/spots.js
require('../../scripts/lib-port').noCentral();
process.env.ZONE_ID='hanbando'; process.env.PORT='38995'; process.env.DB_PATH=require('os').tmpdir()+'/t2181-spots-'+process.pid+'.db';
for (const k of ['ENABLE_VILLAGES','ENABLE_WILDLIFE','ENABLE_BANDITS','ENABLE_ROADS']) process.env[k]='0';
const _l=console.log; console.log=()=>{}; console.warn=()=>{}; console.error=()=>{};
const Z=require('../../server/zone.js'); const H=Z.__testBind(); console.log=_l;
let pid=0;
const mk=(x,y,o)=>{const notices=[];return {playerId:'q'+(++pid),pid:'q'+pid,name:'q',ws:{readyState:1,send:(s)=>{try{const m=JSON.parse(s);if(m.type==='notice')notices.push(m.text)}catch(e){}}},x,y,floor:0,inventory:{},toolItems:[],equipped:null,tribeId:null,hunger:o.hu,thirst:o.th,oreCarry:{},lots:{},notices,persistent:false,body:{cold:0,fatigue:0,injury:0,morale:0,herbUntil:0,stages:{thirst:o.st|0,hunger:o.sh|0}}};};
const kind=(x,y)=>H._wellCellAt(x,y)?'우물':H._streamDrinkAt(x,y)?'개울':(H.isWaterTileLocal(x,y)?(H.isSeaTileLocal(x,y)?'바다':'민물'):'');
const spots=[
 {n:'임업2 개울 칸(부탁 세계 T2173)', me:[38384,98896], bush:null, body:{hu:3,th:0,sh:3,st:3}},
 {n:'어촌1 물가 덤불(T2181 낮 판 · 덤불 45469,75757)', me:[45463,75754], bush:[45469,75757], body:{hu:21,th:97,sh:2,st:0}},
 {n:'임업2 물가 덤불(T2181 낮 판 · 덤불 37250,101966)', me:[37250,101966], bush:[37250,101966], body:{hu:16,th:99,sh:2,st:0}},
];
for (const S of spots) {
  const [x,y]=S.me; const four=[[32,0],[-32,0],[0,32],[0,-32]].map(([a,b])=>kind(x+a,y+b)||'·').join(' '); const diag=[[32,32],[-32,32],[32,-32],[-32,-32]].map(([a,b])=>kind(x+a,y+b)||'·').join(' ');
  let near=null; for(let r=0;r<=4&&!near;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const k=kind((Math.floor(x/32)+dx)*32+16,(Math.floor(y/32)+dy)*32+16);if(k){const d=Math.hypot((Math.floor(x/32)+dx)*32+16-x,(Math.floor(y/32)+dy)*32+16-y);if(!near||d<near.d)near={k,d:Math.round(d)};}}
  const run=(stOn)=>{ let b=null; if(S.bush){b={id:'pb'+pid,x:S.bush[0],y:S.bush[1],type:'berry_bush',hp:3,maxHp:3,r:8,isSeed:false};H.resources.set(b.id,b);}
    const p=mk(x,y,stOn?S.body:Object.assign({},S.body,{sh:0,st:0})); for(let i=0;i<3;i++)H.tryGather(p); if(b)H.resources.delete(b.id);
    return `목 ${S.body.th}→${Math.round(p.thirst)} · 가방 ${JSON.stringify(p.inventory)} · ${p.notices.slice(0,2).join(' / ').slice(0,80)}`; };
  console.log(`| ${S.n} | 칸 ${Math.floor(x/32)},${Math.floor(y/32)} 발밑 ${kind(x,y)||'마름'} | 네 이웃 ${four} | 대각 ${diag} | 가장 가까운 마실 물 ${near?near.k+' '+near.d+'px':'없음'} | 덤불 ${S.bush?Math.round(Math.hypot(S.bush[0]-x,S.bush[1]-y))+'px':'—'} | 옛(E 셋) ${run(false)} | 새(E 셋) ${run(true)} |`);
}
process.exit(0);
