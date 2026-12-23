#!/usr/bin/env node
// T2343 표 — node tab43.js <이름=run.json> …  (첫 먹기 · 허기 0 · 목마름 0 · 쓰러짐 · 짐 · 낚시 · 이정표 · 5분 넘게 머문 칸)
'use strict';
const fs = require('fs'), M = (s) => s == null ? '없음' : (s / 60).toFixed(1);
const G = process.argv.slice(2).flatMap((a) => { const [n, p] = a.split('='); const o = JSON.parse(fs.readFileSync(p)); return (o.guests || [o]).map((r) => [n, r]); });
const row = (a) => console.log('| ' + a.join(' | ') + ' |'), head = (a) => { row(a); row(a.map(() => '---')); };
const dig = (t) => String(t || '').replace(/[0-9]+(\.[0-9]+)?/g, '#');
const first = (r, k) => { const x = (r.sick || []).find((q) => q[1] && typeof q[1][k] === 'number' && q[1][k] <= 0); return M(x && x[0]); };
const mins = (r, k) => Math.min(...(r.sick || []).map((q) => q[1] && q[1][k]).filter((v) => typeof v === 'number'));
const mz = (r, k) => ((r.sick || []).filter((q) => q[1] && typeof q[1][k] === 'number' && q[1][k] <= 0).length * 5 / 60).toFixed(1);
console.log('## 몸\n'); head(['판', '마을', '첫 물 분', '첫 먹기 분', '첫 먹은 것', '첫 허기 0 분(0 인 채 분)', '첫 목마름 0 분(0 인 채 분)', '낮은 허기 · 목마름', '낮은 체력', '쓰러짐', '끝 허기 · 목마름 · 체력', '끝 짐 · 큰 짐 kg']);
for (const [n, r] of G) { if (r.err) { row([n, r.vname, '오류 ' + r.err.slice(0, 90)]); continue; }
  const e = r.end || r.now, sk = r.sick || [], kg = sk.map((q) => q[1] && q[1].kg).filter((v) => v != null), fe = r.notices.find((x) => /먹었습니다/.test(x[1]));
  row([n, r.vname, M(r.ms['물']), M(r.ms['먹기']), fe ? `${M(fe[0])} ${fe[1].slice(0, 30)}` : '—', `${first(r, 'hu')} (${mz(r, 'hu')})`, `${first(r, 'th')} (${mz(r, 'th')})`, `${mins(r, 'hu')} · ${mins(r, 'th')}`, mins(r, 'hp'), r.downs, `${e.hunger} · ${e.thirst} · ${e.hp}`, `${kg[kg.length - 1]} · ${Math.max(...kg)}`]); }
console.log('\n## 먹은 것\n'); head(['판', '마을', '먹은 것(번) · 분']);
for (const [n, r] of G) { const c = {}; for (const [s, t] of r.notices || []) if (/먹었습니다/.test(t)) { const k = t.replace(/[을를] .*/, '').slice(0, 24); (c[k] = c[k] || []).push(M(s)); } row([n, r.vname, Object.entries(c).map(([k, v]) => `${k} ${v.length}번(${v.join(' · ')})`).join(' / ') || '—']); }
console.log('\n## 낚시\n'); head(['판', '마을', '던짐', '묾', '낚음', '놓침', '빈바늘', '문 것의 낚음 %', '첫 던짐 분', '문→보임 가운데값 ms']);
for (const [n, r] of G) { const f = r.fish || { bites: [] }, b = f.bites, k = (x) => b.filter((q) => (q.res || '').startsWith(x)).length, s = b.map((q) => q.seen).filter((v) => v != null).sort((x, y) => x - y); row([n, r.vname, f.casts, b.length, k('낚음'), k('놓침'), k('빈바늘'), b.length ? Math.round(100 * k('낚음') / b.length) : '—', M((r.casts || [[null]])[0][0]), s[s.length >> 1]]); }
console.log('\n## 이정표(분)\n'); head(['판', '마을', '이정표']);
for (const [n, r] of G) row([n, r.vname, Object.entries(r.ms).sort((a, b) => a[1] - b[1]).map(([k, v]) => `${k} ${M(v)}`).join(' · ')]);
console.log('\n## 한 칸에 5분 넘게(이어 머문 것 · 같은 칸 이름에 되돌아온 합)\n'); head(['판', '마을', '꼴', '분', '부터', '칸', '글']);
for (const [n, r] of G) { const S = r.segs || [];
  for (const s of S) if (s.dur >= 300) row([n, r.vname, '이어', M(s.dur), M(s.start), s.item, dig(s.guide).slice(0, 260)]);
  const T = {}; for (const s of S) { const t = T[s.item] = T[s.item] || { d: 0, n: 0, a: s.start, g: {} }; t.d += s.dur || 0; t.n++; const k = dig(s.guide); t.g[k] = (t.g[k] || 0) + (s.dur || 0); }
  for (const [k, t] of Object.entries(T).sort((a, b) => b[1].d - a[1].d)) if (t.d >= 300) { const g = Object.entries(t.g).sort((a, b) => b[1] - a[1])[0]; row([n, r.vname, `합 ${t.n}번`, M(t.d), M(t.a), k, `${M(g[1])}분: ${g[0].slice(0, 260)}`]); } }
