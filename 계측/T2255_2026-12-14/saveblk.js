const fs=require('fs');const tag=process.argv[2];
const b=JSON.parse(fs.readFileSync(`/root/t2103/${tag}/blocks-attr.json`));const arr=b.blocks||b;
for(const x of arr){const top=(x.paths&&x.paths[0]||[''])[0];const p=top+' '+(x.incl||[]).slice(0,12).map(y=>y[0]).join(' ');
 if(!/_warSnap|saveVillagesAndMeta|_vilRowSave|serializeEcon|t1005Save/.test(p))continue;
 const hook=(x.incl||[]).filter(i=>/\.cjs|hook/.test(i[0]));
 console.log(tag,'ms',x.ms,'idle',x.idle,'gc',x.gc,'n',x.n,'| hook frames',JSON.stringify(hook.slice(0,4)),'| self top',JSON.stringify((x.self||[]).slice(0,5)));}
