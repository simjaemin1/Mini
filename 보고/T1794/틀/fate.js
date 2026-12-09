// 덧붙임 관찰기: 대상 마을-날 D · D+1 의 먹을 것 곳간 단면(마을 틱 앞 · 틱 뒤 · 썩음 뒤 · 교역 뒤 · 캐러밴 뒤) + 먹은 양
const fs=require('fs');const FOOD=['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed'];
const K=JSON.parse(fs.readFileSync(process.env.HK_FATE));const W=new Map();for(const [d,n] of K){for(const dd of [d,d+1]){const k=dd+'|'+n;W.set(k,true);}}
const FR={};const snap=(v)=>FOOD.map(r=>+((v.storage&&v.storage[r])||0).toFixed(4));
let T=0;   // 이 판의 틱 번호(= DV 의 D · 관찰기 __DAY 는 하루 늦다)
const on=(v)=>W.has(T+'|'+v.name);
const rec=(v)=>FR[T+'|'+v.name]||(FR[T+'|'+v.name]={});
global.__F0=(v)=>{ if(on(v)) rec(v).s0=snap(v); };
global.__F1=(v)=>{ if(on(v)){ const x=rec(v); x.s1=snap(v); const e=v._foodEaten||{}; x.eat=FOOD.map(r=>+(e[r]||0).toFixed(4)); } };
global.__F2=(v)=>{ if(on(v)) rec(v).s2=snap(v); };
global.__F3=(world)=>{ for(const v of world.villages) if(on(v)) rec(v).s3=snap(v); };
global.__F4=(world)=>{ for(const v of world.villages) if(on(v)) rec(v).s4=snap(v); T++; };
process.on('exit',()=>{ fs.writeFileSync(process.env.HK_OUT+'.fate.json',JSON.stringify({FOOD,FR})); });
module.exports={P:[
 ['      v1.tickVillage(v, world.day);','      global.__F0(v); v1.tickVillage(v, world.day); global.__F1(v);'],
 ['      if (world._dbg?.decay !== false) tickDecay(v);','      if (world._dbg?.decay !== false) tickDecay(v); global.__F2(v);'],
 ['    trade() { tickTradeV2(world, world.day); },','    trade() { tickTradeV2(world, world.day); global.__F3(world); },'],
 ['    caravans() { tickCaravansV2(world, world.day); },','    caravans() { tickCaravansV2(world, world.day); global.__F4(world); },'],
]};
