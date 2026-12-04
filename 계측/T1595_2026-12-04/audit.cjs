'use strict';
const fs=require('fs'),cp=require('child_process'),acorn=require('acorn');
const root=process.cwd(), files=['server/villages.js','server/bandits.js','server/war-snapshot-host.js','server/granary-lots.js','server/lots.js'];
const names=new Set(['_warSnapAtomicSave','serializeEcon','_t740Pack','_t1340PackObj','_t747Pack','_t1025Pack','_t1034Pack','_t1340EconPack','_t1372PackObj','_t1372CarPack','_t1382RtTake','_t1494JobsOut','_t742MetaOut','_t728Meta','_t1167Pack','_t719Take','_t732Lots','_t732GranMod','_t910PureTerrain','_gl','pack','bagDump','npcDump']);
const groups=[];
for(const file of files){
 const old=cp.execFileSync('git',['show','6b441f743:'+file],{encoding:'utf8',maxBuffer:1<<25}),now=fs.readFileSync(file,'utf8');
 const tree=acorn.parse(old,{ecmaVersion:'latest',sourceType:'script',locations:true});
 for(const fn of tree.body.filter(n=>n.type==='FunctionDeclaration'&&names.has(n.id.name))){
  const rows=new Set();
  const walk=n=>{if(!n||typeof n!=='object')return;
   if(['AssignmentExpression','UpdateExpression','CallExpression'].includes(n.type)){
    const target=n.left||n.argument||n.callee, text=old.slice(target.start,target.end);
    if(/^(?:state\.|_t\w+(?:\.|$)|_glM$|_serializeWarned\.|console\.|ST\.|_pStat\.)/.test(text) && (n.type!=='CallExpression'|| /\.(?:add|push|clear|delete|next|warn)$/.test(text)))rows.add(n.loc.start.line);
    if(fn.id.name==='_t719Take'&&text==='it.next'||fn.id.name==='_t1340PackObj'&&text==='skip[k]'||fn.id.name==='pack'&&text==='t1544.bodies')rows.add(n.loc.start.line);
   }
   for(const [k,v] of Object.entries(n))if(k!=='loc')if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v);
  };walk(fn.body);
  // _t1340PackObj writes the supplied global skip record (or checkpoint scratch).
  if(rows.size)groups.push({file,fn:fn.id.name,oldLines:[...rows].sort((a,b)=>a-b),newLine:now.slice(0,now.indexOf('function '+fn.id.name+'(')).split('\n').length,source:[...rows].sort((a,b)=>a-b).map(n=>old.split('\n')[n-1].trim())});
 }
}
fs.writeFileSync('계측/T1595_2026-12-04/writes.json',JSON.stringify(groups,null,2)+'\n');
let s='| 저장 포장 길의 쓰기 묶음 | 병합 전 줄 | 수정 후 함수 시작 줄 | 처리 |\n| --- | --- | --- | --- |\n';
for(const g of groups)s+=`| ${g.file} \`${g.fn}\` | ${g.oldLines.join(', ')} | ${g.newLine} | ${g.fn==='_warSnapAtomicSave'?'runtime shut/context 쓰기 제거; 실제 종료 context 복원 보존':g.fn==='_t719Take'?'runtime은 _t719Snapshot: serializer twin만 소비; 종료는 종전 소비/캐시':g.fn==='_t1167Pack'?'runtime pref.clear/delete 금지 + 계측 scratch':['bagDump','npcDump'].includes(g.fn)?'호출부에서 기존 look=true 사용; 외부 함수 원문 그대로':g.fn==='pack'?'pending checkpoint 객체 얕은 사본에 bodies 변환':/(_t732|_t910|_gl)/.test(g.fn)?'게임 지연 참조 필드 쓰기 없음(Node 로더 제외)': 'checkpoint context 명시 전달; 계측/skip scratch; 종료 종전'} |\n`;
s+='\n총 '+groups.length+'개 함수 묶음 · 원본 쓰기 줄 '+groups.reduce((n,g)=>n+g.oldLines.length,0)+'개(한 줄에 여러 쓰기 포함). 원본은 main병합6b441f743.\n';
fs.writeFileSync('계측/T1595_2026-12-04/writes.md',s);console.log(s.slice(-150));
