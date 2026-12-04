'use strict';
// T1602 7-가 — 셋째 꼴 400날 probe 줄에서 "어느 마을 · 어느 날" 표. 사용: node mk_where.js <pr400.json>
const fs=require('fs'); const p=JSON.parse(fs.readFileSync(process.argv[2]));
const by={}; for(const r of p.rows)(by[r.v]=by[r.v]||[]).push(r);
const st={}; for(const [n,d,j,c] of p.starve)(st[n]=st[n]||[]).push(d);
const f1=x=>x==null?'–':(+x).toFixed(1);
const out=[]; const P=s=>out.push(s);
const names=Object.keys(st).sort((a,b)=>st[b].length-st[a].length); const top=names.slice(0,12);
const emp=n=>{const R=by[n]; if(!R)return '–'; const z=R.find(r=>r.N===0); return z?`소멸 ${z.day}날`:'살아 끝';};
P('(a) 굶음 훅 마을별(전체 '+p.starve.length+' · 마을 '+names.length+' · probe 훅 = starve_t1197Kill·famine_oldest·starve_fdDebt 합 · fdDeadTot 476 과 센 길이가 다르다)');
P('| 마을 | 훅 합 | 0–199날 | 200–399날 | 첫날 | 끝날 | 소멸 |'); P('|---|---|---|---|---|---|---|');
for(const n of top){const a=st[n]; P(`| ${n} | ${a.length} | ${a.filter(d=>d<200).length} | ${a.filter(d=>d>=200).length} | ${Math.min(...a)} | ${Math.max(...a)} | ${emp(n)} |`);}
const empties=Object.keys(by).filter(n=>by[n].some(r=>r.N===0)).map(n=>n+' '+by[n].find(r=>r.N===0).day+'날'); P('\n빈 마을(probe 줄 N=0 첫날): '+empties.join(' · '));
P('\n(b) 상위 마을 날별 — N · 농/채/어/사 · 곳간(fe 먹을 것 환산) · h(피커가 마지막으로 부른 때)');
P('| 마을 | 150날 | 220날 | 300날 |'); P('|---|---|---|---|');
const cell=(n,d)=>{const r=(by[n]||[]).find(r=>r.day===d); if(!r)return '–'; return `N${r.N} ${r.c.farmer}/${r.c.forager}/${r.c.fisher}/${r.c.hunter} · ${f1(r.fe)} · h ${r.rkh==null?'–':f1(r.rkh)}`;};
for(const n of top) P(`| ${n} | ${cell(n,150)} | ${cell(n,220)} | ${cell(n,300)} |`);
P('\n(c) 농촌10 농부(probe 줄 c.farmer)'); const r10=by['농촌10']||[]; for(const d of [160,161,162,163,164,165,166]){const r=r10.find(r=>r.day===d); P(`- ${d}날: ${r?`N${r.N} 농부 ${r.c.farmer} 채집 ${r.c.forager}`:'–'}`);}
P('- 농촌10 굶음 훅: '+(st['농촌10']?st['농촌10'].length+'건 · 첫 '+Math.min(...st['농촌10'])+' · 끝 '+Math.max(...st['농촌10']):'0건')+' · '+emp('농촌10'));
P('\n굶는 넷(농촌13 농촌4 농촌18 광산7) 220날 — 농/채/어/사 · 곳간 · 굶음 훅 누적(400날)');
P('| 마을 | N | 농부 | 채집 | 어부 | 사냥 | 곳간 | 굶음 훅 | 소멸 |'); P('|---|---|---|---|---|---|---|---|---|');
for(const n of ['농촌13','농촌4','농촌18','광산7']){const r=(by[n]||[]).find(r=>r.day===220); P(`| ${n} | ${r?r.N:'–'} | ${r?r.c.farmer:'–'} | ${r?r.c.forager:'–'} | ${r?r.c.fisher:'–'} | ${r?r.c.hunter:'–'} | ${r?f1(r.fe):'–'} | ${(st[n]||[]).length} | ${emp(n)} |`);}
const bk=Array(14).fill(0); for(const [n,d] of p.starve) bk[Math.floor(d/30)]++;
P('\n(d) 30날 칸별 굶음 훅 합(0–29, 30–59, …, 390–399): '+bk.map((x,i)=>`${i*30}:${x}`).join(' · '));
P('   (probe 훅은 famine_oldest 계열 포함 — 합 '+p.starve.length+')');
// 상위 마을 평균 직업(굶는 마을 대 나머지, 150~399, 마을 날 평균)
const avg=(ns)=>{const s={farmer:0,forager:0,fisher:0,hunter:0,N:0,n:0};for(const m of ns)for(const r of by[m]||[]){if(r.day<150)continue;for(const j of ['farmer','forager','fisher','hunter'])s[j]+=r.c[j];s.N+=r.N;s.n++;}return s;};
const sa=avg(top), oa=avg(Object.keys(by).filter(n=>!top.includes(n)));
const sh=s=>['farmer','forager','fisher','hunter'].map(j=>(100*s[j]/s.N).toFixed(1)+'%').join('/');
P('\n직업 몫(150~399날 마을·날 합 기준 농/채/어/사 ÷ 인구): 굶음 상위12 '+sh(sa)+' · 나머지 '+sh(oa));
console.log(out.join('\n'));
