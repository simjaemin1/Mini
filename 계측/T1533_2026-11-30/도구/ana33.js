'use strict';
// T1533 판 요약 — node ana33.js <runs 뿌리> [tag…] → 표(마크다운) · 줄 JSON(<뿌리>/../요약.json)
//   판마다 runs/<tag>/<tag>-<seed>.json.{t1460,t1496,t1533}.json 을 읽는다(관찰기 줄 · 읽기만).
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, 'runs'));
const tags = process.argv.slice(3).length ? process.argv.slice(3) : fs.readdirSync(ROOT).filter((t) => fs.statSync(path.join(ROOT, t)).isDirectory()).sort();
const r1 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 10) / 10, r2 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 100) / 100;
const med = (a) => { const s = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const out = [];
for (const tag of tags) {
  const dir = path.join(ROOT, tag); if (!fs.existsSync(dir)) continue;
  const base = fs.readdirSync(dir).find((f) => /\.json\.t1533\.json$/.test(f)); if (!base) { out.push({ tag, missing: true }); continue; }
  const stem = path.join(dir, base.replace(/\.t1533\.json$/, ''));
  const X = rd(stem + '.t1533.json'), Y = rd(stem + '.t1460.json'), Z = rd(stem + '.t1496.json');
  if (!X || !X.d || !X.d.length) { out.push({ tag, missing: true }); continue; }
  const C = {}; X.cols.forEach((k, i) => (C[k] = i));
  const d = X.d, last = d[d.length - 1], st = (X.t1533 && X.t1533.st) || {}, S = X.stats || {};
  const gangDays = d.filter((r) => r[C.gangs] > 0);
  const nAll = []; for (const g of X.gangs || []) nAll.push(g.nMax);
  const nDay = []; // 단-날 가운데는 단 줄의 처음 · 끝으로는 못 낸다 — 날마다 가운데(nMed) 의 가운데
  for (const r of gangDays) nDay.push(r[C.nMed]);
  let sent = 0, raided = 0;
  if (Y && Y.w && Y.wcols) { const i = Y.wcols.indexOf('sent'), j = Y.wcols.indexOf('raided'); for (const r of Y.w) { sent += +r[i] || 0; raided += +r[j] || 0; } }
  const cpu = (Z && Z.cpu) || []; const cs = cpu.filter((r) => r[0] >= 2);
  const yrs = last[C.day] / 365;
  const body = !!(X.env && X.env.T1331_BEAST_BODY === '1'), vH = last[C.vHunt], gH = last[C.gHunt], vK = body ? last[C.vKill] : null, gK = body ? last[C.gKill] : null;
  const tPile = (st.carryTool || 0) + (st.leftTool || 0) + (st.dustTool || 0);
  out.push({
    tag, days: last[C.day], pop: last[C.pop], empty: last[C.empty], alive: last[C.alive],
    lootTool: r1(st.lootTool), carryPct: tPile > 0 ? r1(100 * st.carryTool / tPile) : null, carryTool: r1(st.carryTool), leftTool: st.leftTool || 0, pickOther: st.pickOther || 0,
    toolDayPct: st.gangDays ? r1(100 * st.toolDays / st.gangDays) : null,
    feedGangs: (X.gangs || []).filter((g) => g.capMax > 0).length, capMax: (X.gangs || []).reduce((m, g) => Math.max(m, g.capMax || 0), 0), forestGangs: (X.gangs || []).filter((g) => g.forest > 0).length, gangsN: (X.gangs || []).length,
    move: X.t1469 ? (X.t1469.moved | 0) : 0, nMed: med(nDay), nMax: nAll.length ? Math.max(...nAll) : 0, starve: S.starve | 0,
    met: S.t1404 ? (S.t1404.met | 0) : null, raidPct: sent > 0 ? r2(100 * raided / sent) : null,
    here: last[C.here], away: last[C.away], awayPct: (last[C.here] + last[C.away]) > 0 ? r1(100 * last[C.away] / (last[C.here] + last[C.away])) : null,
    wanderPerYr: st.wanderN ? r1(st.wanderTool / yrs) : (st.wanderN === 0 ? 0 : null), wanderWorldPct: st.wanderN && st.wanderWorld ? r2(100 * st.wanderTool / (st.wanderWorld / st.wanderN)) : null, wanderN: st.wanderN || 0, wanderMed: st.wanderN ? r2(st.wanderMed / st.wanderN) : null,
    huntSharePct: vK != null ? ((vK + gK) > 0 ? r2(100 * gK / (vK + gK)) : null) : (vH > 0 ? r2(100 * gH / vH) : null), gHunt: vK != null ? gK : r1(gH), huntNoBand: st.huntNoBand || 0, hunterDays: st.hunterDays || 0,
    qMean: st.qDays ? r2(st.qSum / st.qDays) : null, raids: st.raids || 0, wear: r1(st.wear),
    secDay: cs.length ? r2(cs.reduce((a, r) => a + r[1], 0) / cs.length) : null,
  });
}
fs.writeFileSync(path.join(ROOT, '..', '요약.json'), JSON.stringify(out, null, 1));
const cols = ['tag', 'days', 'pop', 'empty', 'lootTool', 'carryPct', 'leftTool', 'pickOther', 'toolDayPct', 'feedGangs', 'capMax', 'forestGangs', 'gangsN', 'move', 'nMed', 'nMax', 'starve', 'met', 'raidPct', 'awayPct', 'wanderPerYr', 'wanderWorldPct', 'huntSharePct', 'qMean', 'secDay'];
console.log('| ' + cols.join(' | ') + ' |'); console.log('|' + cols.map(() => '---').join('|') + '|');
for (const o of out) console.log('| ' + cols.map((k) => (o[k] == null ? (o.missing && k !== 'tag' ? '—' : '—') : o[k])).join(' | ').replace(/^—/, o.tag) + ' |');
