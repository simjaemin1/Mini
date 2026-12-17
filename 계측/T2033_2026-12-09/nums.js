// T2023 수: 2 × 2 방 100개(칸 400) — 바닥 표 · 방 표 메모리 · 청크 내림 ms(끔 ↔ 켬). node --expose-gc --experimental-sqlite nums.js
const ROOT='/home/user/wt', fs=require('fs');
process.env.ZONE_ID='hanbando';process.env.PORT=String(39800+(process.env.T2023_ROOM_STAY==='1'?1:0));process.env.DB_PATH='/tmp/t2023nums'+(process.env.T2023_ROOM_STAY||'0')+'.db';
for (const f of ['','-wal','-shm']) try{fs.unlinkSync(process.env.DB_PATH+f)}catch(e){}
process.env.ENABLE_VILLAGES='0';process.env.ENABLE_WILDLIFE='0';process.env.ENABLE_BANDITS='0';process.env.ENABLE_ROADS='0';
require(ROOT+'/scripts/lib-port').noCentral();
const _log=console.log;console.log=()=>{};console.warn=()=>{};console.error=()=>{};
const Z=require(ROOT+'/server/zone.js');console.log=_log;
const B=Z.__t2023Bind(),H=Z.__testBind(),S=B.BUILDING_SIZE,CM=B.chunkManager,cs=CM.chunkSize/S;
const blk=(cx,cy)=>H.isTerrainBlockedLocal(cx*S+S/2,cy*S+S/2);
const A={playerId:'test_A',name:'A',ws:{readyState:1,send:()=>{}},x:0,y:0,floor:0,inventory:{},vp:0,hunger:100,thirst:100,toolItems:[{id:'h1',type:'hammer',d:999}],equipped:'h1'};
const bld=(t,x,y,side)=>{A.x=x*S+S/2;A.y=y*S+S/2;return !!B._tryBuildAt(A,t,0,side||null,null,{skipCost:true,atX:A.x,atY:A.y});};
let P=null;for(let ky=3;ky<CM.colsY-5&&!P;ky++)for(let kx=3;kx<CM.colsX-5&&!P;kx++){const x=kx*cs+2,y=ky*cs+2;let ok=true;for(let dy=-1;dy<42&&ok;dy++)for(let dx=-1;dx<42&&ok;dx++)if(blk(x+dx,y+dy))ok=false;if(ok)P=[x,y];}
let nb=0;for(let i=0;i<10;i++)for(let j=0;j<10;j++){const x=P[0]+i*4,y=P[1]+j*4;
 for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1]]) nb+=bld('floor',x+dx,y+dy);
 for(const dx of [0,1]){nb+=bld('wall',x+dx,y,'N');nb+=bld('wall',x+dx,y+2,'N');}
 for(const dy of [0,1]){nb+=bld('wall',x-1,y+dy,'E');nb+=bld('wall',x+1,y+dy,'E');}}
B.roomsFlush();const r0=B.Rooms.stats();
const ks=new Set();for(let i=0;i<42;i++)for(let j=0;j<42;j++)ks.add(Math.floor((P[0]+i)/cs)+','+Math.floor((P[1]+j)/cs));
global.gc();const h0=process.memoryUsage().heapUsed;
const t0=process.hrtime.bigint();const per=[];
for(const k of ks){const [a,b]=k.split(',').map(Number);const s=process.hrtime.bigint();B.deactivateChunk(a,b,new Set());per.push(Number(process.hrtime.bigint()-s)/1e6);}
const ms=Number(process.hrtime.bigint()-t0)/1e6;
B.roomsFlush();global.gc();const h1=process.memoryUsage().heapUsed;
//   ★[T2033 덧] 꺼진 채 방 100 다시 판정 — 바닥 칸 400 을 다 큐에 넣고 roomsFlush 한 번(다섯 번 · 가운데)
const RT=[];for(let k=0;k<5;k++){for(let i=0;i<10;i++)for(let j=0;j<10;j++){const x=P[0]+i*4,y=P[1]+j*4;H.roomsTouchCell?H.roomsTouchCell(x,y,0):B.Rooms;}
 const L=[];for(let i=0;i<10;i++)for(let j=0;j<10;j++)L.push([P[0]+i*4,P[1]+j*4]);
 const s0=process.hrtime.bigint();const res=B.Rooms.recomputeAround(L,0);RT.push(Number(process.hrtime.bigint()-s0)/1e6);}
RT.sort((a,b)=>a-b);const recompMs=RT[2];const roomsAfterRe=B.Rooms.stats();
const r1=B.Rooms.stats();
//   표만 재기 — 새 판에서 같은 수의 꼴을 만들어 빈 것과 견줌(heap 차는 건물 내림과 섞이므로)
const HG=()=>{global.gc();global.gc();return process.memoryUsage().heapUsed;};
const sz={floorTab:B._t2023.byId.size,wallTab:B._t1989.byId.size};const q0=HG();B._t2023.byId.clear();B._t2023.byCell.clear();const q1=HG();B.Rooms._reset();const q2=HG();B._t1989.byId.clear();B._t1989.byEdge.clear();const q3=HG();
const kb={floorTabKB:Math.round((q0-q1)/1024),roomsKB:Math.round((q1-q2)/1024),wallTabKB:Math.round((q2-q3)/1024)};
const kbx=0;_log(JSON.stringify(Object.assign({on:B.T2023_ROOM_STAY,built:nb,rooms0:r0,rooms1:r1,chunks:ks.size,downMs:+ms.toFixed(2),perMs:per.map(x=>+x.toFixed(2)),heapDiffKB:Math.round((h1-h0)/1024),recompMs:+recompMs.toFixed(2),roomsAfterRe},sz,kb)));
process.exit(0);
