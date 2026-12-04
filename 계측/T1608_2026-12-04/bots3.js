'use strict';
// Reuse the existing raw-WebSocket guest harness helpers. Three real guest
// identities connect together, gain distinct cargo, disconnect, then reconnect
// after an actual SIGTERM/server restart. Tokens never leave process memory.
const fs=require('fs'),path=require('path'),Module=require('module');
const source=path.resolve(__dirname,'../../scripts/test-guest-rejoin.js');
let code=fs.readFileSync(source,'utf8');code=code.slice(0,code.indexOf('(async () => {'));
code+=`(async()=>{
 [CPORT,ZPORT]=await pickPorts();
 const cp=boot('central','central.js',{PORT:String(CPORT),DB_PATH:CDB,PUBLIC_HOST:'localhost',ENABLED_ZONES:'hanbando'});
 if(!(await FB.waitUp(cp,/central server up on/,{name:'central'})).ok)throw Error('central boot');
 const ze={PORT:String(ZPORT),ZONE_ID:'hanbando',DB_PATH:ZDB,CENTRAL_HOST:'localhost',CENTRAL_PORT:String(CPORT),ENABLE_VILLAGES:'1',ENABLE_BANDITS:'0',ENABLE_ROADS:'0',E2E_GIVE:'1'};
 delete process.env.VILLAGE_NPC_CAP;
 let zp=boot('zone','zone.js',ze);
 if(!await waitUp(zp,'http://localhost:'+ZPORT+'/health',300))throw Error('zone boot');
 const before=[];for(let i=0;i<3;i++){let s=openSession(null);await s.ready;if(!await waitWelcome(s))throw Error('welcome');before.push(s);}
 for(let i=0;i<3;i++)before[i].send({type:'__e2e_give',items:{barley:41+i,stone:7+i}});
 await sleep(1500);
 await Promise.all(before.map((s,i)=>walk(s,1.5,i===0?-1:i===1?1:0,i===2?1:0)));
 // Wait for several stationary tick observations, not an unacknowledged input.
 let stable=0,last='';for(let n=0;n<100&&stable<4;n++){await sleep(100);const now=JSON.stringify(before.map(s=>s.pos));stable=now===last?stable+1:0;last=now;}if(stable<4)throw Error('bodies did not stop');
 const snap=before.map(s=>({playerId:s.playerId,pos:s.pos,inv:s.inv}));
 for(let s of before)s.close();await sleep(1000);
 const raw=async playerId=>{const r=await fetch('http://localhost:'+CPORT+'/player/'+encodeURIComponent(playerId));const j=await r.json();return j.player||j;};
 const saved=await Promise.all(before.map(s=>raw(s.playerId)));
 for(let i=0;i<3;i++)ok(saved[i].last_x===snap[i].pos.x&&saved[i].last_y===snap[i].pos.y,'stopped tick equals persisted position '+i);
 console.log(JSON.stringify({measurementPid:process.pid,CDB,ZDB}));
 await new Promise(r=>{zp.once('exit',r);zp.kill('SIGTERM');});
 zp=boot('zone','zone.js',ze);
 if(!await waitUp(zp,'http://localhost:'+ZPORT+'/health',300))throw Error('reboot');
 const results=[];
 for(let i=0;i<3;i++){
  const s=openSession(before[i].guestToken);await s.ready;if(!await waitWelcome(s))throw Error('rejoin');
  const b=snap[i],dist=Math.hypot(s.pos.x-b.pos.x,s.pos.y-b.pos.y);
  const cargo=JSON.stringify(s.inv)===JSON.stringify(b.inv),identity=s.playerId===b.playerId;
  const afterRow=await raw(s.playerId),oldBody=JSON.parse(saved[i].tools_json),newBody=JSON.parse(afterRow.tools_json);
  const fields=[...new Set([...Object.keys(oldBody),...Object.keys(newBody)])];
  const bodyDiff=fields.filter(k=>k==='sv'?!(newBody[k]>oldBody[k]):JSON.stringify(oldBody[k])!==JSON.stringify(newBody[k]));
  const vitalDiff=['hp','hunger','thirst','equipped','floor'].filter(k=>saved[i][k]!==afterRow[k]);
  const bodyExact=!bodyDiff.length&&!vitalDiff.length;
  const positionExact=s.pos.x===saved[i].last_x&&s.pos.y===saved[i].last_y;
  results.push({bot:i,identity,cargo,dist,positionExact,bodyExact,bodyDiff,vitalDiff,oldBody,newBody,savedVitals:Object.fromEntries(['hp','hunger','thirst','equipped','floor'].map(k=>[k,saved[i][k]])),afterVitals:Object.fromEntries(['hp','hunger','thirst','equipped','floor'].map(k=>[k,afterRow[k]])),before:b,after:{playerId:s.playerId,pos:s.pos,inv:s.inv}});
  ok(identity&&cargo&&positionExact&&bodyExact,'bot '+i+' exact identity/position/body/cargo after restart');s.close();
 }
 console.log(JSON.stringify({results,pass,fail}));shutdown();process.exit(fail?1:0);
})().catch(e=>{console.error(e);shutdown();process.exit(1);});`;
const m=new Module(source,module);m.filename=source;m.paths=Module._nodeModulePaths(path.dirname(source));m._compile(code,source);
