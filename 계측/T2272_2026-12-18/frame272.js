// frame272.js — 틀 판 lS(고리 그루터기) ↔ lN(그대로) 날마다 세 마을 + 온 세계
const fs=require('fs'),L='/home/user/t2272/';
const load=w=>{const m=new Map();for(const l of fs.readFileSync(L+w+'.live.jsonl','utf8').split('\n')){if(!l)continue;let r;try{r=JSON.parse(l)}catch(e){continue}if(r&&r.v&&r.d!=null&&!m.has(r.d))m.set(r.d,r);}return m;};
const o256=w=>{const m=new Map();for(const l of fs.readFileSync(L+w+'.o256.jsonl','utf8').split('\n')){if(!l)continue;try{const r=JSON.parse(l);m.set(r.day,r.v)}catch(e){}}return m;};
const who=w=>{const m=new Map();for(const l of fs.readFileSync(L+w+'.who.jsonl','utf8').split('\n')){if(!l)continue;try{const r=JSON.parse(l);m.set(r.day,r.v)}catch(e){}}return m;};
const V=['광산6','광산1','광산4'];const A={lS:[load('lS'),o256('lS'),who('lS')],lN:[load('lN'),o256('lN'),who('lN')]};
const ds=[...A.lS[0].keys()].filter(d=>A.lN[0].has(d)).sort((a,b)=>a-b);
console.log('날 · 마을 · [lS 그루터기] N cov wood ring 곁몸 kg | [lN 그대로] 같은 칸');
for(const d of ds){for(const nm of V){const f=a=>{const r=A[a][0].get(d).v[nm]||{};const s=(A[a][1].get(d)||{})[nm]||{};return `${r.N} ${r.cov==null?'-':(+r.cov).toFixed(2)} ${(+r.wood||0).toFixed(1)} ${r.ring?r.ring.trees:'-'} ${s.bodies||0} ${(s.kg||0).toFixed(0)}`;};console.log(d,nm,'|',f('lS'),'|',f('lN'));}}
// 온 세계 덮음<1 마을-날 · 사람 · 굶어
for(const a of ['lS','lN']){let lt1=0,n=0;for(const d of ds){if(d<=100)continue;const v=A[a][0].get(d).v;for(const nm in v){n++;if(v[nm].cov!=null&&v[nm].cov<1)lt1++;}}const last=A[a][0].get(ds[ds.length-1]);let N=0,empty=0;for(const nm in last.v){N+=last.v[nm].N;if(!last.v[nm].N)empty++;}console.log(a,'날',ds[ds.length-1],'사람',N,'빈',empty,'덮음<1 마을-날(101~)',lt1,'/',n);}
// 들어온 나무 출처 합(101~)
for(const a of ['lS','lN'])for(const nm of V){const s={};for(const [d,v] of A[a][2]){if(d<=100||!v[nm])continue;for(const k in v[nm])s[k]=(s[k]||0)+v[nm][k][0];}for(const k in s)s[k]=+s[k].toFixed(1);console.log(a,nm,JSON.stringify(s));}
