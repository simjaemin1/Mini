'use strict';
const Module=require('module');const c0=Module.prototype._compile,ZF='/home/user/Mini/server/zone.js';
Module.prototype._compile=function(src,f){if(f===ZF)src+=`
;(()=>{const fs=require('fs');const T=setInterval(()=>{const out=[];for(let id=1;id<200;id++){let z=null;try{z=Onboarding.vacantZoneOf(id)}catch(e){}if(!z)continue;const S=32,R=130,cx=Math.floor(z.x/S),cy=Math.floor(z.y/S);const rows=[];for(let dy=-R;dy<=R;dy++){let r='';for(let dx=-R;dx<=R;dx++)r+=isTerrainBlockedLocal((cx+dx)*S+16,(cy+dy)*S+16)?'#':'.';rows.push(r)}out.push({id,cx,cy,R,rows})}
if(out.length<40)return;clearInterval(T);fs.writeFileSync('/home/user/t2422/wide.json',JSON.stringify(out));console.log('@@wide');process.exit(0)},3000)})();
`;return c0.call(this,src,f)};
