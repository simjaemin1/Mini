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
const R = {};
for (const tag of process.argv.slice(2)) {
  const A = JSON.parse(fs.readFileSync(`/home/user/t2246-rc/sh/${tag}/blocks-attr.json`, 'utf8')).blocks;
  const bot = JSON.parse(fs.readFileSync(`/home/user/t2246-rc/sh/${tag}/bot.json`, 'utf8'));
  const L = JSON.parse(fs.readFileSync(`/home/user/t2246-rc/sh/${tag}/days.jsonl`, 'utf8').split('\n')[0]).listen;
  const wAbs = bot.t0 + bot.welcome * 1000;
  const days = fs.readFileSync(`/home/user/t2246-rc/sh/${tag}/days.jsonl`, 'utf8').trim().split('\n').map(JSON.parse).filter((x) => x.from != null).map((x) => x.abs);
  const play = A.filter((b) => b.abs > wAbs + 3000), boot = A.filter((b) => b.abs <= wAbs + 3000);
  const by = {}; for (const b of play) { const c = cat(b); by[c] = by[c] || { n: 0, ms: 0, max: 0 }; by[c].n++; by[c].ms += b.ms; by[c].max = Math.max(by[c].max, b.ms); }
  const cnt = (a, x) => a.filter((b) => b.ms > x).length;
  R[tag] = { play, by, boot: { n: boot.length, max: Math.max(0, ...boot.map((b) => b.ms)) }, n50: play.length, n100: cnt(play, 100), n500: cnt(play, 500), n1000: cnt(play, 1000), playMin: +((bot.stopAbs - wAbs) / 60000).toFixed(1), closes: days.map((d) => +((d - L) / 1000).toFixed(0)), L };
  console.log(`\n== ${tag} · 놀이 ${R[tag].playMin}분 · 날 마감(listen 뒤 초) ${R[tag].closes.join(', ')} · 50ms 넘음 ${R[tag].n50} · 100 ${R[tag].n100} · 500 ${R[tag].n500} · 1초 ${R[tag].n1000} · 입장 앞(부팅) ${boot.length}개 최대 ${R[tag].boot.max}`);
  for (const [c, v] of Object.entries(by).sort((a, b) => b[1].ms - a[1].ms)) console.log(`  ${c}: ${v.n}개 · 합 ${v.ms} ms · 최대 ${v.max}`);
  const near = (b) => { let best = null; for (const d of days) { const s = (b.abs - d) / 1000; if (s > -30 && (best == null || Math.abs(s) < Math.abs(best))) best = s; } return best == null ? '' : `마감 ${best >= 0 ? '+' : ''}${best.toFixed(1)}초`; };
  for (const b of [...play].sort((a, b) => b.ms - a.ms).slice(0, 8)) console.log(`   ${b.ms} ms @${(b.t / 1000).toFixed(1)}s ${near(b)} · ${sig(b)} · self ${b.self.slice(0, 2).map((x) => x[0] + ' ' + x[1]).join(' ; ')}`);
}
const tags = Object.keys(R); if (tags.length === 2) {
  const S = (t) => { const m = new Map(); for (const b of R[t].play) { const k = sig(b); const e = m.get(k) || { n: 0, max: 0, ms: 0 }; e.n++; e.max = Math.max(e.max, b.ms); e.ms += b.ms; m.set(k, e); } return m; };
  const a = S(tags[0]), b = S(tags[1]);
  console.log('\n== 두 판 다 난 덩이(같은 갈래 · 같은 끝 두 함수) — 최대 ms 순');
  const both = [...a.keys()].filter((k) => b.has(k)).map((k) => [k, a.get(k), b.get(k)]).sort((x, y) => Math.min(y[1].max, y[2].max) - Math.min(x[1].max, x[2].max));
  for (const [k, x, y] of both.slice(0, 15)) console.log(`  ${x.max} / ${y.max} ms (${x.n} / ${y.n}개) · ${k}`);
  console.log('== 한 판에만');
  for (const [t, m, o] of [[tags[0], a, b], [tags[1], b, a]]) for (const [k, x] of m) if (!o.has(k) && x.max > 100) console.log(`  ${t}만 ${x.max} ms (${x.n}개) · ${k}`);
}
