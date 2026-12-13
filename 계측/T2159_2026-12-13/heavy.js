const RR=require('/home/user/dist/server/road-rule.js'); RR.setFastFix(true);
let nb=0; const blk=(x,y)=>{nb++; return x===500 || (x===700 && y>300);};
const S=32, P=(x,y)=>({x:x*S+16,y:y*S+16});
const pts=[P(480,500),P(520,500),P(560,520),P(690,510),P(720,505)];
RR.bindRoutes && 0;
// cellsOf 는 마을 시뮬이 묶는다 — 여기선 간단 격자 걷기
const R=RR._R; R.cellsOf=(a,b,fn)=>{ const ax=Math.floor(a.x/S),ay=Math.floor(a.y/S),bx=Math.floor(b.x/S),by=Math.floor(b.y/S); const n=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1); for(let i=0;i<=n;i++){ if(fn(Math.round(ax+(bx-ax)*i/n),Math.round(ay+(by-ay)*i/n))) return true;} return false; };
let t=Date.now(); const one=RR.fixRoute(pts,blk,()=>false); const oneMs=Date.now()-t, nb1=nb; nb=0;
const Y={c0:0,b:50,n:0,clk:Date.now}; const g=RR.fixRouteG(pts,blk,()=>false,Y,null); let mx=0,sl=0,r; for(;;){ Y.c0=Date.now(); const t1=Date.now(); r=g.next(); const d=Date.now()-t1; if(d>mx) mx=d; sl++; if(r.done) break; }
console.log(JSON.stringify({oneMs, blkCalls:nb1, slices:sl, maxSlice:mx, same:JSON.stringify(one)===JSON.stringify(r.value)}));
