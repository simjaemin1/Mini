'use strict';
// 읽기 전용 관측: 원본 함수 인자/반환/세계 값을 그대로 둔다. RNG/제품 파일 무변경.
const fs=require('fs'), path=require('path');
const ROOT=path.resolve(__dirname,'../..'), OUT=process.env.T1597_OUT;
if(!OUT || !process.env.T577_SEED || !/zone\.js$/.test(process.argv[1]||'')) return;
const E=require(path.join(ROOT,'server/events')), mk=E.createLedger;
const seen=new WeakSet(), flows=new Map(); let last=-1;
E.createLedger=function(...args){const l=mk.apply(this,args), sd=l.scanDay;l.scanDay=function(w,day,...rest){
 if(day!==last){last=day;try{
 const V=require(path.join(ROOT,'server/villages')), s=V.__t740(), rows=[], all=new Set(), mult=new Map();
 for(const v of s.villages||[]){const m=v._gameRich, e=v.econ||{};let n=0,empty=0,forest=0,grass=0;
 if(m)for(const [k,g]of m){n+=g;if(g<2)empty++;all.add(k);mult.set(k,(mult.get(k)||0)+1);const [x,y]=k.split(',').map(Number);if(s.ta&&s.ta.forestMult(x,y)>1.2)forest++;else grass++;}
 const f=flows.get(v.name)||{positive:0,negative:0,deleted:0,added:0};flows.set(v.name,f);
 rows.push({name:v.name,cells:m?m.size:0,stock:n,empty,forestSamples:forest,grassSamples:grass,hunters:e.counts?.hunter||0,meat:e.dailyProductionBuf?.meat||0,flow:{...f}});
 if(m&&!seen.has(m)){seen.add(m);const set=m.set,del=m.delete;m.set=function(k,q){const old=this.get(k);if(old===undefined)f.added+=q;else if(q>old)f.positive+=q-old;else f.negative+=old-q;return set.call(this,k,q)};m.delete=function(k){if(this.has(k))f.deleted+=this.get(k);return del.call(this,k)};}
 }
 fs.appendFileSync(OUT,JSON.stringify({day,rows,unionSamples:all.size,sharedSamples:[...mult.values()].filter(n=>n>1).length,body:V.t1331Stat(),hunt:V.t1195Stat()})+'\n');
 }catch(e){fs.appendFileSync(OUT,JSON.stringify({day,error:String(e.stack)})+'\n')}}
 return sd.call(this,w,day,...rest)};return l};
