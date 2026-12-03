'use strict';
// Parse source only. Do not require/evaluate the bundle or create a world.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),acorn=require('acorn');
const ROOT=path.resolve(__dirname,'../..'),bundleFile='sim/economy-engine.browser.js';
const source=fs.readFileSync(path.join(ROOT,bundleFile),'utf8');
const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'reviewed-policy-rows.json'),'utf8'));
require('./fixed-base.cjs').assertFiles(['sim/economy-sim.js','sim/economy-sim-v2.js',bundleFile],catalog.base);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const ast=acorn.parse(source,{ecmaVersion:'latest',sourceType:'script',locations:true});
function walk(n,f){if(!n||typeof n.type!=='string')return;f(n);for(const[k,v]of Object.entries(n))if(k!=='loc'){
 if(Array.isArray(v))for(const x of v)walk(x,f);else if(v&&typeof v.type==='string')walk(v,f);
}}
const modules={};
walk(ast,n=>{
 if(n.type!=='AssignmentExpression'||n.left.type!=='MemberExpression'||n.left.object.name!=='modules')return;
 const key=n.left.computed?n.left.property.value:n.left.property.name;
 if(!['v1','v2'].includes(key))return;
 if(n.right.type!=='CallExpression'||!['FunctionExpression','ArrowFunctionExpression'].includes(n.right.callee.type))return; // exports setter also assigns modules[key]
 if(modules[key])throw Error('duplicate module wrapper '+key);
 modules[key]=n.right.callee;
});
const mapping={'sim/economy-sim.js':'v1','sim/economy-sim-v2.js':'v2'},rows=[];
for(const r of catalog.rows){
 const key=mapping[r.file];if(!key)continue;
 if(!modules[key])throw Error('missing module '+key);
 const [name,property]=r.name.split('.'),hits=[];
 walk(modules[key],n=>{if(n.type==='VariableDeclarator'&&n.id.type==='Identifier'&&n.id.name===name)hits.push(n);});
 if(hits.length!==1)throw Error(r.id+': '+hits.length+' declarations');
 let node=hits[0].init;
 if(property){
  if(node.type!=='ObjectExpression')throw Error(r.id+': not a map');
  const props=node.properties.filter(p=>p.type==='Property'&&(p.key.name||p.key.value)===property);
  if(props.length!==1)throw Error(r.id+': ambiguous map key');node=props[0].value;
 }
 const actual=hash(source.slice(node.start,node.end));
 if(actual!==r.sourceSha256)throw Error(r.id+': canonical/bundle initializer differs');
 rows.push({id:r.id,sourceFile:r.file,sourceLine:r.line,bundleLine:node.loc.start.line,initializerSha256:actual});
}
const result={base:catalog.base,kind:'selected-declaration-initializer-parity',bundleFile,
 bundleSha256:hash(source),scope:'Selected v1/v2 declaration initializers only. Does not prove full module parity, runtime initialization aliases, server/war-core copies, or labs own visual policies. Product execution/worlds: 0.',rows};
fs.writeFileSync(path.join(__dirname,'bundle-declarations.json'),JSON.stringify(result,null,1)+'\n');
console.log(JSON.stringify({selectedInitializersMatched:rows.length,worldsLaunched:0}));
