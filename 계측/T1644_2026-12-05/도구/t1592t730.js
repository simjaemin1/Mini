// @harness-only — T1592 730날 표 기계(판 출력만 읽음 · 세계 0). node t1592t730.js <판 뿌리> → 표_730.md · 판/*.gz
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const D = __dirname, RUNS = process.argv[2], OUTD = path.join(D, '..');
const L = JSON.parse(fs.readFileSync(path.join(D, 'list730.json'), 'utf8'));
const NM = { off: '끔', sc: 'scale', dr: 'drifter', sd: 'scale,drifter' };
const f0 = (x) => x == null ? '—' : Math.round(x).toLocaleString('en-US'), f1 = (x) => x == null ? '—' : (Math.round(x * 10) / 10).toString();
const pc = (a, b) => (a == null || !b) ? '—' : ((a / b - 1) * 100 >= 0 ? '+' : '') + ((a / b - 1) * 100).toFixed(1) + ' %';
const R = {};
fs.mkdirSync(path.join(OUTD, '판'), { recursive: true });
for (const r of L) {
  const dir = path.join(RUNS, r.tag), J = path.join(dir, `${r.tag}-${r.seed}.json`), X = J + '.t1533.json';
  if (!fs.existsSync(J) || !fs.existsSync(X)) continue;
  const j = JSON.parse(fs.readFileSync(J, 'utf8')), x = JSON.parse(fs.readFileSync(X, 'utf8'));
  for (const f of [J, X]) fs.writeFileSync(path.join(OUTD, '판', path.basename(f) + '.gz'), zlib.gzipSync(fs.readFileSync(f)));
  const c = x.cols, ix = (k) => c.indexOf(k), d = x.d, last = d[d.length - 1], at = (day) => d.find((row) => row[0] >= day);
  const tools = d.map((row) => +row[ix('tools')] || 0), s = x.stats || {}, gm = Math.max(...d.map((row) => row[ix('gangs')]));
  R[r.tag] = { r, days: last[0], pop365: (at(365) || [])[1], pop: last[1], emptyEnd: last[ix('empty')], emptyMax: Math.max(...d.map((row) => row[ix('empty')])),
    loot: s.loot, lootAmt: s.lootAmt, dead: j.deadTot, bStarve: s.starve, bSupDead: s.supDead, disband: s.disband, gMax: gm, gForm: s.denForm,
    toolEnd: tools[tools.length - 1], toolMax: Math.max(...tools), here: last[ix('here')], away: last[ix('away')], dissolved: j.dissolved };
}
let o = `# T1592 730날 표 — 몸 세계(T1331_BEAST_BODY=1) + 도적 묶음 넷 + T1460_DEN_LAND · T1533 자(chain.js · sbc) · 손잡이 T1533_LOOT_TOOLS\n\n`;
o += `출처: 판 \`.json\`(deadTot · dissolved) · \`.json.t1533.json\`(d 날 줄 · stats). 도적 쪽 죽음 = stats.starve(굶어 죽음) + stats.supDead · 해산은 disband(죽음 아님).\n\n`;
o += `| 시드 | 판 | 날 | 인구 365날 | 인구 730날 | 끔비 | 약탈 | 빼앗은 무게 | 죽음(마을 deadTot) | 도적 죽음(굶음/sup) · 해산 | 빈 마을(끝/최대) · 사라진 마을 | 단 수(최대 동시/생긴) | 도적 도구(끝/최대) | here/away |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
for (const s of [1020, 7, 42]) for (const k of ['off', 'sc', 'dr', 'sd']) {
  const a = R[`${k}_${s}`], b = R[`off_${s}`]; if (!a) { o += `| ${s} | ${NM[k]} | 아직 | | | | | | | | | | | |\n`; continue; }
  o += `| ${s} | ${NM[k]} | ${a.days} | ${f0(a.pop365)} | ${f0(a.pop)} | ${k === 'off' ? '—' : pc(a.pop, b && b.pop)} | ${a.loot} | ${f0(a.lootAmt)} | ${a.dead} | ${a.bStarve}/${a.bSupDead} · ${a.disband} | ${a.emptyEnd}/${a.emptyMax} · ${a.dissolved} | ${a.gMax}/${a.gForm} | ${f1(a.toolEnd)}/${f1(a.toolMax)} | ${a.here}/${a.away} |\n`;
}
fs.writeFileSync(path.join(OUTD, '표_730.md'), o);
console.log(Object.keys(R).length + ' 판');
