// T1882 표: 팔 ⓒ · ⓓ(관찰기 줄) + ⓐ(T1872 판 JSON 죽음 합만)
const fs=require('fs');
function load(dir){const fl=fs.readdirSync(dir).filter(f=>/^obs\.json\.\d+$/.test(f));let rows=[];for(const f of fl){try{rows=rows.concat(JSON.parse(fs.readFileSync(dir+'/'+f)).rows)}catch(e){}}
 const by=new Map();for(const r of rows)by.set(r[0]+':'+r[1],r);return by;}
const J=JSON.parse(fs.readFileSync('/mnt/project-files/runs/T1872/C/C-1020.json'));const names=J.names;
const D0=1131,D1=+(process.env.D1||1190);
function sum(by,pick){const o={n0:0,n1:0,dead:0,nat:0,fd:0,emig:0,birth:0,kfuel:0,kAll:0,short:0};
 for(let i=0;i<51;i++){if(pick&&!pick.includes(names[i]))continue;const a=by.get(D0+':'+i),b=by.get(D1+':'+i);if(!a||!b)continue;
  const dDead=b[14]-a[14],dNat=b[15]-a[15],dFd=b[3]-a[3],dEm=b[16]-a[16];o.n0+=a[2];o.n1+=b[2];o.dead+=dDead;o.nat+=dNat;o.fd+=dFd;o.emig+=dEm;o.birth+=b[2]-a[2]+dDead+dEm;
  for(let d=D0+1;d<=D1;d++){const r=by.get(d+':'+i);if(!r)continue;if(r[4]!=null&&r[4]<1)o.short++;const k=r[17];if(k){o.kAll++;if(k[2]<=k[0]&&k[2]<=k[1])o.kfuel++;}}}
 o.dens=o.dead-o.nat-o.fd;return o;}
const A=JSON.parse(fs.readFileSync('/mnt/project-files/runs/T1872/A/A-1020.json'));const ga=d=>A.rows.find(x=>x[0]===d);
const aDead=(p)=>{let s=0;for(let i=0;i<51;i++){if(p&&!p.includes(names[i]))continue;s+=ga(1190)[3][i]-ga(1131)[3][i];}return s;};
const aN=(p,d)=>{let s=0;for(let i=0;i<51;i++){if(p&&!p.includes(names[i]))continue;s+=ga(d)[1][i];}return s;};
let out='| 무리 | 팔 | 사람 1,131 → 끝 날 | 죽음 합 | 자연사 | 밀도 죽음(식) | 굶어 죽음 | 출생(맞춤) | 떠남 | K 를 연료가 정한 마을-날 | 땔감 모자란 마을-날 |\n|---|---|---|---|---|---|---|---|---|---|---|\n';
for(const [lab,p] of [['51마을',null],['농촌4',['농촌4']],['어촌16',['어촌16']]]){
 out+=`| ${lab} | ⓐ 끔(T1872) | ${aN(p,1131)} → ${aN(p,1190)} | ${aDead(p)} | — | — | — | — | — | — | — |\n`;
 for(const [arm,dir] of [['ⓒ + ㉲','/tmp/t1882/C'],['ⓓ ⓒ + T1457','/tmp/t1882/D']]){if(!fs.existsSync(dir))continue;const o=sum(load(dir),p);
  out+=`| ${lab} | ${arm} | ${o.n0} → ${o.n1} | ${o.dead} | ${o.nat} | ${o.dens} | ${o.fd} | ${o.birth} | ${o.emig} | ${o.kfuel} / ${o.kAll} | ${o.short} |\n`;}}
// K 줄 농촌4 · 어촌16 날 1131 · 1160 · 1190
out+='\nK 칸(자리 · 먹을 것 흐름 · 연료) · 사람 · dP 누적:\n\n| 마을 | 팔 | 날 1,131 | 날 1,160 | 날 1,190 |\n|---|---|---|---|---|\n';
for(const nm of ['농촌4','어촌16']){const i=names.indexOf(nm);for(const [arm,dir] of [['ⓒ','/tmp/t1882/C'],['ⓓ','/tmp/t1882/D']]){if(!fs.existsSync(dir))continue;const by=load(dir);
 out+=`| ${nm} | ${arm} | ${[1131,1160,1190].map(d=>{const r=by.get(d+':'+i);return r?`N ${r[2]} · K ${r[17]?r[17].join(' / '):'—'}`:'—'}).join(' | ')} |\n`;}}
fs.writeFileSync('/tmp/t1882/an82.md',out);console.log(out);
