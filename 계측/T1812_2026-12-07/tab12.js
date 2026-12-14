// T1812 — 있는 훅 JSON(T1804 war-hook2 · T1799 war-hook)에서 "쥘 수 있었는데 안 쥔 검" 표 · 새 판 0
// node tab12.js <label> <war.json> <day> <nocap 0|1>
const fs=require('fs'),zlib=require('zlib');
const [,,label,file,day,nocap]=process.argv;
const raw=fs.readFileSync(file);const w=JSON.parse(file.endsWith('.gz')?zlib.gunzipSync(raw):raw);
const D=w[day];const rows=D.rows||D;
const TH=0.30,CAP=0.55,cl=x=>x<0?0:x>1?1:x;
let T={def:0,sword:0,champ:0,dag:0,sw:0,bz:0,left:0,bzLeft:0,warr:0,vil:0};const out=[];
for(const r of rows){ if(!r.def) continue;
  const sw=Math.floor((r.weapon||0)*(r.swordFrac??0.5));
  let bz=0; if(nocap==='1') bz=Math.min(sw,Math.round(sw*cl(r.q1344||0)));
  else if(r.capable && (r.weapQ??0.5)>TH){bz=Math.min(sw,Math.round(sw*cl(((r.weapQ??0.5)-TH)/(CAP-TH))));}
  const c=r.def.comp, held=c.champion+c.dagger, left=Math.max(0,sw-held), bzLeft=Math.max(0,bz-c.champion);
  const tgt=Math.max(1,Math.round(r.N*0.03));
  T.def+=r.def.total;T.sword+=held;T.champ+=c.champion;T.dag+=c.dagger;T.sw+=sw;T.bz+=bz;T.left+=left;T.bzLeft+=bzLeft;T.warr+=r.warrior;T.vil++;
  out.push({n:r.name,N:r.N,tgt,warr:r.warrior,wp:(r.weapon||0).toFixed(1),sw,bz,def:r.def.total,ch:c.champion,dg:c.dagger,other:`창${c.spear}·장창${c.pike}·궁${c.archer}·투석${c.slinger}·도끼${c.greataxe}·민병${c.militia}`,left,bzLeft,made:(r.bzMade||0).toFixed(1)});
}
out.sort((a,b)=>b.bz-a.bz||b.left-a.left||b.warr-a.warr);
console.log(`### ${label} 날 ${day}\n`);
console.log(`세계: 마을 ${T.vil} · 방어에 나간 ${T.def} 명 가운데 검을 쥔 ${T.sword} 명(${(100*T.sword/T.def).toFixed(1)} % · 청동 ${T.champ} · 석검 ${T.dag}) · 전사 ${T.warr} · 곳간 근접검 ${T.sw} 자루 가운데 쥔 ${T.sword} · **남은 검 ${T.left} 자루 · 그 가운데 청동 ${T.bzLeft}** (곳간 청동 ${T.bz})\n`);
console.log('| 마을 | 사람 | 전사 자리(평시 식) ↔ 전사 | 무기 곳간 | 근접검 | 청동검 | 방어 | 청동전사 | 석검 | 나머지 | 안 쥔 검 | 그 가운데 청동 | 부은 청동 누계 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const o of out.filter(o=>o.bz>0||o.left>0||o.warr>0||+o.made>0)) console.log(`| ${o.n} | ${o.N} | ${o.tgt} ↔ ${o.warr} | ${o.wp} | ${o.sw} | ${o.bz} | ${o.def} | ${o.ch} | ${o.dg} | ${o.other} | ${o.left} | ${o.bzLeft} | ${o.made} |`);
console.log('');
