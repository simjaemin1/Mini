// node dumpcmp.js <날> <칸…> — U2 ↔ C2 칸 원문 견줌
const d=process.argv[2], ks=process.argv.slice(3);
const a=require('./U2/seg-0.json.t740.d'+d+'.json').raw, b=require('./C2/seg-100.json.t740.d'+d+'.json').raw;
for(const n of Object.keys(a)){const x=a[n]||{},y=b[n]||{};const kk=ks.length?ks:[...new Set([...Object.keys(x),...Object.keys(y)])];for(const k of kk){const s1=JSON.stringify(x[k]),s2=JSON.stringify(y[k]);if(s1!==s2)console.log(n,k,'\n  U',(s1||'undefined').slice(0,400),'\n  C',(s2||'undefined').slice(0,400));}}
