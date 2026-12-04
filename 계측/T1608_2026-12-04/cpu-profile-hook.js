'use strict';
// Read-only V8 CPU sampling for the one approved short diagnostic. No clocks,
// RNG, game objects or policy are read/written. Profile includes zone startup.
if (!/[\\/]server[\\/]zone\.js$/.test(process.argv[1]||'')) return;
const fs=require('fs'),path=require('path'),inspector=require('inspector');
const out=process.env.T1608_PROFILE_OUT;if(!out)throw Error('CPU profile output required');
fs.mkdirSync(path.dirname(out),{recursive:true});
const session=new inspector.Session();session.connect();
session.post('Profiler.enable');session.post('Profiler.setSamplingInterval',{interval:1000});session.post('Profiler.start');
process.once('exit',()=>{
 let called=false;
 try{
  session.post('Profiler.stop',(err,result)=>{called=true;if(err){fs.writeFileSync(out+'.error',String(err));return;}fs.writeFileSync(out,JSON.stringify(result.profile));fs.writeFileSync(out+'.done',JSON.stringify({pid:process.pid,node:process.version,samples:result.profile.samples.length,intervalUs:1000}));});
  if(!called)fs.writeFileSync(out+'.error','Profiler.stop callback did not run synchronously during exit');
 }catch(e){fs.writeFileSync(out+'.error',String(e.stack||e));}
 finally{session.disconnect();}
});
