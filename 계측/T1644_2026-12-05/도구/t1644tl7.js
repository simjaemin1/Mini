// @harness-only — T1644: tl_7 은 날 660 뒤 힙 한도 둘레에서 멎어(1 시간 넘게 덤프 0) 09:24Z 에 끊었다. 날 660 까지를 끔 판의 같은 날과 댄다. 판 출력만 읽음 · 제품 코드 0.
'use strict';
const fs = require('fs'), path = require('path');
const RUNS = process.argv[2], DAY = 660;
const L = (t, s, ext) => JSON.parse(fs.readFileSync(path.join(RUNS, t === 'tl_7' ? 'tl_7_660' : t, `${t}-${s}.json${ext}`), 'utf8'));
const cut = (o) => { const n = o.days.findIndex((d) => d > DAY); const k = n < 0 ? o.days.length : n; const tot = { bi: 0, fd: 0, nat: 0, frm: 0, war: 0 };
  for (const v of o.v) for (const f of Object.keys(tot)) tot[f] += v[f].slice(0, k).reduce((a, b) => a + b, 0);
  tot.raid = o.raid.filter((r) => r[0] <= DAY).length; tot.kill = o.kill.filter((r) => r[0] <= DAY).reduce((a, r) => a + r[2], 0);
  let loop = 0; const vs = new Set(); const km = [0, 0, 0];
  o.v.forEach((v, i) => { for (let d = 0; d < k; d++) if (v.frm[d] > 0) { let s = 0; for (let e = Math.max(0, d - 10); e <= Math.min(k - 1, d + 10); e++) s += v.bi[e]; if (s > 0) { loop++; vs.add(i); km[v.kmin[d]]++; } } });
  tot.loop = loop; tot.loopV = vs.size; tot.km = km; tot.pop = o.v.reduce((a, v) => a + v.pop[k - 1], 0); return tot; };
const pct = (a, b) => ((a - b) / b * 100).toFixed(1) + ' %';
const row = (t, s) => { const x = L(t, s, '.t1533.json'), o = L(t, s, '.t1644.json'); const r = x.d.find((q) => q[0] === DAY); const c = cut(o); c.dpop = r[1]; c.loot = r[x.cols.indexOf('loot')]; return c; };
const out = []; const band = {};
for (const s of [1020, 42]) { const o = row('off_' + s, s); band[s] = Math.max(...['cr_' + s, 'sh_' + s].map((t) => Math.abs((row(t, s).dpop - o.dpop) / o.dpop * 100))); }
const off = row('off_7', 7), tl = row('tl_7', 7);
out.push(`### 2b. 시드 7 tools — 날 ${DAY} 에서 끊음(끔 판 같은 날과 댐)`, '',
  `tl_7 은 날 660 덤프(08:23Z) 뒤 1 시간 넘게 덤프 · 로그가 없어(RSS 3.5 GB · 힙 4608 둘레 · CPU 105 %) 09:24Z 에 끊었다(rc 143). 같은 날 끝 인구 띠: 1020 ±${band[1020].toFixed(1)} % · 42 ±${band[42].toFixed(1)} %.`, '',
  '| 판 | 날 660 인구 | 끔비 | 띠 | 출생 | 굶음 | 늙음 | 식의 죽음 | 싸움 | 약탈 | 행상 피살 | 고리 마을-날(마을 · 자리/생산/땔감) |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [n, c] of [['끔', off], ['tools', tl]]) out.push(`| ${n} | ${c.dpop} | ${n === '끔' ? '—' : pct(c.dpop, off.dpop)} | ${n === '끔' ? '—' : '±' + Math.max(band[1020], band[42]).toFixed(1) + ' %(두 시드) → ' + (Math.abs((c.dpop - off.dpop) / off.dpop * 100) <= Math.max(band[1020], band[42]) ? '안' : '밖')} | ${c.bi} | ${c.fd} | ${c.nat} | ${c.frm} | ${c.war} | ${c.raid} | ${c.kill} | ${c.loop}(${c.loopV} · ${c.km.join('/')}) |`);
const md = path.join(__dirname, '..', '표_T1644.md'); let s = fs.readFileSync(md, 'utf8'); s = s.replace(/\n### 2b\.[\s\S]*?(?=\n## 3\.)/, ''); s = s.replace('\n## 3.', '\n' + out.join('\n') + '\n\n## 3.'); fs.writeFileSync(md, s);
console.log(out.slice(-2).join('\n'), '\nband660', band);
