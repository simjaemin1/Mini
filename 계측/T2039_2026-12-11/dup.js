// T2039 덧 — 첫 해 집 모자란 마을(날 100 · 250 덫)이 그동안 겪는 것 · 이미 돈 판의 덫 스냅(50날마다)으로
const fs=require('fs');const isTrap=(r)=>{const h=r.hcap!=null?r.hcap:r.housing;return r.N-h>=3&&r.wood<1;};
const med=(a)=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[(a.length-1)>>1]:null;};
const runs=[['ⓒ 1020','/tmp/t2032/t04-c.s1020.json'],['ⓒ 7','/tmp/t2035/t04-c.s7.json'],['ⓒ 42','/tmp/t2035/t04-c.s42.json'],['ⓒ 돌 42','/tmp/t2035/t04-cs.s42.json']];
for(const [nm,f] of runs){const t=JSON.parse(fs.readFileSync(f));const S=t.snaps;
 for(const d of [100,250]){const T=Object.entries(S[d]).filter(([n,r])=>isTrap(r));const hl=T.map(([n,r])=>r.N-(r.hcap!=null?r.hcap:r.housing));
  // 그 마을들이 다음 50날 사람이 늘었나(출생이 멎었나의 겉) · 줄었나(떠남/죽음의 겉)
  const nx=d+50;const g=T.map(([n,r])=>(S[nx]&&S[nx][n]?S[nx][n].N:null)-r.N).filter(x=>x!=null);const gAll=Object.entries(S[d]).filter(([n,r])=>!isTrap(r)&&S[nx]&&S[nx][n]).map(([n,r])=>(S[nx][n].N-r.N)/Math.max(1,r.N));
  const gp=T.map(([n,r])=>S[nx]&&S[nx][n]?(S[nx][n].N-r.N)/Math.max(1,r.N):null).filter(x=>x!=null);
  const hgrow=T.map(([n,r])=>S[nx]&&S[nx][n]?(S[nx][n].hcap??S[nx][n].housing)-(r.hcap??r.housing):null).filter(x=>x!=null);
  console.log(`${nm} 날 ${d}: 덫 ${T.length} 곳 · 집 없는 사람 가운데 ${med(hl)?.toFixed(1)} · 최대 ${Math.max(...hl).toFixed(1)} · 합 ${hl.reduce((a,b)=>a+b,0).toFixed(0)} · 사람(가운데) ${med(T.map(([n,r])=>r.N))} · 다음 50날 사람 변화 가운데 ${med(g)} (늘어난 곳 ${g.filter(x=>x>0).length} · 줄어든 곳 ${g.filter(x=>x<0).length}) · 늘어난 몫 가운데 ${(100*med(gp)).toFixed(0)} % ↔ 덫 아닌 마을 ${(100*med(gAll)).toFixed(0)} % · 그동안 주거 늘어남 가운데 ${med(hgrow)?.toFixed(1)}`);}}
