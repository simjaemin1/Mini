// 칸 하나의 길: ev(해 0) 작물별 cellKgAt 평균 → 물 배수 → 내림 → (q · 씨) 잔여 → 관측 손 kg
const path=require('path'),fs=require('fs'),zlib=require('zlib');const R=path.resolve(__dirname,'../../..');
process.env.T1243_FARM_ON='1';
const C=require(R+'/server/crops');
const o=JSON.parse(zlib.gunzipSync(fs.readFileSync(R+'/계측/T1623_2026-12-04/runs/t1623-t1623-on-1020-1020.json.gz')));
const ev=o.ev.filter(e=>String(e[5])==='0');
const pc={};for(const e of ev){const a=pc[e[3]]||(pc[e[3]]={n:0,u:0,kg:0,ck:0});a.n++;a.u+=e[6];a.kg+=e[7];a.ck+=e[8]||0}
console.log('CARE_MAX?',C.CARE_MAX);
let T={n:0,ck:0,w1:0,w5:0,fl1:0,fl5:0,kg:0};
const rows=[];
for(const id in pc){const a=pc[id],c=C.get(id),kgU=C.kgOf(id);
  const ck=a.ck/a.n;const w1=C.waterMult(id,1),w5=C.waterMult(id,5);
  rows.push({id,n:a.n,water:c.water,care:c.care,ck,w1,w5,kgU,obsU:a.u/a.n,obsKg:a.kg/a.n});
}
rows.sort((x,y)=>y.n-x.n);
console.log('crop n water care cellKgAt w(sup1) w(sup5) kg/item obsItems obsKg  obs/(cellKgAt)  obs/(cellKgAt*w1)');
for(const r of rows)console.log([r.id,r.n,r.water,r.care,r.ck.toFixed(2),r.w1,r.w5,r.kgU,r.obsU.toFixed(2),r.obsKg.toFixed(2),(r.obsKg/r.ck).toFixed(3),(r.obsKg/(r.ck*r.w1)).toFixed(3)].join('  '));
const N=ev.length;const sum=(f)=>rows.reduce((s,r)=>s+r.n*f(r),0)/N;
console.log('mean cellKgAt',sum(r=>r.ck).toFixed(2),'mean after w(sup1 all)',sum(r=>r.ck*r.w1).toFixed(2),'mean after w(rice sup5)',sum(r=>r.ck*(r.id==='rice'?r.w5:r.w1)).toFixed(2),'obs kg',sum(r=>r.obsKg).toFixed(2));
// floor loss expectation at mean: items = floor(kg/kgU) -> E loss ≈ 0.5 item * kgU
console.log('E floor loss kg (~0.5 item)',sum(r=>0.5*r.kgU).toFixed(2));
console.log('seedUnitsPerCell wheat',C.seedUnitsPerCell?C.seedUnitsPerCell('foxtail_millet'):'-','SEED_KG',C.SEED_KG);
