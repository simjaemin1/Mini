// T2291 전수 훑기 — 서버(존 · central)를 띄우는 하네스의 시계 꼴 분류(글자 짐작 · 표는 파일로)
const fs=require('fs'),path=require('path');const R='/home/user/Mini',S=R+'/scripts';const CO=require(S+'/code-only.js');
const all=fs.readdirSync(S).filter(f=>/^(test|e2e)-.*\.js$/.test(f)&&!/zzold|harness-lint/.test(f));
const rows=[];
for(const f of all){const c=CO(fs.readFileSync(path.join(S,f),'utf8'));
 const zid=new Set();let m;const reId=/\b([A-Za-z_$][\w$]*)\s*=\s*[^;\n]*['"`](zone|central)\.js['"`]/g;while((m=reId.exec(c)))zid.add(m[1]);
 const sz=/\b(spawn|fork|execFile)\w*\([^;]*?['"`]zone\.js['"`]/.test(c)||[...zid].some(id=>new RegExp('\\b(spawn|fork)\\w*\\(\\s*process\\.execPath\\s*,\\s*\\[\\s*'+id.replace(/\$/g,'\\$')+'\\b').test(c));
 const sc=/\b(spawn|fork|execFile)\w*\([^;]*?['"`]central\.js['"`]/.test(c)||/fixture-boot|lib-box|t577-server-run|t1331-run|server-baseline-check/.test(c);
 if(!sz&&!sc)continue;
 const days=[];const reD=/VILLAGE_DAY_MS['"`]?\s*[:=]\s*([^,}\n;]+)/g;while((m=reD.exec(c)))days.push(m[1].trim().slice(0,40));
 const pin=(c.match(/lib-day-phase|lib-phase|phase-pin|lib-epoch-pin|E2E_NOW_SHIFT_MS|T745_VCLOCK|t745-vclock|--vclock/g)||[]);
 const wait731=/\b(st|state|S)\._t731\b/.test(c);
 const lit=days.join(' ');let dayMs=null;
 const num=(lit.match(/\d{3,}/g)||[]).map(Number);if(num.length)dayMs=Math.max(...num);
 let cls;
 if(pin.length)cls='박음';
 else if(/3600000|3600 \* 1000/.test(lit)||(dayMs&&dayMs>1440000))cls='멈춤(긴 하루 · 안 박음)';
 else if(wait731)cls='느려지기만(고요 기다림 · 창 ≤ 하루 28 %)';
 else cls='상관없음';
 rows.push({f,kind:sz?'존':'central/판 자',days:days.length?[...new Set(days)].join(' · '):'(기본 24분)',pin:[...new Set(pin)].join(' '),wait731,cls});}
const by={};for(const r of rows)(by[r.cls]=by[r.cls]||[]).push(r);
let out=`# T2291 전수 — 서버를 띄우는 하네스 ${rows.length}개의 시계 꼴\n\n`;
for(const k of Object.keys(by))out+=`- ${k}: ${by[k].length}\n`;
for(const k of Object.keys(by)){out+=`\n## ${k} (${by[k].length})\n| 하네스 | 띄움 | VILLAGE_DAY_MS | 박는 자 | _t731 기다림 |\n|---|---|---|---|---|\n`;
 for(const r of by[k])out+=`| ${r.f} | ${r.kind} | ${r.days.replace(/\|/g,'¦')} | ${r.pin||'—'} | ${r.wait731?'예':''} |\n`;}
fs.writeFileSync(process.argv[2]||'/dev/stdout',out);console.log(Object.entries(by).map(([k,v])=>k+' '+v.length).join(' / '));
