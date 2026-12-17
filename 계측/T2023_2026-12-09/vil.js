// 덧: 이웃 마을 벽에 기댄 플레이어 방(2 × 2 · 서쪽 변 둘이 마을 벽 `npc_9` DB 행) — 곁 · 청크 끔 · 다시 뜸. node --experimental-sqlite vil.js <a|b>
const ROOT='/home/user/wt', fs=require('fs'); const ph=process.argv[2];
process.env.ZONE_ID='hanbando';process.env.PORT='39811';process.env.DB_PATH='/tmp/t2023vil.db';
if(ph==='a') for (const f of ['','-wal','-shm']) try{fs.unlinkSync(process.env.DB_PATH+f)}catch(e){}
process.env.ENABLE_VILLAGES='0';process.env.ENABLE_WILDLIFE='0';process.env.ENABLE_BANDITS='0';process.env.ENABLE_ROADS='0';
require(ROOT+'/scripts/lib-port').noCentral();
const _log=console.log;console.log=()=>{};console.warn=()=>{};console.error=()=>{};
const Z=require(ROOT+'/server/zone.js');console.log=_log;
const B=Z.__t2023Bind(),H=Z.__testBind(),S=B.BUILDING_SIZE,CM=B.chunkManager,cs=CM.chunkSize/S;
const blk=(cx,cy)=>H.isTerrainBlockedLocal(cx*S+S/2,cy*S+S/2);
const A={playerId:'test_A',name:'A',ws:{readyState:1,send:()=>{}},x:0,y:0,floor:0,inventory:{},vp:0,hunger:100,thirst:100,toolItems:[{id:'h1',type:'hammer',d:999}],equipped:'h1'};
const bld=(t,x,y,side)=>{A.x=x*S+S/2;A.y=y*S+S/2;return !!B._tryBuildAt(A,t,0,side||null,null,{skipCost:true,atX:A.x,atY:A.y});};
let P=null;for(let ky=3;ky<CM.colsY-5&&!P;ky++)for(let kx=3;kx<CM.colsX-5&&!P;kx++){const x=kx*cs+8,y=ky*cs+8;let ok=true;for(let dy=-2;dy<5&&ok;dy++)for(let dx=-2;dx<5&&ok;dx++)if(blk(x+dx,y+dy))ok=false;if(ok)P=[x,y];}
const [x,y]=P, ck=[Math.floor(x/cs),Math.floor(y/cs)];
const room=()=>{const r=B.Rooms.roomAt(x,y,0);return r?r.id+'('+r.cells.size+')':'밖';};
const o={on:B.T2023_ROOM_STAY,ph};
if(ph==='a'){
  for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1]]) bld('floor',x+dx,y+dy);
  for(const dx of [0,1]){bld('wall',x+dx,y,'N');bld('wall',x+dx,y+2,'N');}
  bld('wall',x+1,y,'E');bld('wall',x+1,y+1,'E');
  for(const dy of [0,1]) B.db.insertBuilding({type:'wall',owner_id:'npc_9',owner_name:'마을',x:(x-1)*S,y:(y+dy)*S,data:JSON.stringify({side:'E'})});
  B.deactivateChunk(ck[0],ck[1],new Set());B.activateChunk(ck[0],ck[1]);B.roomsFlush();B.roomsFlush();
  o.near=room();
  B.deactivateChunk(ck[0],ck[1],new Set());B.roomsFlush();o.away=room();
  //   꺼진 사이 그 방 바닥 한 칸이 바뀜(DB 문) → 다시 판정
  const fr=B.db.db.prepare("SELECT id,data FROM buildings WHERE type='floor' AND owner_id='test_A' LIMIT 1").get();B.db.updateBuildingData(fr.id,fr.data);B.roomsFlush();o.awayTouched=room();
} else { B.roomsFlush(); o.reboot=room(); B.activateChunk(ck[0],ck[1]); B.roomsFlush(); o.rebootOn=room(); }
_log(JSON.stringify(o));process.exit(0);
