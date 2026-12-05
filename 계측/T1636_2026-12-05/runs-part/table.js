'use strict';
// 사용: node table.js runs/<태그>.json[.gz]  → 표(마크다운) — 몸-날 시간 쪼개기 · 하루 한도 · 존 밭 두 번 거둠
const fs = require('fs'), zlib = require('zlib');
const f = process.argv[2]; let raw = fs.readFileSync(f); if (/\.gz$/.test(f)) raw = zlib.gunzipSync(raw);
const r = JSON.parse(raw.toString());
const ci = r.capInfo || {}, per = ci.per, dayMs = r.dayMsSeen || ci.dayMs;
const out = []; const P = (s) => out.push(s);
P(`판 ${r.arm} · 시드 ${r.seed} · 날 ${r.day0}~${r.lastDay} · 하루 ${dayMs} ms · err ${r.err}`);
P(`한도 정보: tasksPerFarmerDay ${ci.tpd} × ${ci.taskSec} = per ${per} 게임분(${(per/60).toFixed(2)} h) · T1221 ${ci.L} · 낮 몫 ${ci.dayR} (${(ci.dayR*24).toFixed(1)} h) · 출근 창 ${ci.farmWR}`);
const rows = [];   // 몸-날
const _a = process.argv.slice(3).map(Number), D0 = _a[0] || -1e9, D1 = _a[1] || 1e9;
for (const pid in r.bd) for (const d in r.bd[pid]) if (+d >= D0 && +d <= D1) rows.push([pid, +d, ...r.bd[pid][d]]);
// 열: 0 pid 1 day 2 field 3 walk 4 rest 5 other 6 tot 7 wk 8 nAct 9 clear 10 px 11 moved
const full = rows.filter((x) => x[6] >= 1200);   // 표본 분 합 ≥ 20 h 인 날(하루 거의 전부 관찰)
const avg = (a, i) => a.reduce((s, x) => s + x[i], 0) / (a.reduce((t, x) => t + x[6], 0) / 1440 || 1);   // 하루(24 h = 1,440 분 표본)당 평균 — 날 경계가 econ 틱 · 표본 걸음이라 하루 표본이 24 h 에서 흔들려, 표본 합으로 24 h 로 맞춘다
P(`몸-날 ${rows.length} · 거의 온종일 관찰(표본 ≥ 20 h) ${full.length} · 몸 ${new Set(rows.map((x) => x[0])).size}`);
const h = (m) => (m / 60);
const cols = [['밭 위(걷기 뺀)', 2], ['걷기(px÷빠르기)', 3], ['쉼·잠(취침·휴식)', 4], ['그 밖(집 · 길 · 마당)', 5], ['표본 합', 6], ['일 분 합(_t1212Note)', 7], ['  그중 개간', 9], ['일 라벨(칸에 머문 일 시간)', 12]];
P('\n| 한 농부-날 평균 | h/날 | h/해(×365) |\n|---|---:|---:|');
for (const [n, i] of cols) P(`| ${n} | ${h(avg(full, i)).toFixed(2)} | ${(h(avg(full, i)) * 365).toFixed(0)} |`);
const wkNoClear = full.reduce((s, x) => s + x[7] - x[9], 0) / (full.reduce((t, x) => t + x[6], 0) / 1440 || 1);
P(`| 일 분(개간 뺀 밭일) | ${h(wkNoClear).toFixed(2)} | ${(h(wkNoClear) * 365).toFixed(0)} |`);
P(`| 일 건수/날 | ${avg(full, 8).toFixed(1)} | ${(avg(full, 8) * 365).toFixed(0)} 건/해 |`);
P(`| 걸은 거리 px/날 | ${avg(full, 10).toFixed(0)} | |`);
P(`(표본 합 평균 ${(full.reduce((t, x) => t + x[6], 0) / (full.length || 1) / 60).toFixed(2)} h/날 → 24 h 로 맞춤)`);
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const wkh = full.map((x) => h(x[7]) * 1440 / x[6]);
P(`\n일 시간(h/날) 분포: p10 ${q(wkh, .1).toFixed(2)} · p50 ${q(wkh, .5).toFixed(2)} · p90 ${q(wkh, .9).toFixed(2)} · max ${Math.max(...wkh).toFixed(2)}`);
const dl = ci.dayR * 24;
P(`한도 \`per\`(${(per/60).toFixed(2)} h) 이상 일한 몸-날: ${rows.filter((x) => x[7] >= per).length} / ${rows.length} (${(100 * rows.filter((x) => x[7] >= per).length / (rows.length || 1)).toFixed(1)} %)`);
const lab24 = full.map((x) => h(x[12]) * 1440 / x[6]);
P(`일 라벨 시간(칸에 머문 일 · 하루 24 h 로 맞춤) 분포: p50 ${q(lab24, .5).toFixed(2)} · p90 ${q(lab24, .9).toFixed(2)} · max ${Math.max(...lab24).toFixed(2)} · 한도 이상 ${lab24.filter((v) => v >= per / 60).length} / ${lab24.length} 날`);
P(`낮 길이(${dl.toFixed(1)} h) 이상 일한 몸-날: ${rows.filter((x) => h(x[7]) >= dl).length} / ${rows.length}`);
P(`일 분이 0 인 몸-날(그 날 일 안 함): ${rows.filter((x) => x[7] <= 0).length}`);
// 농부-해(300날 넘게 일한 몸) 합
const byPid = {}; for (const x of rows) (byPid[x[0]] = byPid[x[0]] || []).push(x);
const yrs = Object.values(byPid).filter((a) => a.length >= 300).map((a) => { const n = a.length; const tt = a.reduce((t, x) => t + x[6], 0) / 1440, k = 365 / tt; const s = (i) => h(a.reduce((t, x) => t + x[i], 0)) * k; return { n, field: s(2), walk: s(3), rest: s(4), other: s(5), wk: s(7), clear: s(9), acts: a.reduce((t, x) => t + x[8], 0) * k, lab: s(12) }; });
P(`\n농부-해(몸 ${yrs.length}명 · ≥300 몸-날 · ×365/산 날): ` + (yrs.length ? ['field', 'walk', 'rest', 'other', 'wk', 'clear', 'lab', 'acts'].map((k) => `${k} ${(yrs.reduce((s, y) => s + y[k], 0) / yrs.length).toFixed(0)}`).join(' · ') : '없음'));
P('\n일 건수 · 분(noteLab):'); let tm = 0, tn = 0;
for (const k in r.noteLab) { const o = r.noteLab[k]; tm += o.min; tn += o.n; P(`- ${k}: ${o.n} 건 · ${(o.min / 60).toFixed(0)} h · 건당 ${(o.min / o.n).toFixed(2)} 분`); }
P(`- 합 ${tn} 건 · ${(tm / 60).toFixed(0)} h`);
P('\n라벨 표본(분 → h):'); P(Object.entries(r.labTot).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / 60).toFixed(0)}`).join(' · '));
P(`밭 위 표본 합 ${(r.fieldTot / 60).toFixed(0)} h`);
// 존 밭
const zf = r.zf || { ev: [], census: {} };
P(`\n## 존 NPC 밭 — 수확 ${zf.ev.length} 건`);
P('센서스: ' + JSON.stringify(zf.census));
const cell = {};
for (const e of zf.ev) { const k = e[0] + '|' + e[5]; (cell[k] = cell[k] || []).push(e); }
const multi = Object.entries(cell).filter(([, a]) => a.length > 1);
const cells = new Set(zf.ev.map((e) => e[0]));
P(`거둔 칸 ${cells.size} · 칸-해 ${Object.keys(cell).length} · 한 칸-해에 2번 이상: ${multi.length} · 한 칸-해 최대 ${Math.max(0, ...Object.values(cell).map((a) => a.length))}`);
for (const [k, a] of multi.slice(0, 8)) P(`  - ${k}: ` + a.map((e) => `날${e[2]}(${e[3]} · 심음 ${e[4]})`).join(', '));
console.log(out.join('\n'));
