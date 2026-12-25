#!/usr/bin/env node
// T2392 표 — node tab92.js <철=run.json 또는 part-*.json> …
//   ① 철 × 마을 줄 ② 3분 넘게 이어 선 토막(같은 글 틀 · tab53 과 같은 자) ③ 칸 이름별 합 ④ 배고픔 고리 셈 ⑤ 갈 쪽을 못 대는 글
'use strict';
const fs = require('fs'), M = (s) => s == null ? '없음' : (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |'), head = (a) => { row(a); row(a.map(() => '---')); };
const G = process.argv.slice(2).flatMap((a) => { const i = a.indexOf('='), j = JSON.parse(fs.readFileSync(a.slice(i + 1))); return (j.guests || [j]).map((r) => [a.slice(0, i), r]); });
const inv = (o) => Object.entries(o || {}).map(([k, v]) => k + ' ' + v).join(' · ') || '빔';
const cut = (s, n) => (s || '').replace(/\|/g, '/').replace(/\n/g, ' ').slice(0, n);
const LONG = 180, FREEZE = 20;
// 화면 멎음 = 5초마다 적는 몸 줄(R.sick)이 20초 넘게 빈 자리 — 그 사이 판틀이 찌 · 가려내기를 기다린 것(그동안 몸 줄을 안 적는다)은 뺀다
const freezes = (r) => { const o = [], s = r.sick || []; for (let i = 1; i < s.length; i++) { const a = s[i - 1][0], b = s[i][0]; if (b - a > FREEZE && !(r.acts || []).some((x) => x.sec >= a - 4 && x.sec <= b + 1 && x.acts.some((t) => /낚시|가려내기/.test(t)))) o.push([a, b - a]); } return o; };
const segs = (r) => (r.segs || []).map((s, i, a) => Object.assign({}, s, { dur: s.dur != null ? s.dur : ((a[i + 1] || {}).start || s.start) - s.start }));
console.log('## ① 철 × 마을\n'); head(['철', '마을', '첫 먹기 분', '낮은 허기(언제)', '허기 0', '쓰러짐', '낮은 체력', '끝 허기', '움집 분', '낚음/던짐', '멎음(20초 넘음)', '3분 넘는 토막(합 분)', '쉬어 가기 합 분']);
for (const [n, r] of G) {
  if (r.err) { row([n, r.vname, cut(String(r.err), 200)]); continue; }
  const sk = (r.sick || []).filter((q) => q[1] && typeof q[1].hu === 'number'), lo = sk.reduce((a, q) => (!a || q[1].hu < a[1].hu ? q : a), null), fe = r.notices.find((x) => /먹었습니다/.test(x[1]));
  const S = segs(r), L = S.filter((s) => s.dur >= LONG), fz = freezes(r), F = r.fish || { casts: 0, bites: [] };
  row([n, r.vname, M(fe && fe[0]), lo ? `${lo[1].hu}(${M(lo[0])})` : '—', sk.some((q) => q[1].hu <= 0) ? '있음' : '없음', r.downs, Math.min(...sk.map((q) => q[1].hp)), r.end ? r.end.hunger : '—', M(r.ms['움집']),
    `${F.bites.filter((q) => String(q.res || '').startsWith('낚음')).length}/${F.casts}`, `${fz.length}${fz.length ? '(' + fz.map((f) => M(f[0]) + '분 ' + f[1] + '초').join(' · ') + ')' : ''}`, `${L.length}(${M(L.reduce((a, s) => a + s.dur, 0))})`, M(S.filter((s) => /^쉬어 가기|급한 일이 없/.test(s.item || '')).reduce((a, s) => a + s.dur, 0))]);
}
console.log('\n## ② 3분 넘게 이어 선 토막\n'); head(['철', '마을', '시작 분', '선 분', '허기', '칸', '칸 글', '가방']);
for (const [n, r] of G) for (const s of segs(r)) if (s.dur >= LONG) row([n, r.vname, M(s.start), M(s.dur), s.body.hunger, s.item, cut(s.guide, 230), inv(s.inv)]);
console.log('\n## ③ 칸 이름별 합 분(모든 판 · 1분 넘는 것)\n'); const T = {};
for (const [n, r] of G) for (const s of segs(r)) { const t = T[s.item] || (T[s.item] = { a: 0, g: {} }); t.a += s.dur; const k = n + ' ' + r.vname; t.g[k] = (t.g[k] || 0) + s.dur; }
head(['칸', '합 분', '어디서(분)']); for (const [k, t] of Object.entries(T).sort((a, b) => b[1].a - a[1].a)) if (t.a >= 60) row([k, M(t.a), Object.entries(t.g).sort((a, b) => b[1] - a[1]).filter((x) => x[1] >= 30).map(([a, b]) => a + ' ' + M(b)).join(' · ')]);
console.log('\n## ④ 배고픔 고리(낚기 · 굽기 · 받기 · 먹기 · 얻기)에 든 분 · 허기 셈\n');
//   깎임 = 5초마다 적은 허기가 내려간 몫의 합. 고리가 허기를 따라잡나를 본다
const LOOP = /낚기|굽|받기|받으러|물가로|먹을 것|먹기/;
head(['철', '마을', '고리 분', '먹은 번', '번 허기', '깎인 허기', '무엇을']);
for (const [n, r] of G) { const c = {}; let k = 0, h = 0, d = 0; for (const x of r.notices || []) { const m = /^(.+?)을\(를\) 먹었습니다\(허기 \+(\d+)/.exec(x[1]); if (m) { k++; h += +m[2]; const q = m[1] + ' +' + m[2]; c[q] = (c[q] || 0) + 1; } }
  const s = (r.sick || []).map((q) => q[1].hu); for (let i = 1; i < s.length; i++) if (s[i] < s[i - 1]) d += s[i - 1] - s[i];
  row([n, r.vname, M(segs(r).filter((x) => LOOP.test(x.item)).reduce((a, x) => a + x.dur, 0)), k, h, Math.round(d), Object.entries(c).map(([a, b]) => a + ' × ' + b).join(' · ')]); }
console.log('\n## ⑤ 갈 쪽을 못 대는 글에 선 분\n'); const N = {};
for (const [n, r] of G) for (const s of segs(r)) { const m = /조금 걸어 보십시오|찾으십시오|얻기 어렵습니다|보이지 않습니다|없습니다\. 다른 부탁/.exec(s.guide || ''); if (!m) continue; const w = (/(보이는 [^ ]+( [^ ]+)?|본 [^ ]+ 물|이 둘레에는 [^ ]+ [^ ]+)/.exec(s.guide) || [m[0]])[0], k = n + ' ' + r.vname, t = N[w] || (N[w] = { a: 0, g: {}, e: s.guide.slice(-150) }); t.a += s.dur; t.g[k] = (t.g[k] || 0) + s.dur; }
head(['무엇', '합 분', '어디서(분)', '글 끝']); for (const [k, t] of Object.entries(N).sort((a, b) => b[1].a - a[1].a)) row([k, M(t.a), Object.entries(t.g).sort((a, b) => b[1] - a[1]).map(([a, b]) => a + ' ' + M(b)).join(' · '), cut(t.e, 150)]);
