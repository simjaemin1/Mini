// [T2422] 빈터 안팎 ±BOX칸 모든 마른 칸에서 칸 말만 곧게 따르는 손(막히면 섬) — node round-sim.js <lotmap json> <wide json>   ST=칸 걸러 · PART=도중에 멈출 확률 · V=마을 · ROWS=1
// 곧게만 걷는 손 · 빈터 안팎(±BOX칸) 모든 마른 칸에서. 밖 straight = 빈터 가운데로 곧게(물에 막히면 섬)
const E=require('./edge-sim.js'),fs=require('fs'),vm=require('vm'),S=32,F=Math.floor;
const DW=require('../../public/dir-word.js').dirWord,src=fs.readFileSync(__dirname+'/../../public/client/70-lobby.js','utf8');
const i0=src.indexOf('function onbLotSpotPick('),i1=src.indexOf('\n}\n',src.indexOf('function onbLotField('))+2;const X=vm.createContext({Math,Set,Map,Infinity,Float64Array,Int8Array});vm.runInContext(src.slice(i0,i1),X);const pick=vm.runInContext('onbLotSpotPick',X);
const ANG={};for(let k=0;k<64;k++){const a=k*Math.PI/32,w=DW(Math.cos(a),Math.sin(a)),o=ANG[w]=ANG[w]||{x:0,y:0};o.x+=Math.cos(a);o.y+=Math.sin(a)}
const V=JSON.parse(fs.readFileSync(__dirname+'/../T2403_2026-12-26/villages.json')),nm=id=>(V.find(v=>v.id===id)||{}).name||id;
const W=new Map(JSON.parse(fs.readFileSync(process.argv[3])).map(w=>[w.id,w]));
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;const BOX=+process.env.BOX||18,PART=+process.env.PART||0;
let N=0,bad=0,hist={},by={},mx=0,ms=0,calls=0,out=0;
for(const L of JSON.parse(fs.readFileSync(process.argv[2]))){if(process.env.V&&nm(L.id)!==process.env.V)continue;const A=E.lotOf(L),w=W.get(L.id);
 const wall=(x,y)=>{const a=F(x/S)-w.cx+w.R,b=F(y/S)-w.cy+w.R;return !(w.rows[b]&&w.rows[b][a]==='.')};
 const ST=+process.env.ST||1;for(let cy=-BOX;cy<=BOX;cy+=ST)for(let cx=-BOX;cx<=BOX;cx+=ST)for(const [ox,oy] of [[16,16],[3,27]]){const p0={x:(L.cx+cx)*S+ox,y:(L.cy+cy)*S+oy};if(wall(p0.x,p0.y))continue;let p=p0;if(A.inn(p.x,p.y)&&A.probe(p.x,p.y).ok)continue;
  let n=0,ok=false,tr=[],sig=L.id;
  for(;n<60;n++){const inn=A.inn(p.x,p.y);if(inn&&A.probe(p.x,p.y).ok){ok=true;break}
   const t0=performance.now();const s=pick({x:p.x,y:p.y},{x:L.x,y:L.y,r:L.r},S,(x,y)=>!!A.why(x,y),wall,DW,sig);const dt=performance.now()-t0;ms+=dt;calls++;mx=Math.max(mx,dt);if(!s)break;
   let a,d;if(s.straight){a=Math.atan2(L.y-p.y,L.x-p.x);d=S*6}else{const wd=DW(s.x-p.x,s.y-p.y);a=Math.atan2(ANG[wd].y,ANG[wd].x);d=s.steps*S;tr.push(wd+s.steps)}
   if(PART&&rnd()<PART)d*=rnd();
   for(let g=0;g<d;g+=8){const q={x:p.x+Math.cos(a)*8,y:p.y+Math.sin(a)*8};if(wall(q.x,q.y))break;p=q;if(s.straight&&A.inn(p.x,p.y)&&A.probe(p.x,p.y).ok)break}}
  N++;if(!A.inn(p0.x,p0.y))out++;if(!ok){bad++;by[nm(L.id)]=(by[nm(L.id)]||0)+1;if(process.env.ROWS&&by[nm(L.id)]<=3)console.log(nm(L.id),cx,cy,ox,tr.slice(0,12).join(' '))}else hist[n]=(hist[n]||0)+1}}
console.log(JSON.stringify({BOX,PART,N,out,bad,hist,by,avg:+(ms/calls).toFixed(2),mx:+mx.toFixed(1)}));
