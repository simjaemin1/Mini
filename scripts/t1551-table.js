#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · 판 도구 · T1551)
// scripts/t1551-table.js — 끔 · 켬 두 판의 원자료(`$RAW/raw/<tag>/`)에서 재현 표를 낸다 [T1551]
//   쓰는 법: node scripts/t1551-table.js --off /var/tmp/t1551/raw/r31f-off --on /var/tmp/t1551/raw/r31f-on --md 계측/T1551_2026-12-01/table.md --json 계측/T1551_2026-12-01/table.json
//   표: ① 첫 도적 하루(단 서는 날) 마감 초 · 그날 가장 긴 틱 · 길이 다 서기까지 날 ② 날마다 도적 하루 ms · 가장 긴 틱 ms · 기다리는 쌍 · 길목 표 쌍 수 ③ 날마다 길목 표가 끔과 얼마나 다른가(같은 쌍 · 끔만 · 켬만 · 단이 다른 쌍)
const fs = require('fs');
const arg = (k) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const rd = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } };
function load(dir) {
  const pairs = rd(dir + '/pairs.jsonl').filter((r) => r.day != null);
  const longs = rd(dir + '/p-hanbando.long.jsonl').filter((x) => x.ms != null && x.k !== 'G');
  const ear = rd(dir + '/ear.bandit.jsonl').filter((r) => r.k === 'day');
  let zl = ''; try { zl = fs.existsSync(dir + '/zlog-zone.txt') ? fs.readFileSync(dir + '/zlog-zone.txt', 'utf8') : require('zlib').gunzipSync(fs.readFileSync(dir + '/zlog-zone.txt.gz')).toString(); } catch (e) { /* */ }
  const meta = (() => { try { return JSON.parse(fs.readFileSync(dir + '/meta.json', 'utf8')); } catch (e) { return {}; } })();
  const byDay = new Map();
  for (const r of pairs) byDay.set(r.day, r);
  const earBy = new Map(ear.map((r) => [r.day, r]));
  const longBy = new Map();
  for (const x of longs) { const a = longBy.get(x.d) || []; a.push(x); longBy.set(x.d, a); }
  const doneLine = zl.split('\n').find((l) => /기다리던 쌍 다 섬/.test(l));
  const doneDay = doneLine ? +(/day (\d+)/.exec(doneLine) || [])[1] : null;
  const first = pairs.length ? pairs[0].day : null;
  return { pairs, byDay, earBy, longBy, doneDay, first, meta, days: pairs.map((r) => r.day) };
}
const off = load(arg('off')), on = load(arg('on'));
const r1 = (x) => Math.round(x * 10) / 10;
const maxLong = (L, d) => { const a = (L.longBy.get(d) || []).slice().sort((x, y) => y.ms - x.ms)[0]; return a ? { ms: r1(a.ms), o: a.o } : { ms: 0, o: '-' }; };
const tabOf = (r) => { const m = new Map(); for (const [k, g] of (r && r.pairs) || []) m.set(k, g); return m; };
const days = off.days.filter((d) => on.byDay.has(d));
const rows = [];
for (const d of days) {
  const a = off.byDay.get(d), b = on.byDay.get(d), ta = tabOf(a), tb = tabOf(b);
  let same = 0, offOnly = 0, onOnly = 0, diff = 0;
  for (const [k, g] of ta) { if (!tb.has(k)) offOnly++; else if (JSON.stringify(g) === JSON.stringify(tb.get(k))) same++; else diff++; }
  for (const k of tb.keys()) if (!ta.has(k)) onOnly++;
  rows.push({ day: d, offMs: r1(a.wallMs), onMs: r1(b.wallMs), offTick: maxLong(off, d), onTick: maxLong(on, d), offTab: ta.size, onTab: tb.size, onPend: (b.pend || []).length, same, offOnly, onOnly, diff });
}
const first = off.first;
const o1 = off.byDay.get(first), n1 = on.byDay.get(first);
const sum = {
  firstDay: first, offCloseS: o1 ? r1(o1.wallMs / 1000) : null, onCloseS: n1 ? r1(n1.wallMs / 1000 * 1) : null, onCloseMs: n1 ? r1(n1.wallMs) : null,
  offTickMs: maxLong(off, first).ms, onTickMs: maxLong(on, first).ms, offTickOwner: maxLong(off, first).o, onTickOwner: maxLong(on, first).o,
  onMaxTickAfter: Math.max(0, ...days.map((d) => maxLong(on, d).ms)), offMaxTickAfter: Math.max(0, ...days.filter((d) => d !== first).map((d) => maxLong(off, d).ms)),
  onMaxTickAfterExFirst: Math.max(0, ...days.filter((d) => d !== first).map((d) => maxLong(on, d).ms)),
  onDoneDay: on.doneDay, daysToFull: on.doneDay != null && first != null ? on.doneDay - first : null,
  onMaxBanditMs: Math.max(0, ...on.pairs.map((r) => r.wallMs)), offMaxBanditMs: Math.max(0, ...off.pairs.map((r) => r.wallMs)),
  nDays: days.length, pend0: n1 ? (n1.pend || []).length : null,
  offFinalTab: rows.length ? rows[rows.length - 1].offTab : 0, onFinalTab: rows.length ? rows[rows.length - 1].onTab : 0,
};
fs.writeFileSync(arg('json') || '/dev/null', JSON.stringify({ sum, rows }, null, 1));
let md = `# T1551 재현 표 — 울타리 낀 세계 · 단 서는 날 (끔 = \`T1551_PAIR_SLICE=0\` · 켬 = \`=1\`)\n\n`;
md += `| 항목 | 끔 | 켬 |\n|---|---|---|\n`;
md += `| 단 서는 날(도적 하루 ${first}) 마감 \`close:bandit\` | ${sum.offCloseS} 초 | ${sum.onCloseMs} ms |\n`;
md += `| 그날 가장 긴 틱(33 ms 넘은 일 가운데) | ${sum.offTickMs} ms (${sum.offTickOwner}) | ${sum.onTickMs} ms (${sum.onTickOwner}) |\n`;
md += `| 첫 날 뒤 가장 긴 틱 | ${sum.offMaxTickAfter} ms | ${sum.onMaxTickAfterExFirst} ms |\n`;
md += `| 도적 하루 가장 긴 ms(전 기간) | ${sum.offMaxBanditMs} | ${sum.onMaxBanditMs} |\n`;
md += `| 길이 다 서기까지 | 그날 마감에서 다 섬(동기) | ${sum.daysToFull == null ? '다 안 섬(판 끝까지)' : sum.daysToFull + '날 (날 ' + sum.onDoneDay + ')'} · 첫 날 기다린 쌍 ${sum.pend0} |\n\n`;
md += `## 날마다\n\n| 날 | 도적 하루 끔 ms | 켬 ms | 가장 긴 틱 끔 | 켬 | 표 끔(쌍) | 표 켬(쌍) | 켬 기다림 | 같은 쌍 | 끔만 | 켬만 | 단 다른 쌍 |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
for (const r of rows) md += `| ${r.day} | ${r.offMs} | ${r.onMs} | ${r.offTick.ms} | ${r.onTick.ms} | ${r.offTab} | ${r.onTab} | ${r.onPend} | ${r.same} | ${r.offOnly} | ${r.onOnly} | ${r.diff} |\n`;
fs.writeFileSync(arg('md') || '/dev/null', md);
console.log(JSON.stringify(sum));
