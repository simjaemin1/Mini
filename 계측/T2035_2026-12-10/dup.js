// T2035 덧 — T2032 ⓑ ↔ ⓒ 나무꾼 명-날 줄어든 마을 위 다섯
const fs=require('fs');const rd=(f)=>JSON.parse(fs.readFileSync('/tmp/t2032/'+f));
const ob=rd('obs-b.s1020.json'),oc=rd('obs-c.s1020.json'),tb=rd('t04-b.s1020.json'),tc=rd('t04-c.s1020.json');
const med=(a)=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:null;};
const vdStat=(o,n)=>{const R=o.VD.filter(r=>r[1]===n);const fam=R.filter(r=>r[6]&&r[6].ln>=9058&&r[6].ln<=9112).length;const rets={};for(const r of R){const k=r[6]?r[6].ret+':'+r[6].ln:'-';rets[k]=(rets[k]||0)+1;}const lv=R.map(r=>{const c=r[6]&&r[6].r&&r[6].r.c;const x=c&&c.find(e=>e[0]==='lumberjack');return x?x[1]:null;}).filter(x=>x!=null);return{n:R.length,fam,top:Object.entries(rets).sort((a,b)=>b[1]-a[1]).slice(0,3).map(e=>e.join('×')).join(' '),ljv:med(lv)};};
const rows=Object.keys(ob.LJ).map(n=>[n,ob.LJ[n][0],(oc.LJ[n]||[0])[0]]).map(([n,b,c])=>({n,b,c,d:c-b})).sort((x,y)=>x.d-y.d);
let tb_=0,tc_=0;for(const r of rows){tb_+=r.b;tc_+=r.c;}console.log('세계 나무꾼 명-날 ⓑ',tb_,'ⓒ',tc_,'차',tc_-tb_,'위 다섯 차 합',rows.slice(0,5).reduce((t,r)=>t+r.d,0));
for(const r of rows.slice(0,5)){const N=(t,d)=>(t.snaps[d][r.n]||{}).N;const cap=(t,d)=>(t.snaps[d][r.n]||{}).capLJ;const lj=(t,d)=>(t.snaps[d][r.n]||{}).lj;
const vb=vdStat(ob,r.n),vc=vdStat(oc,r.n);
console.log(`${r.n}: 나무꾼 명-날 ${r.b} → ${r.c} (${r.d}) · 사람 날100/250/400 ${[100,250,400].map(d=>N(tb,d)+'→'+N(tc,d)).join(' ')} · 자리 ${[100,250,400].map(d=>cap(tb,d)+'→'+cap(tc,d)).join(' ')} · 그날 나무꾼 ${[100,250,400].map(d=>lj(tb,d)+'→'+lj(tc,d)).join(' ')} · 나무 0 날 ⓑ ${vb.n}(기근 블록 ${vb.fam} · ${vb.top} · 나무꾼 값 가운데 ${vb.ljv&&vb.ljv.toFixed(0)}) ⓒ ${vc.n}(기근 블록 ${vc.fam} · ${vc.top} · 나무꾼 값 가운데 ${vc.ljv&&vc.ljv.toFixed(0)})`);}
