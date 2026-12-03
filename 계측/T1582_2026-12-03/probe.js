'use strict';
const path=require('path'); const L=require('./t1582-lib'); const WS=require(path.join(L.ROOT,'node_modules','ws'));
require(path.join(L.ROOT,'scripts','lib-port')).hold(3010,3020,3021);
(async()=>{ let w; try{
 w=await L.bootWorld({seed:'/tmp/t1553-data/w1123.db',env:{E2E_GIVE:'1',DOWN_WAKE_GAMEMIN:'20',T88_WAKE_DIST:'0',BODY_EXTREME_HP_HUNGER:'600',BODY_EXTREME_HP_THIRST:'600',DOWN_RESCUE_WINDOW_MS:'60000'},kbps:0}); await L.sleep(15000);
 const ws=new WS('ws://localhost:3020/?name=probe'); const log=[]; let pos=null,pid=null,wel=null;
 ws.on('message',d=>{const m=JSON.parse(String(d)); if(m.type==='welcome'){pid=m.pid;wel=m;log.push(['welcome',m.x,m.y,(m.buildings||[]).length,Object.keys(m).filter(k=>/^(x|y|pos|px|py)$/.test(k))]);} else if(m.type==='tick'&&pid!=null){const me=(m.players||[]).find(p=>p.pid===pid); if(me)pos=[me.x,me.y];} else if(['down_wake','player_respawn','player_down_state','notice'].includes(m.type)) log.push([m.type,Date.now(),JSON.stringify(m).slice(0,200)]);});
 setInterval(()=>ws.send(JSON.stringify({type:'ping',t:Date.now()})),3000).unref();
 await L.sleep(3000); console.log('entry pos',pos);
 const send=o=>ws.send(JSON.stringify(o));
 send({type:'teleport_debug',x:37500,y:63300}); await L.sleep(3000); console.log('field pos',pos);
 send({type:'__e2e_body',hunger:0,thirst:0,hp:3,quiet:true}); await L.sleep(8000);
 send({type:'respawn_choice'}); await L.sleep(30000);
 for(const l of log) console.log(JSON.stringify(l).slice(0,260));
 }catch(e){console.log('ERR',e)} L.killAll(w); process.exit(0);})();
