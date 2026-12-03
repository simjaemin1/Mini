// Measurement copy: omit running atomic checkpoints, retain true shutdown.
'use strict';
const Module = require('module'), path = require('path'), compile = Module.prototype._compile;
Module.prototype._compile = function(s,f) {
 if(f === path.join(process.cwd(),'server/villages.js')) {
  const at = 'function _warSnapAtomicSave() {';
  if(s.split(at).length !== 2) throw Error('T1595 skip slot not 1');
  s=s.replace(at,at+` if (!state._t1340Shut) { if (process.env.T577_OUT) require('fs').appendFileSync(process.env.T577_OUT+'.no-save.jsonl',JSON.stringify({day:state.world.day})+'\\n'); return {rowBytes:new Map()}; }`);
 }
 return compile.call(this,s,f);
};
