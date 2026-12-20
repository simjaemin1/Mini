// cmp256.js <끔 live> <켬 live> — 같은 닫힌 날끼리 덮음 < 1 · < 0.9 마을 수 · 벤 kg · 땔감 통나무 합
const rd=f=>require('fs').readFileSync(f,'utf8').trim().split('\n').map(l=>{try{return JSON.parse(l)}catch(e){return null}}).filter(r=>r&&r.v&&r.d!=null);
const dd=a=>{const m=new Map();for(const r of a)if(!m.has(r.d))m.set(r.d,r);return m;};
const A=dd(rd(process.argv[2])),B=dd(rd(process.argv[3]));
const st=r=>{let c1=0,c9=0,kg=0,fw=0;for(const o of Object.values(r.v)){if(o.cov!=null&&o.cov<1)c1++;if(o.cov!=null&&o.cov<0.9)c9++;kg+=(o.wb&&o.wb.kg)||0;fw+=(o.fuel&&o.fuel.wood)||0;}return{c1,c9,kg:Math.round(kg),fw:+fw.toFixed(1)};};
const S={a1:0,b1:0,a9:0,b9:0,ak:0,bk:0,af:0,bf:0};
for(const d of [...B.keys()].sort((x,y)=>x-y)){if(!A.has(d))continue;const a=st(A.get(d)),b=st(B.get(d));S.a1+=a.c1;S.b1+=b.c1;S.a9+=a.c9;S.b9+=b.c9;S.ak+=a.kg;S.bk+=b.kg;S.af+=a.fw;S.bf+=b.fw;
 console.log(d,`<1 ${a.c1}↔${b.c1} · <0.9 ${a.c9}↔${b.c9} · 벤kg ${a.kg}↔${b.kg} · 땔감통나무 ${a.fw}↔${b.fw}`);}
console.log('합',JSON.stringify(S));
