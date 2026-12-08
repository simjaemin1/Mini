// (@regress 없음 — 러너 밖 · T1843 표: 켬 판의 풀린 몸 뒤따르기(`t1830-rel` `fol`) + 끔 판(T1840 FE)과 세계 줄 나란히)
// node scripts/t1843-table.js <켬 판 폴더> <끔 판 폴더> [vid→이름 json]
'use strict';
const fs = require('fs'), path = require('path');
const [ON, OFF, NM] = process.argv.slice(2); const names = NM ? JSON.parse(fs.readFileSync(NM, 'utf8')) : {};
const rd = (d, re) => fs.readdirSync(d).filter((f) => re.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')));
let fol = []; for (const j of rd(ON, /\.t1830rel\.json$/)) fol = fol.concat(j.fol || []);
const L = [], med = (a) => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : null;
L.push('| 풀린 날 | 마을 | 풀린 몸 | 다친 몸 | 다친 HP÷최대 가운데 · 가장 낮음 | 요양에 든 몸 | 가득까지 날(가운데 · 가장 김) | 일 몫 잃음(사람·날) | 7날 안 죽음(포로 · 떠남 빼고) |', '|---|---|---|---|---|---|---|---|---|');
const g = {}; for (const r of fol) { const k = r.d0 + '/' + r.vid; (g[k] = g[k] || []).push(r); }
const T = { n: 0, hurt: 0, rest: 0, loss: 0, dead7: 0, full: [], why: {} };
for (const k of Object.keys(g)) { const a = g[k], h = a.filter((r) => r.hp0 < r.mx); let rest = 0, loss = 0, dead7 = 0; const full = [];
  for (const r of a) { if (r.days.some((x) => x[2])) rest++; loss += r.days.reduce((s, x) => s + (1 - x[3]), 0);
    if (r.end && r.end.why === 'gone' && r.end.day - r.d0 <= 7) { const died = !/^(cap|captive|bandit|desert|move|expedition|road)$/.test(r.end.k); if (died) dead7++; T.why[r.end.k] = (T.why[r.end.k] || 0) + 1; }
    if (r.hp0 < r.mx) { const i = r.days.findIndex((x) => x[1] >= r.mx); if (i >= 0) full.push(r.days[i][0] - r.d0); } }
  const hr = h.map((r) => r.hp0 / r.mx);
  L.push(`| ${a[0].d0} | ${names[a[0].vid] || a[0].vid} | ${a.length} | ${h.length} | ${hr.length ? med(hr).toFixed(2) + ' · ' + Math.min(...hr).toFixed(2) : '—'} | ${rest} | ${full.length ? med(full) + ' · ' + Math.max(...full) : '—'} | ${loss.toFixed(1)} | ${dead7} |`);
  T.n += a.length; T.hurt += h.length; T.rest += rest; T.loss += loss; T.dead7 += dead7; T.full.push(...full); }
L.push(`| 합 | | ${T.n} | ${T.hurt}(${(100 * T.hurt / Math.max(1, T.n)).toFixed(0)} %) | | ${T.rest} | ${T.full.length ? med(T.full) + ' · ' + Math.max(...T.full) : '—'} | ${T.loss.toFixed(1)} | ${T.dead7}${Object.keys(T.why).length ? ' · 7날 안 나감 갈래 ' + JSON.stringify(T.why) : ''} |`);
// 세계 줄 — 날 줄 "마을 econ day N: 인구 X" · fd-deaths 누계 · "⚔️ 전쟁 day N" · 마디 초(.out)
function world(d) { const o = {}; for (const f of fs.readdirSync(d).filter((f) => /^seg-\d+\.log$/.test(f)).sort()) for (const l of fs.readFileSync(path.join(d, f), 'utf8').split('\n')) {
    let m = l.match(/마을 econ day (\d+): 인구 (\d+)/); if (m) (o[m[1]] = o[m[1]] || {}).pop = +m[2];
    m = l.match(/전쟁 day (\d+): 선포 (\d+)\[[^\]]*\] 전투 (\d+)\(공승(\d+)\/방승(\d+)\) 사상 (\d+)/); if (m) Object.assign(o[m[1]] = o[m[1]] || {}, { decl: +m[2], bat: +m[3], cas: +m[6] }); }
  for (const f of fs.readdirSync(d).filter((f) => /fd-deaths\.json$/.test(f))) for (const [day, c] of JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')).rows) if (o[day]) o[day].fd = c;
  let secs = null; try { const t = fs.readFileSync(d + '.out', 'utf8'); secs = [...t.matchAll(/마디 (\d+) → (\d+) · (\d+)초/g)].map((m) => [+m[1], +m[2], +m[3]]); } catch (_) {}
  return { o, secs }; }
const A = world(ON), B = world(OFF);
L.push('', '| 날 | 인구 끔 ↔ 켬 | 굶어 죽음 누계 끔 ↔ 켬 | 선포 · 전투 · 사상 끔 ↔ 켬 |', '|---|---|---|---|');
for (const d of [1140, 1150, 1160, 1170, 1180, 1190]) { const x = B.o[d] || {}, y = A.o[d] || {}; L.push(`| ${d} | ${x.pop} ↔ ${y.pop} | ${x.fd ?? '—'} ↔ ${y.fd ?? '—'} | ${x.decl}·${x.bat}·${x.cas} ↔ ${y.decl}·${y.bat}·${y.cas} |`); }
const pick = (x) => x ? [x.pop, x.decl, x.bat, x.cas].join(',') : '';
const firstDiff = Object.keys(A.o).map(Number).sort((a, b) => a - b).find((d) => A.o[d].pop != null && pick(A.o[d]) !== pick(B.o[d]));
L.push('', `첫 갈린 날(날 줄): ${firstDiff ?? '없음'} · 마디 초 끔 ${JSON.stringify(B.secs)} · 켬 ${JSON.stringify(A.secs)}`);
console.log(L.join('\n'));
