'use strict';
if(process.env.T577_OUT && process.env.T1628_TRACE){
 const fs=require('fs'),path=require('path'),Module=require('module');
 const root=path.resolve(__dirname,'../..'),events=[],targets=new Set(['어촌8','어촌2','어촌7','어촌14']);let tick=0,V;
 const id=n=>n&&(n.id==null?n.pid:n.id),active=()=>V&&V.__t740().world&&V.__t740().world.day>=348;
 const emit=o=>{if(active())events.push({tick,day:V.__t740().world.day,...o});};
 const watched=new WeakSet();
 function install(){const S=V.__t740();if(!active())return;for(const v of S.villages){if(!targets.has(v.name)||watched.has(v))continue;watched.add(v);let a=v.econ.npcs,p=v.pop;const arrays=new WeakSet();function wrap(arr){if(!Array.isArray(arr)||arrays.has(arr))return arr;arrays.add(arr);for(const k of ['push','pop','splice','shift','unshift'])Object.defineProperty(arr,k,{configurable:true,writable:true,value:function(...args){const before=this.map(id),pop=v.pop,stack=new Error().stack;const r=Array.prototype[k].apply(this,args);emit({kind:k,name:v.name,before,after:this.map(id),pop,stack});return r;}});return arr;}a=wrap(a);Object.defineProperty(v.econ,'npcs',{configurable:true,enumerable:true,get:()=>a,set:n=>{const before=a.map(id);a=wrap(n);emit({kind:'replace',name:v.name,before,after:a.map(id),pop:v.pop,stack:new Error().stack});}});Object.defineProperty(v,'pop',{configurable:true,enumerable:true,get:()=>p,set:n=>{if(p!==n)emit({kind:'pop',name:v.name,before:p,after:n,roster:a.length,stack:new Error().stack});p=n;}});}}
 const compile=Module.prototype._compile;Module.prototype._compile=function(src,f){const r=compile.call(this,src,f);if(f===path.join(root,'server/villages.js')){V=this.exports;const fn=V.onGameTick;V.onGameTick=function(...args){tick++;install();const r=fn.apply(this,args);if(active())for(const v of V.__t740().villages)if(targets.has(v.name))emit({kind:'tickEnd',name:v.name,pop:v.pop,roster:v.econ.npcs.length});return r;};}return r;};
 const Ev=require(path.join(root,'server/events')),mk=Ev.createLedger,rows=[];
 Ev.createLedger=function(...args){const L=mk.apply(this,args),scan=L.scanDay;L.scanDay=function(world,day,...rest){const S=V&&V.__t740();rows.push({day,tick,villages:world.villages.map(e=>{const v=S&&S.villages.find(v=>v.econ===e);return{name:e.name,pop:v&&v.pop,econ:e.npcs.length,ids:e.npcs.map(id)};})});emit({kind:'scan',mismatches:rows.at(-1).villages.filter(v=>v.pop!==v.econ)});return scan.call(this,world,day,...rest);};return L;};
 process.on('exit',()=>{fs.writeFileSync(process.env.T1628_TRACE,JSON.stringify({rows,events}));});
}
