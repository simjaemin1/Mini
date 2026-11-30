const fs=require("fs");const [fa,fb,...pat]=process.argv.slice(2);
const A=JSON.parse(fs.readFileSync(fa,"utf8")),B=JSON.parse(fs.readFileSync(fb,"utf8"));
for(const p of pat){const re=new RegExp(p);const ka=Object.keys(A).filter(k=>re.test(k)),kb=Object.keys(B).filter(k=>re.test(k));
console.log(p,"A(uncut):",ka.length,"B(restored):",kb.length);for(const k of [...new Set([...ka,...kb])].slice(0,12))console.log("  ",k,"A=",A[k],"B=",B[k])}
