// Read-only checkpoint/iterator observation; no product replacement.
'use strict';
const fs=require('fs'),Module=require('module'),path=require('path');
const root=process.cwd(), target=path.join(root,'server/villages.js'), prev=Module._extensions['.js'];
Module._extensions['.js']=function(m,f){if(f!==target){if(process.env.T1568_PREDICATE_ONLY==='1'&&f===path.join(root,'server/bandits.js')){const c=m._compile;m._compile=function(s,file){s=s.replace("process.env.T1517_WAR_SNAP === '1' && S.ready","process.env.T1517_WAR_SNAP !== '0' && S.ready");return c.call(this,s,file);};}return prev(m,f);}const compile=m._compile;m._compile=function(s,file){
const emit=`const _t1568Log = (kind,data) => { if(process.env.T577_OUT) require('fs').appendFileSync(process.env.T577_OUT+'.t1568.jsonl',JSON.stringify({kind,day:state.world&&state.world.day,...data})+'\\n'); };`;
s+='\n'+emit+'\n';
s=s.replace('function _warSnapAtomicSave() {',`function _warSnapAtomicSave() { _t1568Log('atomic-enter',{wars:state.war.WARS.length,warBodies:state.warBodies.size,bandits:require('./bandits').t1544NeedsCheckpoint(),taken:!!_t719Taken,it:!!_t719It,np:!!_t719NpcIt,stack:new Error().stack.split('\\n').slice(1,5)});`);
s=s.replace('  _t719It = null; _t719NpcIt = null;   // 다 꺼냈다',`  _t1568Log('t719-take',{taken:_t719Taken,it:!!_t719It,np:!!_t719NpcIt,shut:state._t1340Shut}); _t719It = null; _t719NpcIt = null;   // 다 꺼냈다`);
return compile.call(this,s,file);};return prev(m,f);};
