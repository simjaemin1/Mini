const Module=require('module'),path=require('path');const ROOT='/home/user/Mini';const _c=Module.prototype._compile;
Module.prototype._compile=function(c,f){if(f===path.join(ROOT,'sim','economy-sim-v2.js'))c+='\n;global.__D={DECAY_V2,DECAY_EXCESS_MULT,POTTERY_FOODS};';return _c.call(this,c,f)};
require(path.join(ROOT,'sim','economy-sim-v2.js'));const D=global.__D;
const ks=JSON.parse(process.argv[2]);const o={};for(const k of ks)o[k]=[D.DECAY_V2[k]??null,D.DECAY_EXCESS_MULT[k]||10,D.POTTERY_FOODS[k]?1:0];console.log(JSON.stringify(o));
