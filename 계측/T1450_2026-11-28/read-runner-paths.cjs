'use strict';
// Static syntax/excerpts only: importing this tool never evaluates a product module.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),acorn=require('acorn');
const root=path.resolve(__dirname,'../..');
const files=['scripts/t176-ab.js','sim/build-econ-bundle.js','sim/economy-sim-v2.js','lab/전쟁실험실.html'];
const {BASE,assertFiles}=require('./fixed-base.cjs');assertFiles(files);
const sources=Object.fromEntries(files.map(f=>[f,fs.readFileSync(path.join(root,f),'utf8')]));
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const parse=s=>acorn.parse(s,{ecmaVersion:'latest',locations:true,allowHashBang:true});
function walk(node,visit){
 if(!node||!node.type)return;visit(node);
 for(const [key,value] of Object.entries(node))if(key!=='loc'){
  if(Array.isArray(value))value.forEach(v=>walk(v,visit));
  else if(value&&value.type)walk(value,visit);
 }
}
function calls(node,source){
 const out=[];walk(node,n=>{if(n.type==='CallExpression'){
  const callee=source.slice(n.callee.start,n.callee.end);
  out.push({line:n.loc.start.line,callee:callee.slice(0,100),calleeTruncated:callee.length>100,calleeSha256:sha(callee)});
 }});return out;
}
const runnerFile=files[0],runner=sources[runnerFile],runnerAst=parse(runner),loops=[];
walk(runnerAst,n=>{
 if(n.type==='ForStatement'&&n.init?.type==='VariableDeclaration'&&n.init.declarations.some(d=>d.id.name==='day')&&
    n.test?.type==='BinaryExpression'&&n.test.right?.name==='DAYS')
  loops.push({file:runnerFile,line:n.loc.start.line,endLine:n.loc.end.line,
   sourceSha256:sha(runner.slice(n.start,n.end)),directSyntaxCalls:calls(n.body,runner)});
});
if(loops.length!==1)throw Error('Expected one explicit DAYS loop');
const builderFile=files[1],builder=sources[builderFile],builderAst=parse(builder),warProperties=[];
walk(builderAst,n=>{
 if(n.type==='VariableDeclarator'&&n.id.name==='warRuleValues'){
  if(n.init?.type!=='ObjectExpression')throw Error('Expected explicit war rule properties');
  for(const p of n.init.properties)warProperties.push({name:p.key.name,
   valueSource:builder.slice(p.value.start,p.value.end),line:p.loc.start.line});
 }
});
if(warProperties.length!==2)throw Error('Re-review builder war rule exposure');
const econFile=files[2],econ=sources[econFile],econFunctions=[];
walk(parse(econ),n=>{
 if(n.type==='FunctionDeclaration'&&['tickWorldV2','tickWorldV2Parts'].includes(n.id.name))
  econFunctions.push({file:econFile,name:n.id.name,line:n.loc.start.line,endLine:n.loc.end.line,
   sourceSha256:sha(econ.slice(n.start,n.end)),directSyntaxCalls:calls(n.body,econ)});
});
if(econFunctions.length!==2)throw Error('Expected both economy day wrappers');
const labFile=files[3],lab=sources[labFile];
const labWarTextMatches=lab.split('\n').flatMap((text,index)=>
 /^\s*(function warDaily\(|warDaily\()/.test(text)?[{file:labFile,line:index+1,text}]:[]);
const result={base:BASE,worldsLaunched:0,productHarnessesRun:0,
 scope:'Static AST calls and fixed-source excerpts only; no transitive call-graph, runtime coverage, gate-hit counts, equivalence or completed experiment claim.',
 sourceFiles:Object.fromEntries(Object.entries(sources).map(([f,s])=>[f,sha(s)])),
 headlessDailyLoops:loops,builderWarRuleProperties:warProperties,economyWrappers:econFunctions,
 browserLabWarTextMatches:labWarTextMatches,
 implications:[
  'The headless loop explicitly invokes economy ticks and crop probes; it is a different entry point from the browser lab warDaily call.',
  'The builder imports war-core to expose WAR_MARCH and WAR_RAID_MIN values; this is not embedding/exercising the entire server war daily implementation.',
  'Record actual visits and the selected arm for each policy before grading no effect as dead; server-only or conditional paths may remain unverified.'
 ]};
fs.writeFileSync(path.join(__dirname,'runner-paths.json'),JSON.stringify(result,null,1)+'\n');
console.log(JSON.stringify({headlessDayLoops:loops.length,
 headlessExplicitEconomyTickSites:loops[0].directSyntaxCalls.filter(c=>c.callee==='econV2.tickWorldV2').length,
 builderWarRuleNames:warProperties.map(p=>p.name),browserLabWarTextMatches:labWarTextMatches.length,worldsLaunched:0}));
