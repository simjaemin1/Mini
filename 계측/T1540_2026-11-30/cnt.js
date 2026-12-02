const fs=require("fs");const A=JSON.parse(fs.readFileSync(process.argv[2])),B=JSON.parse(fs.readFileSync(process.argv[3]));
const pre=process.argv.slice(4);
for(const p of pre){const re=new RegExp(p);const a=Object.keys(A).filter(k=>re.test(k)),b=Object.keys(B).filter(k=>re.test(k));const sa=new Set(a),sb=new Set(b);
console.log(p,"A",a.length,"B",b.length,"onlyA",a.filter(k=>!sb.has(k)).length,"onlyB",b.filter(k=>!sa.has(k)).length,"diffval",a.filter(k=>sb.has(k)&&A[k]!==B[k]).length);
const oa=a.filter(k=>!sb.has(k)).slice(0,3),ob=b.filter(k=>!sa.has(k)).slice(0,3);console.log("   exA",oa.join(" "),"exB",ob.join(" "))}
