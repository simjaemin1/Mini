'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert'),Module=require('module'),cp=require('child_process');
const root=process.env.T1531_ROOT||path.join(__dirname,'..');
process.env.T1517_WAR_SNAP='0';
const compile=Module.prototype._compile;
Module.prototype._compile=function(src,file) {
 if(file===path.join(root,'server/villages.js')) {
  if(process.env.T1531_SOURCE_REF) {const r=cp.spawnSync('git',['show',process.env.T1531_SOURCE_REF+':server/villages.js'],{cwd:root,encoding:'utf8',maxBuffer:10<<20});assert.strictEqual(r.status,0,r.stderr);src=r.stdout;}
  if(process.env.T1531_OFF_BAIT==='1') {const from='return p ? { x: p.cx, y: p.cy } : { x: tx, y: ty }; };';assert.strictEqual(src.split(from).length,2,'one OFF product mutation');src=src.replace(from,'return p ? { x: p.cx + 1, y: p.cy } : { x: tx, y: ty }; };');}
 }
 return compile.call(this,src,file);
};
const F=require(path.join(root,'scripts/lib-war-snap-fixture')),f=F.create(42);
if(!process.env.T1531_SOURCE_REF)assert.strictEqual(f.H.T1531_HOLD_FAST,false,'OFF flag must remain literal default false');
const src=fs.readFileSync(path.join(root,'server/zone.js'),'utf8'),i=src.indexOf('function _standCellNear('),j=src.indexOf('\n}\n',i)+2;
const stand=vm.runInNewContext('('+src.slice(i,j)+')',{ZONE:{zoneWidth:163840,zoneHeight:131072},Math});
f.H.state._warNoCollide=false;f.deps.standCellNear=function(...args){assert.strictEqual(args.length,3,'OFF canonical callback arity');return stand(...args);};f.H._warBuildRectIndex(true);
const d=f.H._warDetourFor({pts:[]},true),u={x:90,y:90},answers=[];
let arity=0;const ordinary={units:[{x:100,y:100,slx:0,sly:0}],heading:0,cmd:{cx:100,cy:100},_t790Walk:1,detour:{target:function(x,y){arity=arguments.length;return{x,y};}}};f.live._muStepFollow(ordinary,1);assert.strictEqual(arity,2,'OFF existing target callback arity');
for(let n=0;n<100;n++) {
 const tx=100+(n%3)/8,ty=100+(n%5)/8,p=stand(tx*32,ty*32,(x,y)=>f.H._warBlockedCell(x/32,y/32)),want=p?{x:p.x/32,y:p.y/32}:{x:tx,y:ty};
 const got=d.target(tx,ty,u);assert.strictEqual(JSON.stringify(got),JSON.stringify(want),'OFF canonical standing target');answers.push(got);
}
f.mobilize();f.day();for(let i=0;i<600;i++)f.tick();
const result=f.at(()=>({answers,meta:f.H._t728Meta(),econs:f.villages.map(v=>f.H.serializeEcon(v.econ))}));
fs.writeFileSync(process.argv[2],JSON.stringify(result));console.log('PASS T1531 OFF actual target and saved bytes');
