'use strict';
// Read-only memory instrumentation: expose/log the exact production backfill
// counter and its real writer. No product files or world fields are changed.
if(!process.env.T577_SEED||!/server[\\/]zone\.js$/.test(process.argv[1]||''))return;
const fs=require('fs'),path=require('path'),Module=require('module');
const zone=path.resolve(process.argv[1]),out=path.join(path.dirname(process.env.T1608_AUDIT),'shelter-phase.jsonl');
const compile=Module.prototype._compile;
Module.prototype._compile=function(src,file){
 if(file===zone){
  const start=src.indexOf('function _t969ShelterDay(day) {'),end=src.indexOf('\n}\n',start);
  if(start<0||end<0)throw Error('shelter phase production door not found');
  const open=src.indexOf('\n',start);
  src=src.slice(0,open)+"\n  __t1608PhaseTrace('day-before',day);try {"+src.slice(open,end)+"\n  } finally { __t1608PhaseTrace('day-after',day); }"+src.slice(end);
  src+=`\nfunction __t1608PhaseValue(){return {next:_t969Sh.next,tries:_shBackfillTries,shelters:(SimVillages.__t740().villages||[]).map(v=>[v.dbId,v._shelter?.cx??null,v._shelter?.cy??null])};}\nfunction __t1608PhaseTrace(stage,day){require('fs').appendFileSync(${JSON.stringify(out)},JSON.stringify({stage,day,resumed:process.env.T577_RESUMED==='1',...__t1608PhaseValue()})+'\\n');}\nmodule.exports.__t1608ShelterPhase=__t1608PhaseValue;process.nextTick(()=>__t1608PhaseTrace('boot',SimVillages.__t740().world?.day));process.on('SIGTERM',()=>__t1608PhaseTrace('sigterm',SimVillages.__t740().world?.day));process.on('exit',()=>__t1608PhaseTrace('exit',SimVillages.__t740().world?.day));\n`;
 }
 return compile.call(this,src,file);
};
