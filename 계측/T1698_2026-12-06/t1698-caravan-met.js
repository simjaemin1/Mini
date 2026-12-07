const fs=require('fs');const L=fs.readFileSync(process.argv[2],'utf8').split('\n');
const dep=new Map();let arr=0,ret=0;const trips=[];
for(const l of L){let m;
 if((m=l.match(/캐러밴#(\d+) 출발: .*\(econ d(\d+)→d(\d+)\)/)))dep.set(m[1],+m[2]);
 else if(/캐러밴#\d+ 도착:/.test(l))arr++;
 else if((m=l.match(/캐러밴#(\d+) 귀환 출발: .*econ d(\d+) 도착 예정/))){ret++;if(dep.has(m[1]))trips.push(+m[2]-dep.get(m[1]));}}
trips.sort((a,b)=>a-b);const mean=trips.reduce((a,b)=>a+b,0)/trips.length;
console.log(JSON.stringify({depart:dep.size,arrive:arr,returnLegs:ret,tripMean:+mean.toFixed(3),tripMed:trips[trips.length>>1]}));
