const fs=require('fs');
function get(arm){const a=JSON.parse(fs.readFileSync(process.argv[2]+`/${arm}/run/seg-0.t1696obs`)).ledger,b=JSON.parse(fs.readFileSync(process.argv[2]+`/${arm}/run/seg-100.t1696obs`)).ledger;const r={};for(const n in a){r[n]=[a[n].blk[0],a[n].blk[1],b[n].blk[2],b[n].blk[3]];}return r;}
const W=a=>{const w=JSON.parse(fs.readFileSync(process.argv[2]+`/${a}/war.json`));const m={};for(const d of ['150','200'])for(const r of w[d].rows){m[r.name]=m[r.name]||{};m[r.name][d]=r;}return m;};
const O=get('off'),C=get('nocap'),WO=W('off'),WC=W('nocap');
const jobs=new Set();for(const X of [O,C])for(const n in X)for(const b of X[n])if(b)Object.keys(b.jobs).forEach(j=>jobs.add(j));console.log([...jobs].join(','));
const F=['farmer','hunter','fisher','forager'];
const sum=(b,js)=>b?js.reduce((s,j)=>s+(b.jobs[j]||0),0):0;
const rows=[];
for(const n in O){const fo=WO[n]['150'].fdDead,fc=WC[n]['150'].fdDead;if(!fo&&!fc)continue;
 const f=(X,i)=>`${sum(X[n][i],F)}/${sum(X[n][i],['miner'])}/${sum(X[n][i],['smith'])}/${(X[n][i].foodDaySum/50).toFixed(1)}`;
 rows.push([n,fo,fc,fc-fo,WO[n]['200'].bzMade.toFixed(1),WC[n]['200'].bzMade.toFixed(1),f(O,0),f(C,0),f(O,1),f(C,1),O[n][1].pd,C[n][1].pd]);}
rows.sort((a,b)=>b[3]-a[3]);
console.log('마을\toff\t㉠\t차\tbz off\tbz㉠\tblk0 off(F/M/S/곳간)\tblk0 ㉠\tblk1 off\tblk1 ㉠\tpd1 off\tpd1 ㉠');
console.log(rows.map(r=>r.join('\t')).join('\n'));
let to=0,tc=0;for(const n in WO){to+=WO[n]['150'].fdDead;tc+=WC[n]['150'].fdDead;}console.log(to,tc);
