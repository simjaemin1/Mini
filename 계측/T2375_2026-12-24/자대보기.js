// 저장한 원자료에 하네스의 자를 그대로 댄다
const fs=require('fs');let s=fs.readFileSync('/home/user/Mini/scripts/test-tick-slicer.js','utf8');
const a=s.indexOf('const med = (a)'),b=s.indexOf('// ── 한 팔: 부팅');
let R='';const lifeOut=(l)=>`/root/w/out/${R}/slicer-${l}-life.jsonl`;
eval(s.slice(a,b).replace(/^const /gm,'var '));
for(const r of process.argv.slice(2)){R=r;const L=['base','head','base2','aa','day0'].map(lifeRead),W=lifeRead('life0');const j=lifeJudge(L,W,L);
const x=lifeRead('again');const jb=x.m.size?lifeJudge(L,W,[x]):null;
console.log(r,j.ok?'초록':'빨강',fmtLife(j),jb?'| 미끼 '+(!jb.a.ok&&!jb.b.ok?'빨강':'★못 잡음')+' '+fmtLife(jb):'')}
