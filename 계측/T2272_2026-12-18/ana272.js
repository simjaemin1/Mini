// ana272.js <이름> — 판 하나: 날 100 마다 사람 · 굶어(누계) · 빈 · 고리 성목 0 마을 · 땔감 덮음 < 1 마을-날(그 100날) · 곁일 벤 kg · 겨울(달 12 · 1 · 2) 덮음 < 1 마을-날 · 바닥난 마을 표
const fs=require('fs'),L='/home/user/t2272/',w=process.argv[2];
const rows=new Map();for(const l of fs.readFileSync(L+w+'.live.jsonl','utf8').split('\n')){if(!l)continue;let r;try{r=JSON.parse(l)}catch(e){continue}if(r&&r.v&&r.d!=null&&!rows.has(r.d))rows.set(r.d,r);}
const obsF=fs.readdirSync(L).filter(f=>f.startsWith(w+'.obs.')&&f.endsWith('.json'));const FD={};for(const f of obsF){try{const o=JSON.parse(fs.readFileSync(L+f));for(const d in o.days)FD[d]=o.days[d];}catch(e){}}
const who=new Map();if(fs.existsSync(L+w+'.who.jsonl'))for(const l of fs.readFileSync(L+w+'.who.jsonl','utf8').split('\n')){if(!l)continue;try{const r=JSON.parse(l);if(r.day!=null&&!who.has(r.day))who.set(r.day,r.v);}catch(e){}}
const ds=[...rows.keys()].sort((a,b)=>a-b);const last=ds[ds.length-1];
const C=require('/dev/shm/t2272w/server/crops');const winter=d=>{const m=C.monthOf(d);return m===12||m===1||m===2;};
const fdAt=d=>{let k=d;while(k>0&&!FD[k])k--;const r=FD[k];if(!r)return null;let s=0;for(const n in r)s+=r[n][1];return Math.round(s);};
const out={w,last,cent:[],winter:{},bottom:[]};
for(let c=100;c<=800;c+=100){if(!rows.has(c))break;const r=rows.get(c);let N=0,empty=0,ring0=0;for(const n in r.v){const o=r.v[n];N+=o.N;if(!o.N)empty++;if(o.ring&&o.ring.trees===0)ring0++;}
 let lt1=0,cut=0;for(let d=c-99;d<=c;d++){const x=rows.get(d);if(!x)continue;for(const n in x.v){const o=x.v[n];if(o.cov!=null&&o.cov<1)lt1++;if(o.wb&&o.wb.kg)cut+=o.wb.kg;}}
 out.cent.push({d:c,N,fd:fdAt(c),empty,ring0,lt1,cutKg:Math.round(cut)});}
for(const [a,b,k] of [[275,364,'첫 겨울'],[640,729,'둘째 겨울']]){let n=0,days=0;for(let d=a;d<=b;d++){const x=rows.get(d);if(!x)continue;days++;for(const nm in x.v){const o=x.v[nm];if(o.cov!=null&&o.cov<1)n++;}}out.winter[k]={days,lt1:n};}
// 바닥: 고리 성목이 처음 0 인 날
const names=Object.keys(rows.get(ds[0]).v);
for(const nm of names){let B=null;for(const d of ds){const o=rows.get(d).v[nm];if(o&&o.ring&&o.ring.trees===0&&d>1){B=d;break;}}if(B==null)continue;
 const win=(a,b)=>{let cov=0,n=0,N=0,lj=0,wood=0,cut=0;for(let d=a;d<=b;d++){const x=rows.get(d);if(!x)continue;const o=x.v[nm];if(!o)continue;n++;cov+=o.cov==null?1:o.cov;N+=o.N;lj+=o.lj;wood+=o.wood;cut+=(o.wb&&o.wb.kg)||0;}return n?{n,cov:+(cov/n).toFixed(2),N:Math.round(N/n),lj:+(lj/n).toFixed(1),wood:+(wood/n).toFixed(1),cutKg:Math.round(cut)}:null;};
 const src=(a,b)=>{const s={};for(let d=a;d<=b;d++){const v=who.get(d);if(!v||!v[nm])continue;for(const k in v[nm])if(k[0]==='+')s[k]=(s[k]||0)+v[nm][k][0];}for(const k in s)s[k]=+s[k].toFixed(1);return s;};
 const fd0=FD[B-30]&&FD[B-30][nm]?FD[B-30][nm][1]:null,fd1=FD[Math.min(B+30,last)]&&FD[Math.min(B+30,last)][nm]?FD[Math.min(B+30,last)][nm][1]:null;
 out.bottom.push({nm,B,pre:win(B-30,B-1),post:win(B+1,B+30),fdPre:fd0,fdPost:fd1,srcPre:src(B-30,B-1),srcPost:src(B+1,B+30)});}
out.bottom.sort((a,b)=>a.B-b.B);
console.log(JSON.stringify(out,null,1));
