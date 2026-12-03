'use strict';
// Known-name AST cross-reference only. No binding resolution or product execution.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),zlib=require('zlib'),acorn=require('acorn');
const root=path.resolve(__dirname,'../..');
const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'reviewed-policy-rows.json'),'utf8'));
const files=['sim/economy-sim.js','sim/economy-sim-v2.js','sim/war-core.js','server/villages.js'];
require('./fixed-base.cjs').assertFiles(files,catalog.base);
const names=new Set(catalog.rows.map(r=>r.name.split('.')[0])),rows=[],sources={};
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
for(const file of files){
 const source=fs.readFileSync(path.join(root,file),'utf8'),lines=source.split('\n');
 sources[file]=sha(source);
 const ast=acorn.parse(source,{ecmaVersion:'latest',locations:true});
 const seen=new Set();
 function walk(n,parent=null,scope='(module)',scopeLine=1,parentSlot=''){
  if(!n||!n.type)return;
  let nextScope=scope,nextLine=scopeLine;
  if(/FunctionDeclaration|FunctionExpression|ArrowFunctionExpression/.test(n.type)){
   nextScope=n.id?.name||(parent?.type==='VariableDeclarator'?parent.id.name:scope+'/<callback>');
   nextLine=n.loc.start.line;
  }
  if(n.type==='Identifier'&&names.has(n.name)&&!(parent?.type==='Property'&&parent.shorthand&&parentSlot==='key')){
   if(seen.has(n.start))throw Error('Duplicate source token '+file+':'+n.start);
   seen.add(n.start);
   const role=parent?.type==='VariableDeclarator'&&parentSlot==='id'?'binding-declaration':
    parent?.type==='Property'&&parentSlot==='key'&&!parent.computed?'object-key':
    parent?.type==='MemberExpression'&&parent.property===n&&!parent.computed?'property-name':'identifier';
   rows.push({file,name:n.name,line:n.loc.start.line,columnUTF16:n.loc.start.column,role,
    scope,scopeLine,sourceLine:lines[n.loc.start.line-1],review:'unreviewed-known-name-occurrence'});
  }
  for(const [key,v] of Object.entries(n))if(key!=='loc'){
   if(Array.isArray(v))for(const c of v)walk(c,n,nextScope,nextLine,key);
   else if(v&&typeof v.type==='string')walk(v,n,nextScope,nextLine,key);
  }
 }
 walk(ast);
}
const byRole={};for(const r of rows)byRole[r.role]=(byRole[r.role]||0)+1;
const summary={namesIndexed:names.size,files:files.length,occurrences:rows.length,byRole,worldsLaunched:0};
fs.writeFileSync(path.join(__dirname,'policy-use-index.json.gz'),zlib.gzipSync(JSON.stringify({
 base:catalog.base,scope:'Known names only. Declarations, object keys and property names are distinguished. Shadowing, aliases, reflective string lookups and runtime reachability remain unreviewed; counts are not policy or completed-use totals.',
 worldsLaunched:0,sourceFiles:sources,names:[...names].sort(),rows},null,1),{level:9}));
fs.writeFileSync(path.join(__dirname,'policy-use-summary.json'),JSON.stringify(summary)+'\n');
console.log(JSON.stringify(summary));
