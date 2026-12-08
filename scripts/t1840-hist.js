// (@regress 없음 — 러너 밖 · T1840 기록 표: 체크포인트 world_meta t742['world.warStats'] 의 log(500줄 상한)에서 선포 ↔ 전투를 잇는다)
// node scripts/t1840-hist.js <warStats.json> → 마크다운 표(표준 출력)
'use strict';
const fs = require('fs');
const S = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); const st = S.stats || S;
let C = null; try { C = require('../server/calendar'); } catch (_) {}
const mon = (d) => C && C.ON ? C.dateOf(d).month : null;
const decl = [], bat = [];
for (const l of st.log) {
  let m = l.match(/^D(\d+) (\S+)→(\S+) 선전포고\[(\w+)·(\w+)\] 병력(\d+)\(전사(\d+)·승산(\d+)%·([^)]+)\)/);
  if (m) { decl.push({ d: +m[1], a: m[2], b: m[3], casus: m[4], mode: m[5], force: +m[6], war: +m[7], odds: +m[8], cap: m[9] }); continue; }
  m = l.match(/^D(\d+) 전투 (\S+) vs (\S+)\[(\w+)\] → (\S+) 사상 공(\d+)·방(\d+) \[전술 공(\d+)→(\d+) 방(\d+)→(\d+) (\d+)틱\](.*)$/);
  if (m) { const rest = m[13]; const lo = rest.match(/\+노획([\d.]+)/), cp = rest.match(/\+포로(\d+)명/); bat.push({ d: +m[1], a: m[2], b: m[3], casus: m[4], res: m[5], casA: +m[6], casB: +m[7], a0: +m[8], a1: +m[9], b0: +m[10], b1: +m[11], loot: lo ? +lo[1] : 0, cap: cp ? +cp[1] : 0 }); }
}
for (const b of bat) { const d = decl.filter(x => x.a === b.a && x.b === b.b && x.d <= b.d).pop(); b.decl = d || null; if (d) d.bat = b; }
const out = [];
out.push(`log ${st.log.length}줄 · ${st.log[0].slice(0, 5)} ~ ${st.log[st.log.length - 1].split(' ')[0]} · 선포 ${decl.length} · 전투 ${bat.length}`);
out.push('', '| 날(달) | 공 → 방 | 명분 | 읽은 승산 | 공 나감(전사) | 방 나옴 | 결과 | 공 사상 | 방 사상 | 공 남음 | 포로 | 노획 |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const b of bat) out.push(`| ${b.d}(${mon(b.d)}월) | ${b.a} → ${b.b} | ${b.casus} | ${b.decl ? b.decl.odds + '%' : '—'} | ${b.a0}${b.decl ? '(' + b.decl.war + ')' : ''} | ${b.b0} | ${b.res} | ${b.casA} | ${b.casB} | ${b.a1} | ${b.cap} | ${b.loot} |`);
const nd = decl.filter(x => !x.bat); if (nd.length) out.push('', '전투 없는 선포: ' + nd.map(x => `D${x.d} ${x.a}→${x.b}(${x.force})`).join(' · '));
const sum = (f) => bat.reduce((s, b) => s + f(b), 0);
const aw = bat.filter(b => b.res === '공격승').length;
out.push('', `합: 공승 ${aw} / 방승 ${bat.length - aw} · 공 나감 ${sum(b => b.a0)} · 공 사상 ${sum(b => b.casA)}(${(100 * sum(b => b.casA) / sum(b => b.a0)).toFixed(0)} %) · 방 나옴 ${sum(b => b.b0)} · 방 사상 ${sum(b => b.casB)} · 포로 ${sum(b => b.cap)} · 노획 ${sum(b => b.loot)}`);
out.push(`공 ÷ 방 머릿수(전투 시작): 가운데 ${(() => { const r = bat.map(b => b.a0 / Math.max(1, b.b0)).sort((x, y) => x - y); return r[r.length >> 1].toFixed(2); })()} · 44 나간 전투 ${bat.filter(b => b.a0 === 44).length}`);
const bym = {}; for (const x of decl) { const k = mon(x.d); bym[k] = (bym[k] || 0) + 1; }
out.push('선포 달별: ' + Object.keys(bym).sort((a, b) => a - b).map(k => `${k}월 ${bym[k]}`).join(' · '));
out.push('읽은 승산 분포: ' + decl.map(x => x.odds).sort((a, b) => a - b).join(' ') + ` · '목표달성' ${decl.filter(x => x.cap === '목표달성').length}/${decl.length}`);
console.log(out.join('\n'));
