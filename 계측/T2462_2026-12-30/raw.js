// 화면이 앞 판틀의 칸과 달랐던 구간을 접음
const fs=require('fs'),d=process.argv[2];const dd=fs.readdirSync(d);const G=dd.includes('after.db')?JSON.parse(fs.readFileSync(d+'/run.json')).guests:dd.filter(x=>/^part-/.test(x)).map(x=>JSON.parse(fs.readFileSync(d+'/'+x)));
for(const g of G){let o=[];for(const r of g.rawDiff||[]){const l=o[o.length-1];if(l&&r[0]-l.e<12)l.e=r[0],l.n++,l.set.add(r[1]+' → '+r[2]);else o.push({s:r[0],e:r[0],n:1,set:new Set([r[1]+' → '+r[2]]),t:r[3]})}
for(const x of o)console.log(g.vname,(x.s/60).toFixed(1),(x.e-x.s)+'초',x.n+'타',[...x.set].join(' ; '),x.n>5?'| '+x.t:'')}
