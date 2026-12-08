'use strict';
const fs=require('fs'),assert=require('assert'),crypto=require('crypto');
const canonical='계측/서버기준선_2026-11-18.json',at=__dirname,p=at+'/PROPOSED-all-three.json';
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
assert.strictEqual(sha(canonical),'ef5b86261fd895981ec23579745d856fb06ebfd4fcaf6174cbb8e6b16a8a1dd3');
const old=JSON.parse(fs.readFileSync(canonical)),now=JSON.parse(fs.readFileSync(p)),diffs=[];
function diff(a,b,p){if(JSON.stringify(a)===JSON.stringify(b))return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],p.concat(k));}else diffs.push({path:p,old:a,new:b});}
diff(old,now,[]);
const seeds={};for(const seed of ['1020','7','42']){
 const x=diffs.filter(d=>d.path[0]==='byseed'&&d.path[1]===seed),pop=now.byseed[seed].side.keys.indexOf('pop'),dry=now.byseed[seed].side.keys.indexOf('_dryN');
 const allowed=d=>d.path[2]==='side'&&d.path[3]==='days'&&((d.path.length===6&&d.path[5]==='1')||(d.path.length===7&&d.path[5]==='2'&&[String(pop),String(dry)].includes(d.path[6])));
 assert(x.every(allowed));const count=n=>x.filter(d=>d.path.at(-1)===String(n)&&d.path.length===7).length;
 seeds[seed]={changedLeaves:x.length,popLeaves:count(pop),dryLeaves:count(dry),aggregateLeaves:x.filter(d=>d.path.length===6).length,outsidePopDry:0,economicSame:JSON.stringify(old.byseed[seed].days)===JSON.stringify(now.byseed[seed].days),eightSame:JSON.stringify(old.byseed[seed].eight)===JSON.stringify(now.byseed[seed].eight)};
 assert(seeds[seed].economicSame&&seeds[seed].eightSame);
}
assert.strictEqual(diffs.length,Object.values(seeds).reduce((n,s)=>n+s.changedLeaves,0));
const result={originalUnchanged:true,originalSHA256:sha(canonical),candidateSHA256:sha(p),totalChangedLeaves:diffs.length,seeds};fs.writeFileSync(at+'/candidate-summary.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
