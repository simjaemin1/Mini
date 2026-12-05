// 물 배수가 1 인 작물(foxtail·millet·sorghum·rice 논)로 품질 q 의 평균을 거꾸로 푼다: q^ = 관측 낱개 ÷ floor(cellKgAt ÷ kg/낱개)
const path=require('path'),fs=require('fs'),zlib=require('zlib');const R=path.resolve(__dirname,'../../..');
process.env.T1243_FARM_ON='1';
const C=require(R+'/server/crops');
const o=JSON.parse(zlib.gunzipSync(fs.readFileSync(R+'/계측/T1623_2026-12-04/runs/t1623-t1623-on-1020-1020.json.gz')));
const ev=o.ev.filter(e=>String(e[5])==='0'&&e[8]!=null);
const per={};
for(const e of ev){const id=e[3],kgU=C.kgOf(id);const base=Math.floor(e[8]/kgU+1e-9);const a=per[id]||(per[id]={n:0,u:0,b:0,qs:[]});a.n++;a.u+=e[6];a.b+=base;a.qs.push(base>0?e[6]/base:0)}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
console.log('crop n  mean_units  mean_floor(cellKgAt/kgU)  sum(u)/sum(base)  mean(u/base)  p10 p50 p90');
const qs=(a)=>{const s=[...a].sort((x,y)=>x-y);const q=p=>s[Math.floor(p*(s.length-1))];return [q(.1),q(.5),q(.9)].map(v=>v.toFixed(2)).join(' ')};
for(const id in per){const a=per[id];console.log(id,a.n,(a.u/a.n).toFixed(2),(a.b/a.n).toFixed(2),(a.u/a.b).toFixed(3),mean(a.qs).toFixed(3),qs(a.qs),'w1=',C.waterMult(id,1))}
// 전체: 작물 섞음 — 전 단계 합
let T={ck:0,base:0,u:0,kg:0,n:0,basekg:0};
for(const e of ev){const kgU=C.kgOf(e[3]);const base=Math.floor(e[8]/kgU+1e-9);T.ck+=e[8];T.base+=base;T.basekg+=base*kgU;T.u+=e[6];T.kg+=e[7];T.n++}
console.log('mean cellKgAt',(T.ck/T.n).toFixed(2),'after floor(no water) kg',(T.basekg/T.n).toFixed(2),'obs kg',(T.kg/T.n).toFixed(2));
// ── 단계별(해 0 · 전 사건 평균): 작물 이름으로 공급 가정 — 벼 5(논) · 나머지 1(밭)
{
  let s={ck:0,w:0,fl:0,obs:0,n:0};
  for(const e of ev){const id=e[3],kgU=C.kgOf(id),w=C.waterMult(id,id==='rice'?5:1);
    const afterW=e[8]*w, u0=Math.floor(e[8]/kgU*w+1e-9);
    s.ck+=e[8];s.w+=afterW;s.fl+=u0*kgU;s.obs+=e[7];s.n++}
  console.log('STEP cellKgAt',(s.ck/s.n).toFixed(3),'| 물 배수 뒤',(s.w/s.n).toFixed(3),'| 내림 뒤(낱개)',(s.fl/s.n).toFixed(3),'| 손 관측(q·씨·내림 뒤)',(s.obs/s.n).toFixed(3));
  // 작물별 단계
  const pcs={};for(const e of ev){const id=e[3],kgU=C.kgOf(id),w=C.waterMult(id,id==='rice'?5:1);const a=pcs[id]||(pcs[id]={n:0,ck:0,w:0,fl:0,obs:0});a.n++;a.ck+=e[8];a.w+=e[8]*w;a.fl+=Math.floor(e[8]/kgU*w+1e-9)*kgU;a.obs+=e[7]}
  for(const id in pcs){const a=pcs[id];console.log('  ',id,a.n,[a.ck,a.w,a.fl,a.obs].map(x=>(x/a.n).toFixed(2)).join(' → '))}
}
