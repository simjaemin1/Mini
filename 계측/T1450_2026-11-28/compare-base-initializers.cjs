'use strict';
// AST literals only: no product require, expression execution, or world creation.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),acorn=require('acorn');
const root=path.resolve(__dirname,'../..'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const specs=[['sim/economy-sim.js','BASE_VALUE'],['sim/economy-sim-v2.js','BASE_VALUE_V2']];
const {BASE,assertFiles}=require('./fixed-base.cjs');assertFiles(specs.map(s=>s[0]));
const maps=[],writes=[];
for(const [file,name] of specs){
 const source=fs.readFileSync(path.join(root,file),'utf8');
 const ast=acorn.parse(source,{ecmaVersion:'latest',locations:true});
 const declarations=[];
 function walk(n,parents=[]){
  if(!n||!n.type)return;
  if(n.type==='VariableDeclarator'&&n.id.type==='Identifier'&&n.id.name===name)declarations.push(n);
  if(n.type==='AssignmentExpression'&&n.left.type==='MemberExpression'&&n.left.object.type==='Identifier'&&n.left.object.name===name){
   writes.push({file,name,line:n.loc.start.line,expression:source.slice(n.start,n.end),
    sourceSha256:sha(source.slice(n.start,n.end)),
    enclosingConditions:parents.filter(p=>p.type==='IfStatement').map(p=>source.slice(p.test.start,p.test.end))});
  }
  for(const [k,v] of Object.entries(n))if(k!=='loc'){
   if(Array.isArray(v))for(const c of v)walk(c,parents.concat(n));
   else if(v&&typeof v.type==='string')walk(v,parents.concat(n));
  }
 }
 walk(ast);
 if(declarations.length!==1||declarations[0].init.type!=='ObjectExpression')throw Error('map declaration '+name);
 const dec=declarations[0],entries={};
 for(const p of dec.init.properties){
  if(p.type!=='Property'||p.computed||p.value.type!=='Literal'||typeof p.value.value!=='number')throw Error('not a numeric literal');
  const key=p.key.name??p.key.value;
  if(Object.hasOwn(entries,key))throw Error('duplicate key '+key);
  entries[key]={value:p.value.value,line:p.loc.start.line,expression:source.slice(p.start,p.end),sourceSha256:sha(source.slice(p.start,p.end))};
 }
 maps.push({file,name,line:dec.loc.start.line,sourceSha256:sha(source),initializerSha256:sha(source.slice(dec.init.start,dec.init.end)),entries});
}
const rows=[...new Set(maps.flatMap(m=>Object.keys(m.entries)))].sort().map(item=>{
 const a=maps[0].entries[item],b=maps[1].entries[item];
 return {item,v1:a??null,v2:b??null,status:!a?'only-v2-initializer':!b?'only-v1-initializer':a.value===b.value?'same-literal':'different-literal',
  v2OverV1:a&&b&&a.value!==0?b.value/a.value:null};
});
const counts={};for(const r of rows)counts[r.status]=(counts[r.status]||0)+1;
const scope='초기 숫자 리터럴과 직접 대입 자리만. 이후 실행·품목표 확장·별명 쓰기·실제 세계의 최종 값·C/V 완성 여부를 증명하지 않는다.';
fs.writeFileSync(path.join(__dirname,'base-value-initializers.json'),JSON.stringify({base:BASE,scope,worldsLaunched:0,maps,rows,writes,counts},null,1)+'\n');
const md=['# v1/v2 기준값 초기식 대조 — T1450 준비','',scope,'',
 '| 품목 | v1 초기값 | v2 초기값 | v2/v1 | 정적 상태 |','|---|---|---|---|---|'];
for(const r of rows)md.push(`| ${r.item} | ${r.v1?.value??'초기식에 없음'} | ${r.v2?.value??'초기식에 없음'} | ${r.v2OverV1??'—'} | ${r.status} |`);
md.push('','후속 직접 대입(조건·해시는 JSON 원본):','');
for(const w of writes)md.push(`- \`${w.file}:${w.line}\`: \`${w.expression.replaceAll('\n',' ')}\``);
fs.writeFileSync(path.join(__dirname,'base-value-initializers.md'),md.join('\n')+'\n');
console.log(JSON.stringify({initialEntries:maps.map(m=>Object.keys(m.entries).length),counts,directWrites:writes.length,worldsLaunched:0}));
