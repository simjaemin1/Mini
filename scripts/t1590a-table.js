#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1590 계측) 쓰는 법: node scripts/t1590a-table.js <offDir> <onDir>  → 계측/T1590_2026-12-03/a-table.{json,md}
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const rd = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) { return []; } };
const arms = [['off', process.argv[2]], ['on', process.argv[3]]], R = {};
for (const [name, D] of arms) {
  const P = path.join(D, 'p-hanbando');
  const L = rd(P + '.long.jsonl').filter((o) => o.k === 'L'), rr = rd(P + '.roads.jsonl');
  const reb = rr.filter((e) => /_t688Rebuild/.test(e.n)), roll = rr.filter((e) => /_dayRoll/.test(e.n));
  const cellsOf = {}; for (const e of roll) if (e.x) cellsOf[e.x.day] = e.x.cells;
  const days = reb.map((e) => { const l = (e.x && e.x.last) || {}; return { day: l.t, ms: e.ms, lowN: l.lowN, relN: l.relN, onUnpavedMs: l.onUnpavedMs, dueN: l.dueN, paved: e.x && e.x.paved, coarse: e.x && e.x.coarse, lvl: e.x && e.x.lvl, sched: e.x && e.x.sched, cells: cellsOf[l.t] }; });
  const cells = roll.map((e) => ({ day: e.x && e.x.day, cells: e.x && e.x.cells }));
  const big = reb.slice().sort((a, b) => b.ms - a.ms)[0] || null;
  const jumpW = big ? big.w : null;
  // 경계 둘레(앞 2틱 ~ 뒤 20 s) 의 긴 틱 전부
  const near = jumpW == null ? [] : L.filter((o) => o.w >= jumpW - 3000 && o.w <= jumpW + 20000).map((o) => ({ dw: o.w - jumpW, ms: o.ms, o: o.o, d: o.d, sec: o.sec || null, jobs: o.jobs || null }));
  const top = L.slice().sort((a, b) => b.ms - a.ms).slice(0, 8).map((o) => ({ ms: o.ms, o: o.o, d: o.d, sec: o.sec || null, jobs: o.jobs || null }));
  let meta = {}; try { meta = JSON.parse(fs.readFileSync(path.join(D, 'meta.json'), 'utf8')); } catch (e) {}
  let t566 = ''; try { const z = path.join(D, 'zlog-zone.txt'); const txt = fs.existsSync(z) ? fs.readFileSync(z, 'utf8') : zlib.gunzipSync(fs.readFileSync(z + '.gz')).toString(); t566 = (txt.match(/.*꺼진 사이 풀린 길.*/g) || []).join(' | ').slice(0, 400); } catch (e) {}
  R[name] = { dir: D, days: meta.days, err: meta.err || null, rebuildBig: big && { ms: big.ms, x: big.x }, nearBoundaryLongTicks: near, top, perDay: days, cells, t566Flush: t566 };
}
const a = R.off.perDay, b = R.on.perDay, cmp = { sameLen: a.length === b.length, firstDiff: null, nDiff: 0, maxDiffPaved: 0 };
for (let i = 0; i < Math.min(a.length, b.length); i++) {
  const x = a[i], y = b[i];
  if (x.day !== y.day || x.paved !== y.paved || x.coarse !== y.coarse || x.lvl !== y.lvl || x.sched !== y.sched || x.cells !== y.cells || x.lowN !== y.lowN) { cmp.nDiff++; if (!cmp.firstDiff) cmp.firstDiff = { i, off: x, on: y }; cmp.maxDiffPaved = Math.max(cmp.maxDiffPaved, Math.abs((x.paved || 0) - (y.paved || 0))); }
}
R.cmp = cmp;
const dir = '계측/T1590_2026-12-03'; fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'a-table.json'), JSON.stringify(R, null, 1));
const L = [];
for (const n of ['off', 'on']) { const r = R[n]; L.push(`## 팔 ${n} (T696_ROAD_TAIL=${n === 'off' ? 0 : 1}) · 도적 하루 ${r.days} · err ${r.err}`, `- 길 하루 경계 큰 틱 \`_rebuildCoarseInc\`: ${r.rebuildBig ? r.rebuildBig.ms + ' ms ' + JSON.stringify(r.rebuildBig.x) : '-'}`, `- 풀림 줄 로그: ${r.t566Flush || '-'}`, '- 경계 둘레 긴 틱(≥33ms · dw=경계로부터 ms):'); for (const o of r.nearBoundaryLongTicks) L.push(`  - dw ${o.dw} · ${o.ms} ms · ${o.o} · 날 ${o.d} · ${o.jobs ? o.jobs.map((j) => j[0] + ' ' + j[1]).join(', ') : '-'}`); L.push('- 판 전체 상위:', ...r.top.map((o) => `  - ${o.ms} ms · ${o.o} · 날 ${o.d}`), ''); }
L.push('## 날별 길 상태 (날 | off 풀릴칸lowN/paved/coarse/lvl/sched/cells | on 같은 순)');
for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] || {}, y = b[i] || {}; L.push(`${x.day ?? y.day} | ${x.lowN}/${x.paved}/${x.coarse}/${x.lvl}/${x.sched}/${x.cells} (${x.ms}ms) | ${y.lowN}/${y.paved}/${y.coarse}/${y.lvl}/${y.sched}/${y.cells} (${y.ms}ms)${(JSON.stringify([x.lowN,x.paved,x.coarse,x.lvl,x.sched,x.cells]) !== JSON.stringify([y.lowN,y.paved,y.coarse,y.lvl,y.sched,y.cells])) ? ' ★다름' : ''}`); }
L.push('', '## 비교', '```', JSON.stringify(cmp), '```');
fs.writeFileSync(path.join(dir, 'a-table.md'), L.join('\n') + '\n');
console.log(JSON.stringify(cmp), a.length, b.length);
