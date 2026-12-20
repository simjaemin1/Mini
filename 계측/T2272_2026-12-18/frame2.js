// frame2.js <끝날> — 틀 판 짝 요약(날 101 ~ 끝날): 세 마을 덮음 평균 · 덮음<1 날 · 곁일 몸-날 · 벤 kg · 곳간 나무 평균 · 나무 들어온 길 · 사람 · 굶어 · 온 세계
const fs=require('fs'),L='/home/user/t2272/',E=+process.argv[2];
const J=(f,key)=>{const m=new Map();for(const l of fs.readFileSync(L+f,'utf8').split('\n')){if(!l)continue;try{const r=JSON.parse(l);const d=r[key];if(d!=null&&(key!=='d'||r.v)&&!m.has(d))m.set(d,r.v)}catch(e){}}return m;};
const FD=w=>{const o={};for(const f of fs.readdirSync(L).filter(f=>f.startsWith(w+'.obs.')))Object.assign(o,JSON.parse(fs.readFileSync(L+f)).days);return o;};
const V=['광산6','광산1','광산4'],R={};
for(const w of ['lS','lN']){const live=J(w+'.live.jsonl','d'),o=J(w+'.o256.jsonl','day'),who=J(w+'.who.jsonl','day'),fd=FD(w);R[w]={};
 for(const nm of V){let cov=0,lt=0,n=0,bd=0,kg=0,wood=0;const src={};for(let d=101;d<=E;d++){const r=live.get(d);if(!r||!r[nm])continue;n++;const c=r[nm].cov==null?1:+r[nm].cov;cov+=c;if(c<1)lt++;wood+=+r[nm].wood||0;const s=(o.get(d)||{})[nm];if(s){bd+=s.bodies||0;kg+=s.kg||0;}const h=(who.get(d)||{})[nm];if(h)for(const k in h)if(k[0]==='+'&&!/_t1196Back|t1196Unhide/.test(k))src[k]=(src[k]||0)+h[k][0];}
  for(const k in src)src[k]=+src[k].toFixed(0);const ks=Object.keys(fd).map(Number).filter(d=>d<=E).sort((a,b)=>b-a)[0];
  R[w][nm]={n,covAvg:+(cov/n).toFixed(2),lt1:lt,bodyDays:bd,cutKg:Math.round(kg),woodAvg:+(wood/n).toFixed(1),src,N:live.get(E)&&live.get(E)[nm].N,fd:fd[ks]&&fd[ks][nm]?fd[ks][nm][1]:null};}
 let lt=0,cnt=0;for(let d=101;d<=E;d++){const r=live.get(d);if(!r)continue;for(const nm in r){cnt++;if(r[nm].cov!=null&&r[nm].cov<1)lt++;}}let N=0,em=0;const r=live.get(E);for(const nm in r){N+=r[nm].N;if(!r[nm].N)em++;}
 let fdw=0;const ks=Object.keys(fd).map(Number).filter(d=>d<=E).sort((a,b)=>b-a)[0];for(const nm in fd[ks])fdw+=fd[ks][nm][1];
 R[w]._world={lt1:lt,of:cnt,N,empty:em,fdTot:fdw,fdDay:ks};}
console.log(JSON.stringify(R,null,1));
