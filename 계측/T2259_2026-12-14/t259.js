// T2259 표 — 끔(T2248 판) ↔ 켬(T2259_SEED_ALL=1) 나란히. 두 판 표는 T2248 표 글(t248.js)이 만든다 — 여기서는 같은 줄 이름끼리 붙인다.
// node t259.js <끔 obs> <켬 obs> > 표_켬끔.md
const { execFileSync } = require('child_process'), path = require('path');
const T = path.join(__dirname, '../T2248_2026-12-14/t248.js');
const run = (d) => execFileSync(process.execPath, [T, d], { encoding: 'utf8', maxBuffer: 1 << 26 });
const off = run(process.argv[2]), on = run(process.argv[3]);
const rowsOf = (s) => { const m = new Map(); let sec = ''; for (const l of s.split('\n')) { if (l.startsWith('#')) sec = l.replace(/^#+\s*/, '').slice(0, 12); if (!l.startsWith('| ') || l.startsWith('| 줄') || l.startsWith('| 시간')) continue; const c = l.split('|').slice(1, -1).map((x) => x.trim()); m.set(sec + '|' + c[0], c.slice(1)); } return m; };
const lineOf = (s, re) => (s.split('\n').find((l) => re.test(l)) || '-');
const A = rowsOf(off), B = rowsOf(on);
const P = (s) => process.stdout.write(s + '\n');
P('# T2259 표 — 밭 세계 ㉣ 끔(T2248 판 · 종전 씨 목표) ↔ 켬(`T2259_SEED_ALL=1` · 남기는 씨 = 다음 철 고르기 몫 전부) · 같은 판틀(run48 · 1020 · 몸 무제한 · 가상 시계 · 100날 마디 · 날 500 에서 손으로 이어 띄움)');
P('\n## 가. 둘째 해(날 366 ~ 730) · 첫 해는 괄호');
P('| 줄 | 끔 | 켬 |'); P('|---|---|---|');
for (const [k, v] of A) { if (!k.startsWith('가. 첫 해 ↔ 둘')) continue; const w = B.get(k) || []; P(`| ${k.split('|')[1]} | ${v[1]}(${v[0]}) | ${w[1] || '-'}(${w[0] || '-'}) |`); }
P(`\n- 끔 ${lineOf(off, /^- 사람:/).slice(2)}`); P(`- 켬 ${lineOf(on, /^- 사람:/).slice(2)}`);
P(`- 끔 ${lineOf(off, /^- 판 끝/).slice(2)}`); P(`- 켬 ${lineOf(on, /^- 판 끝/).slice(2)}`);
P(`- 켬 ${lineOf(on, /굶어 죽음 난 마을-날/).slice(2)}`);
P('\n## 나. 둘째 해 심는 철(밭 4 ~ 7월) — 빈 칸-날 까닭');
P('| 줄 | 끔 | 켬 |'); P('|---|---|---|');
for (const [k, v] of A) { if (!k.startsWith('나. 둘째 해 심')) continue; const w = B.get(k) || []; P(`| ${k.split('|')[1]} | ${v[1]} | ${w[1] || '-'} |`); }
P('\n## 나-2. 심는 철 농부 몸 하루(h · 온 세계 둘째 해)');
P('| 줄 | 끔 | 켬 |'); P('|---|---|---|');
for (const [k, v] of A) { if (!k.startsWith('나-2. 심는 철')) continue; const w = B.get(k) || []; P(`| ${k.split('|')[1]} | ${v[1]} | ${w[1] || '-'} |`); }
P('\n---\n\n# 켬 판 표 전문(t248.js)\n'); P(on);
