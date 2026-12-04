'use strict';
// Native two-body W44 reduction: same 1.042839700362 gap, 1.9/30 forward/backward walks,
// fixed open rally point; a wall blocks sight while the existing march route points behind.
const Module=require('module'),path=require('path'),fs=require('fs'),cp=require('child_process'),assert=require('assert');
const work={stand:0,spirals:0,candidates:0,predicates:0,hold:0};global.__t1561Work=work;
const compile=Module.prototype._compile;
Module.prototype._compile=function(src,file){
 if(file===path.join(__dirname,'../server/war-live.js')) {
  if(process.env.T1561_SOURCE_REF){const r=cp.spawnSync('git',['show',process.env.T1561_SOURCE_REF+':server/war-live.js'],{cwd:path.join(__dirname,'..'),encoding:'utf8',maxBuffer:2e6});assert.strictEqual(r.status,0,r.stderr);src=r.stdout;}
  const bait=process.env.T1561_BAIT;
  if(bait){const from=bait==='endless'?'T1561_FORM_WAIT ? ctx.world : null':"root.T1561_FORM_WAIT) === '1'";const to=bait==='endless'?'null':"root.T1561_FORM_WAIT) !== '0'";assert.strictEqual(src.split(from).length,2,'one product mutation');src=src.replace(from,to);}
 }
 if(process.env.T1561_PERF==='1'&&file===path.join(__dirname,'../server/villages.js')){const from='function _warStandNear(cx, cy) {';assert.strictEqual(src.split(from).length,2);src=src.replace(from,'function _t1561StandOriginal(cx, cy) {')+'\nfunction _warStandNear(cx,cy){global.__t1561Work.stand++;return _t1561StandOriginal(cx,cy); }\n';}
 return compile.call(this,src,file);};

const root=require('path').join(__dirname,'..');const base=require(root+'/scripts/lib-war-snap-fixture').create(42),WL=base.live,H=base.H;const cells=new Set();for(let x=process.env.T1561_SCENE === 'clear' ? 13 : 8;x<=12;x++)for(let y=15;y<=17;y++)cells.add(x*65536+y);Object.assign(H.state,{_warNoCollide:false,_warRects:[[8,15,12,17]],_warRectCells:cells,_warRectAt:base.now(),_warTerrMemo:new Map(),_warTreeMemo:new Map(),_warWaterMemo:new Map()});
if(process.env.T1561_PERF==='1') {
 const source=fs.readFileSync(path.join(root,'server/zone.js'),'utf8'),i=source.indexOf('function _standCellNear('),j=source.indexOf('\n}\n',i)+2;
 let src=source.slice(i,j);const at='      if (!(fast ? fast.blocked(B, x, y) : B(x, y)))';assert.strictEqual(src.split(at).length,2);src=src.replace(at,'      work.candidates++;\n'+at);
 const stand=require('vm').runInNewContext('('+src+')',{ZONE:{zoneWidth:163840,zoneHeight:131072},Math,work});
 base.deps.standCellNear=(x,y,blocked,...args)=>{work.spirals++;return stand(x,y,(x,y)=>{work.predicates++;return blocked(x,y)},...args);};
 cells.add(10*65536+22);H.state._warRects.push([10,22,10,22]);
}
const w={id:44,born:867},f=WL.makeFight(w,null);f.ctx.world=H._warWorld(f);f.physical=true;f.state='advance';f.adv={side:'A',released:false};f.objective={x:10,y:30};f.home={A:{x:10,y:0},B:{x:10,y:30}};f.holder='B';f.route=[{x:10,y:8},{x:10,y:-100},{x:100,y:-100},{x:100,y:30},{x:10,y:30}];
const g=WL.buildGroup([{pid:'a',type:'archer',x:10,y:8.957160299638}],'line',{cx:10,cy:10},0,7);g.commander=g.units.find(u=>u.type==='archer');for(const u of g.units)u.cmd=u===g.commander;g.commander.slx=0;g.commander.sly=0;const body={w,fight:f,atkGroup:g,pts:f.route.map(p=>({x:p.x*32,y:p.y*32}))};g.detour=H._warDetourFor(body);H._t790Mark(g);for(const u of g.units){const p={pid:u.pid,x:u.x*32,y:u.y*32,hp:100,inventory:{}};base.deps.players.set(p.pid,p);WL.bindGroupUnit(u,p);WL.enlist(f,'A',u,p);}const ep={pid:'b',x:10*32,y:30*32,hp:100};base.deps.players.set(ep.pid,ep);WL.enlist(f,'B',{pid:'b',type:'archer'},ep);if(process.env.T1561_SCENE==='mixed') {const p={pid:'c',x:30*32,y:10*32,hp:100};base.deps.players.set(p.pid,p);WL.enlist(f,'B',{pid:'c',type:'archer'},p);}
if(process.env.T1561_PERF==='1'){const dg=WL.buildGroup([{pid:'b',type:'archer',x:10,y:21.5}],'wall',{cx:10,cy:22},0,8);ep.y=21.5*32;dg.holdPt={cx:10,cy:30};dg.detour=H._warDetourFor(body);H._t790Mark(dg);WL.bindGroupUnit(dg.units[0],ep);dg.units[0].bu=f.byPid.get('b');f.byPid.get('b').gu=dg.units[0];body.defGroup=dg;}
WL.setSideCtl(f,'A',true);WL.setSideCtl(f,'B',true);let formed=-1,release=-1,contact=-1,end=-1,firstShot=-1;const start=performance.now(),beforeBodies=base.deps.players.size,trace=[];const ammo=f.ctx.sides.A.arrows;for(let i=0;i<43200;i++){if(f.state==='advance'){H._warAdvanceMarch(body);if(body.defGroup){work.hold++;WL._muDefHold(body.defGroup,{cx:g.cmd.cx,cy:g.cmd.cy},1.9/30);}}const u=g.commander,pre=[u.x,u.y];const ev=WL.stepFight(f);if(i<4)trace.push({i,pre,post:[u.x,u.y],gap:Math.hypot(g.cmd.cx-u.x,g.cmd.cy-u.y)});if(firstShot<0&&f.ctx.sides.A.arrows<ammo)firstShot=i;if(f.adv.formed&&formed<0)formed=i;if(f.adv.released&&release<0)release=i;if(ev.contact&&contact<0)contact=i;if(ev.rout){end=i;break;}}const answer={formed,release,contact,end,t:f.t,firstShot,gap:Math.hypot(g.commander.x-g.cmd.cx,g.commander.y-g.cmd.cy),units:f.ctx.units.map(u=>({id:u.id,agent:u.agent,type:u.type,side:u.side,x:u.x,y:u.y,hp:u.hp,mrl:u.mrl,cd:u.cd,ctl:u.ctl})),result:end>=0?WL.buildRes(f,f.ctx.units.filter(u=>u.side==='A'&&u.hp>0&&!u.routing).length?'A':'B'):null,beforeBodies,afterBodies:base.deps.players.size,trace};
const dayFingerprints=[];base.day();dayFingerprints.push(require('crypto').createHash('sha256').update(JSON.stringify({answer,meta:base.at(()=>H._t728Meta()),econs:base.villages.map(v=>H.serializeEcon(v.econ))})).digest('hex'));
const bytes=JSON.stringify({answer,meta:base.at(()=>H._t728Meta()),econs:base.villages.map(v=>H.serializeEcon(v.econ))});process.stdout.write(JSON.stringify({answer,bytes,work,dayFingerprints,sec:(performance.now()-start)/1000}));

