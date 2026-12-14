// node summ.js r1 r2 → 표 1(갈래별) · 두 판 다 난 덩이
const fs = require('fs');
const cat = (b) => { const top = (b.paths[0] || [''])[0]; const p = top + ' ' + b.incl.slice(0, 12).map((x) => x[0]).join(' ');
  if (/_warSnap|saveVillagesAndMeta|_vilRowSave|serializeEcon|t1005Save/.test(p)) return '저장(원자 저장)';
  if (/villages\.js:15422\b|dayRoads/.test(top)) return '날 마감 · 길 하루(roads)';
  if (/villages\.js:15421\b/.test(top)) return '날 마감 · econ 머리(econ:head)';
  if (/villages\.js:1545[45]\b/.test(top)) return '날 마감 · econ 캐러밴(econ:caravan)';
  if (/villages\.js:15423\b|dayBandits/.test(top)) return '날 마감 · 도적 하루';
  if (/_routeWarm|getRouteResumable|_routeResume|_t1440|clearRoute/.test(top)) return '교역로(다시 셈 · 걸음 길)';
  if (/tickCaravanBodies/.test(top)) return '캐러밴 몸(걷기 · 길 다시 찾기)';
  if (/_drainTickJobs|_dayEdge|_t731Tick/.test(top)) return '날 마감 · 그 밖 하루 조각';
  if (/_acceptConnection|sendWelcome|httpStartInfo|activateChunk|updateActiveChunks/.test(top)) return '접속 · 청크';
  if (/npc|Npc|villager|_lifeDaily|tickVillage/.test(top)) return '마을 몸';
  if (b.gc > (b.n - b.idle) * 0.5) return 'GC';
  return '그 밖';
};
const sig = (b) => { const busy = b.n - b.idle; const deep = b.incl.filter((x) => x[1] >= busy * 0.5).pop(); return cat(b) + ' | ' + (deep ? deep[0] : '-'); };

const tags = process.argv.slice(2); const rows = new Map(); const tot = {};
for (const tag of tags) {
  const A = JSON.parse(fs.readFileSync(`/home/user/t2246-rc/sh/${tag}/blocks-attr.json`, 'utf8')).blocks;
  const bot = JSON.parse(fs.readFileSync(`/home/user/t2246-rc/sh/${tag}/bot.json`, 'utf8'));
  const wAbs = bot.t0 + bot.welcome * 1000; const play = A.filter((b) => b.abs > wAbs + 3000); tot[tag] = play.length;
  for (const b of play) { const c = cat(b), busy = b.n - b.idle, deep = b.incl.filter((x) => x[1] >= busy * 0.5).pop(); const k = c;
    const e = rows.get(k) || { n: {}, ms: 0, max: 0, fn: new Map() }; e.n[tag] = (e.n[tag] || 0) + 1; e.ms += b.ms; e.max = Math.max(e.max, b.ms); const f = deep ? deep[0] : '-'; e.fn.set(f, (e.fn.get(f) || 0) + 1); rows.set(k, e); } }
console.log('| 갈래 | ' + tags.join(' | ') + ' | 합 ms | 가장 긴 | 함수(덩이 수 많은 셋) |'); console.log('|' + '---|'.repeat(tags.length + 4));
for (const [k, e] of [...rows].sort((a, b) => b[1].ms - a[1].ms)) console.log(`| ${k} | ${tags.map((t) => e.n[t] || 0).join(' | ')} | ${e.ms} | ${e.max} | ${[...e.fn].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([f, n]) => '`' + f + '` ' + n).join(' · ')} |`);
console.log(`| 합(50 ms 넘음) | ${tags.map((t) => tot[t]).join(' | ')} | | | |`);
