// T1626 덧붙임 — 51×51 사슬 지연(식만 · 판 0 · 제품 무접촉) · 사용: node 계측/T1626_2026-12-05/chain.js (Mini 뿌리에서)
const j=JSON.parse(require('zlib').gunzipSync(require('fs').readFileSync(require('path').join(__dirname,'..','T1625_2026-12-05','판','lab-on-vein.json.gz'))));
const c=j.meta.coord, D=j.dist, N=c.length, names=j.names||j.meta.names;
const E2M=0.4; // econ → m (셀 = 1m, coord = 셀×2.5)
function run(label, rM){ // rM: array per village in m
  const adj=[...Array(N)].map(()=>[]);let links=0;
  for(let i=0;i<N;i++)for(let k=i+1;k<N;k++){ if(D[i][k]<0) continue; const e=Math.hypot(c[i][0]-c[k][0],c[i][1]-c[k][1])*E2M; if(e<=rM[i]+rM[k]){adj[i].push(k);adj[k].push(i);links++;} }
  const H=[];let none=0,mx=0;const hs=[];
  for(let s=0;s<N;s++){const d=Array(N).fill(-1);d[s]=0;const q=[s];while(q.length){const u=q.shift();for(const w of adj[u])if(d[w]<0){d[w]=d[u]+1;q.push(w);}}H.push(d);
    for(let k=s+1;k<N;k++){if(d[k]<0)none++;else{hs.push(d[k]);if(d[k]>mx)mx=d[k];}}}
  hs.sort((a,b)=>a-b);const iso=adj.map(a=>a.length).filter(x=>x===0).length;
  let nnE=[];for(let i=0;i<N;i++){let b=1e9;for(let k=0;k<N;k++)if(k!==i){const e=Math.hypot(c[i][0]-c[k][0],c[i][1]-c[k][1])*E2M;if(e<b)b=e;}nnE.push(b)}
  return {label, r:[Math.min(...rM),Math.max(...rM)], links, pairs:N*(N-1)/2, none, median: hs.length?hs[hs.length>>1]:null, max:mx, isolated:iso, H, adj};
}
module.exports={run,N,c,D,names,E2M};
if(require.main===module){
  const nnE=[];for(let i=0;i<N;i++){let b=1e9;for(let k=0;k<N;k++)if(k!==i){const e=Math.hypot(c[i][0]-c[k][0],c[i][1]-c[k][1])*E2M;if(e<b)b=e;}nnE.push(b)}nnE.sort((a,b)=>a-b);
  console.log('가장 가까운 이웃(유클리드 m) min/med/max', nnE[0].toFixed(1), nnE[N>>1].toFixed(1), nnE[N-1].toFixed(1));
  const terr0=Math.sqrt(3450/Math.PI)+2; // 시딩 땅 3,450셀 원 근사 + 2셀(villages.js 11756)
  for(const [l,r] of [['나무 T325_R 16셀',16],['일터 R 랩(바닥 800+400px)',37.5],['사냥 R+600px 랩',56.25],['일터 서버 시딩영토',Math.max(terr0,25)+12.5],['사냥 서버 시딩영토',Math.max(terr0,25)+31.25]]){
    const o=run(l,Array(N).fill(r)); console.log(l, r.toFixed(2),'m · 고리',o.links,'· 사슬 없는 쌍',o.none,'/',o.pairs,'· 가운데',o.median,'· 가장 긴',o.max,'· 고리 0 마을',o.isolated);}
}
