// T1828 표 1: 숲 0 마을(판마다 해 1 · 5 · 10 중 한 번이라도) + 숲 선 마을 위 다섯 — 제 나무 값 ÷ 바탕 날 줄(DV 15칸 = 그날 _priceCache.wood ÷ 바탕)
process.env.T1135_FUEL_EQ='1';process.env.T1135_REGROW_K='32';process.env.T1107_REGROW_K='32';process.env.T1650_WOOD_VALUE='1';
const fs=require('fs');const C=require('/home/user/Mini/server/chunk');const E=require('/home/user/Mini/sim/economy-sim.js');
const RS=E.t1617Trees().Em/E.t1672SapKg();
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));
const MC={};const mat=sp=>{if(sp in MC)return MC[sp];for(let d=0;d<20000;d++)if(C.regrowStageOf('tree',d,sp==='_'?undefined:sp)==='mature')return MC[sp]=d;return MC[sp]=null;};
const RUNS=[['1020','끔','/tmp/t1802/y/f1020off'],['1020','켬','/tmp/t1802/y/f1020on'],['1020','켬 + 팔','/tmp/t1818/y/h1020arm'],['7','끔','/tmp/t1802/y/f7off'],['7','켬','/tmp/t1802/y/f7on'],['7','켬 + 팔','/tmp/t1818/y/h7arm']];
const q=(a,p)=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p*(s.length-1)+0.5))];};
let out=`R* = ${RS.toFixed(3)}(Em ${E.t1617Trees().Em} ÷ 어린나무 kg ${E.t1672SapKg().toFixed(2)} · 모든 마을 같은 수 — 종 몫이 R*에 안 든다)\n\n| 시드 · 판 | 마을 | 무리 | 다 자라는 날(종 몫 가중) | 해 | 서 있는 몫 | 값 ÷ 바탕 가운데 (사분위) | 1 위인 날 몫 | R* 위인 날 몫 | 값 기억 ÷ 바탕(해 끝) | 어린나무 벰 |\n|---|---|---|---|---|---|---|---|---|---|---|\n`;
const SUM=[];
for(const [seed,arm,P] of RUNS){ if(!fs.existsSync(P+'.jsonl.dv.json')){out+=`| ${seed} ${arm} | (판 줄 없음) |\n`;continue;}
 const L=fs.readFileSync(P+'.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(l=>l.year!=null);const YL={};for(const l of L)YL[l.year-5]=Object.fromEntries(l.vil.map(x=>[x[0],x]));
 const led=JSON.parse(fs.readFileSync(P+'.jsonl.ledger.json'));const YX=JSON.parse(fs.readFileSync(P+'.jsonl.yx.json'));
 const zero=new Set();for(const y of [1,5,10])for(const n in YL[y])if(YL[y][n][7]!=null&&YL[y][n][7]<0.1)zero.add(n);
 const top=Object.keys(YL[10]).filter(n=>!zero.has(n)&&YL[10][n][7]!=null&&YL[10][n][1]>0).sort((a,b)=>YL[10][b][7]-YL[10][a][7]).slice(0,5);
 const want=new Map([...[...zero].map(n=>[n,'숲 0']),...top.map(n=>[n,'숲 섬'])]);
 const md={};for(const n of want.keys()){const sh=(led[n]||{}).sh||{};let w=0,t=0;for(const sp in sh){const m=mat(sp);if(m!=null){w+=sh[sp]*m;t+=sh[sp];}}md[n]=t>0?w/t:null;}
 const S={};const M={};const MY={};
 for(const r of JSON.parse(fs.readFileSync(P+'.jsonl.dv.json'))){const n=r[1];if(!want.has(n))continue;const p=r[15];if(p==null)continue;const y=yD(r[0]);
  const a=md[n]?1/md[n]:0;M[n]=M[n]==null?1:M[n];M[n]=(1-a)*M[n]+a*p;(MY[n]||(MY[n]={}))[y]=M[n];((S[n]||(S[n]={}))[y]||(S[n][y]=[])).push(p);}
 for(const [n,kind] of want){for(const y of [1,5,10]){const a=(S[n]||{})[y]||[];const st=YL[y][n]?YL[y][n][7]:null;const yx=((YX[n]||{})[y+5])||{};
  const g1=a.filter(x=>x>1).length/(a.length||1),gR=a.filter(x=>x>RS).length/(a.length||1);
  out+=`| ${seed} ${arm} | ${n} | ${kind} | ${f(md[n])} | ${y} | ${f(st,3)} | ${f(q(a,.5),2)} (${f(q(a,.25),2)} ~ ${f(q(a,.75),2)}) | ${f(100*g1)} % | ${f(100*gR)} % | ${f((MY[n]||{})[y],2)} | ${f(yx.sapCut)} |\n`;
  SUM.push({seed,arm,kind,y,g1,gR,med:q(a,.5),mem:(MY[n]||{})[y]});}}
}
out+='\n### 묶음 — 무리별 마을 평균\n\n| 시드 · 판 | 무리 | 해 | 마을 수 | 가운데 값 ÷ 바탕(마을 평균) | 1 위인 날 몫 | R* 위인 날 몫 | 값 기억 ÷ 바탕 |\n|---|---|---|---|---|---|---|---|\n';
const G={};for(const s of SUM){const k=[s.seed,s.arm,s.kind,s.y].join('|');(G[k]||(G[k]=[])).push(s);}
for(const k in G){const a=G[k];const m=x=>a.reduce((s,o)=>s+(o[x]||0),0)/a.length;const [sd,ar,kd,y]=k.split('|');out+=`| ${sd} ${ar} | ${kd} | ${y} | ${a.length} | ${f(m('med'),2)} | ${f(100*m('g1'))} % | ${f(100*m('gR'))} % | ${f(m('mem'),2)} |\n`;}
fs.writeFileSync('/tmp/t1828/an28a.md',out);console.log(out.split('\n### 묶음')[1]);
