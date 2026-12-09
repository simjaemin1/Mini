const A={off:'off',on:'on','㉮':'fw','㉯':'fr','㉰':'fc'};
const L={};for(const[k,f]of Object.entries(A)){const j=require('./'+f+'.json');const by={};for(const r of j.rows){(by[r[0]]=by[r[0]]||{})[r[1]]=r;}L[k]={j,by};}
const names=L.off.j.names;
for(const vn of ['농촌10','농촌18']){const i=names.indexOf(vn);console.log(`\n#### ${vn}\n`);
console.log('| 날 | '+Object.keys(A).map(k=>k).join(' | ')+' |');console.log('|---|'+Object.keys(A).map(()=>'---').join('|')+'|');
for(const d of [100,150,175,200,250,300,350,400]){console.log(`| ${d} | `+Object.keys(A).map(k=>{const r=L[k].by[d]&&L[k].by[d][i];if(!r)return '-';return `${r[2]} · ${r[3]==null?'-':(+r[3]).toFixed(1)} · 농${r[12][1]} · 죽${r[4]} · 떠${r[8]}`}).join(' | ')+' |');}
// first day food/person hits 0 and farmers
for(const k of Object.keys(A)){const rows=Object.keys(L[k].by).map(Number).sort((a,b)=>a-b);let z=null,fmax=0,fdrop=null;for(const d of rows){const r=L[k].by[d][i];if(!r)continue;if(z==null&&r[2]>0&&r[3]===0)z=d;}
 console.log(`${k}: 식량 0 첫날 ${z}`);}
}
