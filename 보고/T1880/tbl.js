const fs=require('fs');const L=fs.readFileSync('/tmp/t1880/on.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(x=>x.r);
const by={};for(const x of L)by[x.d]=x;const D=[1,10,20,29];const med=a=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((p,q)=>p-q);return a.length?a[Math.floor(a.length/2)]:null};
const d1=by[1].r;const names=Object.keys(d1);const thin=names.slice().sort((a,b)=>d1[a][5]-d1[b][5]).slice(0,5);
const cum={};for(const nm of names)cum[nm]={pw:0,cut:0,gi:0,sh:0};
let out='| 날 | 사람 | 장부 서 있는 몫(S0−그루터기)÷S0 가운데 | 장부 S0 합 | 둘레 큰 나무 · 어린나무 합 | 훑기 그루 합 | 둘레 ÷ 날 1 가운데 | 장부 S0 ÷ 둘레 그루 가운데 | econ 그날 나무 산출 합(단) · 몫 일 | 몸이 벤 그루(t325CutTreeAt) | 곳간 입구 woodToGranary(단) |\n|---|---|---|---|---|---|---|---|---|---|---|\n';
for(const d of D){const x=by[d];if(!x)continue;const r=x.r;let n=0,S0=0,mat=0,sap=0,sc=0,pw=0,sh=0,cut=0,gi=0;const fr=[],rr=[],ra=[];
for(const nm of names){const v=r[nm];if(!v)continue;n+=v[0];if(v[2]){S0+=v[2];fr.push((v[2]-v[3])/v[2]);}mat+=v[5];sap+=v[6];sc+=v[7]||0;pw+=v[8];sh+=v[9];cut+=v[11];gi+=v[12];const r0=d1[nm][5]+d1[nm][6];if(r0>0)rr.push((v[5]+v[6])/r0);if(v[2]&&(v[5]+v[6])>0)ra.push(v[2]/(v[5]+v[6]));}
out+=`| ${d} | ${n} | ${med(fr).toFixed(3)} | ${S0} | ${mat} · ${sap} | ${sc} | ${med(rr).toFixed(3)} | ${med(ra).toFixed(0)} | ${pw.toFixed(0)} · ${sh.toFixed(0)} | ${cut} | ${gi.toFixed(0)} |\n`;}
// 누계 날 1..29
let tot={pw:0,cut:0,gi:0};for(const x of L){if(x.d<1)continue;for(const nm of names){const v=x.r[nm];if(!v)continue;tot.pw+=v[8];tot.cut+=v[11];tot.gi+=v[12];cum[nm].pw+=v[8];cum[nm].cut+=v[11];cum[nm].gi+=v[12];}}
out+=`\n누계(날 1 ~ 29): econ 나무 산출 ${tot.pw.toFixed(0)} 단 · 몸이 벤 그루 ${tot.cut} · 곳간 입구 ${tot.gi.toFixed(0)} 단 · 둘레 그루 날 1 → 29: ${(()=>{let a=0,b=0;for(const nm of names){a+=d1[nm][5]+d1[nm][6];const v=by[29].r[nm];if(v)b+=v[5]+v[6];}return a+' → '+b})()}\n\n`;
out+='얇은 다섯(날 1 둘레 그루가 가장 적은)\n\n| 마을 | 날 | 사람 | 장부 S0 · 그루터기 · 어린나무 | 둘레 큰 · 어린 | 장부 ÷ 둘레 | econ 나무 산출(단 · 그날) · 누계 | 몸 벤 그루 누계 | 곳간 통나무 | 숲 하루 양(T1710 · 단/날) | 땔감 덮임 |\n|---|---|---|---|---|---|---|---|---|---|---|\n';
for(const nm of thin){let c=0,ct=0;for(const d of D){const v=by[d]&&by[d].r[nm];if(!v)continue;c=0;ct=0;for(const x of L){if(x.d<1||x.d>d)continue;const w=x.r[nm];if(w){c+=w[8];ct+=w[11];}}
out+=`| ${nm} | ${d} | ${v[0]} | ${v[2]} · ${v[3]} · ${v[4]} | ${v[5]} · ${v[6]} | ${v[2]&&(v[5]+v[6])?(v[2]/(v[5]+v[6])).toFixed(0):'—'} | ${v[8]} · ${c.toFixed(0)} | ${ct} | ${v[1]} | ${v[13]} | ${v[15]} |\n`;}}
fs.writeFileSync('/tmp/t1880/tbl.md',out);console.log(out);
