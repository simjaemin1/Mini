// [T2212 덧] 임업2 손님이 선 자리(43181,100943 존 로컬) → 칸이 권한 집터(38864,98928)를 걸어 닿는가 — 서버 지형 술어(isTerrainBlockedLocal) 칸 BFS(4방향)
const ROOT = require('path').join(__dirname, '..', '..');
require(ROOT+'/scripts/lib-port').noCentral();
const LT=require(ROOT+'/scripts/lib-tmp');
process.env.ZONE_ID='hanbando';process.env.PORT='38498';process.env.DB_PATH=LT.file('t2212path','.db');
process.env.ENABLE_VILLAGES='0';process.env.ENABLE_WILDLIFE='0';process.env.ENABLE_BANDITS='0';process.env.ENABLE_ROADS='0';
const _l=console.log;console.log=()=>{};console.warn=()=>{};console.error=()=>{};
const Zone=require(ROOT+'/server/zone.js');const H=Zone.__testBind();console.log=_l;
const C=require(ROOT+'/server/zone-config.js').ZONES.hanbando;
const ox=0, oy=0;
const A={x:43181-ox,y:100943-oy}, B={x:38864-ox,y:98928-oy};
console.log('off',ox,oy,'A',A,'B',B, Object.keys(H).filter(k=>/Blocked|Bridge|bridge|Terrain/.test(k)).join(' '));
const blocked=(x,y)=>H.isTerrainBlockedLocal?H.isTerrainBlockedLocal(x,y):H.isWaterTileLocal(x,y);
console.log('A blocked',blocked(A.x,A.y),'water',H.isWaterTileLocal(A.x,A.y),'B blocked',blocked(B.x,B.y));
// BFS on 32px cells using player-walk predicate = isTerrainBlockedLocal at cell center
const cell=32, sx=Math.floor(A.x/cell), sy=Math.floor(A.y/cell), tx=Math.floor(B.x/cell), ty=Math.floor(B.y/cell);
const R=260, seen=new Map(); const q=[[sx,sy]]; seen.set(sx+','+sy,0); let found=null;
while(q.length){const [x,y]=q.shift(); const d=seen.get(x+','+y); if(x===tx&&y===ty){found=d;break;}
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny; if(seen.has(k))continue; if(Math.abs(nx-sx)>R||Math.abs(ny-sy)>R)continue; if(blocked(nx*cell+16,ny*cell+16))continue; seen.set(k,d+1); q.push([nx,ny]);}}
console.log('BFS cells', found, 'straight cells', Math.round(Math.hypot(B.x-A.x,B.y-A.y)/32), 'visited', seen.size);
process.exit(0);
