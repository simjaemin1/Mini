'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert'),out=__dirname,root=path.resolve(out,'../..');
const read=f=>JSON.parse(fs.readFileSync(path.join(out,f))),s=read('60-summary.json');
assert.strictEqual(s.days,60);assert.strictEqual(s.actualChildCap,'unset (Infinity)');assert(!s.countErrors.warm.length&&!s.countErrors.cold.length&&!s.allRawSideDifferences.length&&!s.economicDifferentDays.length&&s.endRunHashSame);
const trials=read('slicer-summary.json');assert.strictEqual(trials.length,3);
for(const t of trials){assert([0,1].includes(t.rc));assert(t.rc===0||t.failures.length>0);assert(t.failures.every(f=>f.includes('⑥ 전제 — 자가 믿을 만하다')||f.includes('⑩ ★쉼표 조각 최대 ≤ 되돌림 한 마을 생활층 최대')));}
const sources=read('postfix60-warm.done').sources;
for(const [file,sha]of Object.entries(sources))assert.strictEqual(crypto.createHash('sha256').update(fs.readFileSync(root+'/'+file)).digest('hex'),sha,file+' unchanged');
for(const label of ['postfix60-warm','postfix60-cold','slicer1','slicer2','slicer3']){const d=read(label+'.done');assert(d.sourcesUnchanged&&!d.childrenAfterCleanup.length);assert.strictEqual(JSON.stringify(d.sources),JSON.stringify(sources));}
assert(fs.readFileSync(out+'/old-red.log','utf8').includes('# 합: 빨강 1 · 크래시 0 · 초록 0 · 모름 0'));
assert(fs.readFileSync(out+'/lint-final.log','utf8').includes('PASS 102 · FAIL 0'));
assert(fs.readFileSync(out+'/ci-list-final.log','utf8').includes('16 통과 / 0 실패'));
assert(fs.readFileSync(out+'/focused.done','utf8').includes('6/6'));
const ready={sources,sixtyDayCountErrors:0,sixtyDayFullFieldErrors:0,sixtyDayEconomicErrors:0,slicerTrialsCompleted:3,slicerTrialsPassed:trials.filter(t=>t.rc===0).length,slicerFailuresRetained:trials.filter(t=>t.rc!==0),meaning:'Correctness prerequisites passed. Timing failures remain referrals; no test criteria changed. Exactly one final 400-day correctness run remains.'};
fs.writeFileSync(out+'/ready-for-final400.json',JSON.stringify(ready,null,2)+'\n');console.log('Ready for sole final400; timing failures remain explicitly unresolved.');
