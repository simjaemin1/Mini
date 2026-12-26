#!/usr/bin/env node
// T2405 표 — node tab05.js [--steps] <이름=run.json 또는 part-*.json> …
//   ① 묶음 분(칸 글로 가름 · 서로 안 겹침) ② 같은 60분을 손으로 가름(걷기 · 손일 · 선 시간) ③ 집까지 문(부탁 채움 · 가입 · 집터 · 움집) ④ 먹을 것 셈 ⑤ 광석 셈 ⑥ --steps = 걸음표
'use strict';
const fs = require('fs'), M = (s) => s == null ? '없음' : (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |'), head = (a) => { row(a); row(a.map(() => '---')); };
const argv = process.argv.slice(2), STEPS = argv.includes('--steps');
const G = argv.filter((a) => a !== '--steps').flatMap((a) => { const i = a.indexOf('='), j = JSON.parse(fs.readFileSync(a.slice(i + 1))); return (j.guests || [j]).map((r) => [a.slice(0, i) + ' ' + r.vname, r]); });
const inv = (o) => Object.entries(o || {}).map(([k, v]) => k + ' ' + v).join(' · ') || '빔';
const segs = (r) => (r.segs || []).map((s, i, a) => Object.assign({}, s, { dur: s.dur != null ? s.dur : ((a[i + 1] || {}).start || s.start) - s.start }));
const KS = ['먹을 것', '물', '부탁 · 광석 캐기', '부탁 · 연장(도끼 · 괭이 · 곡괭이)', '부탁 · 그 밖', '터 · 움집', '집 뒤 일', '쉬어 가기', '들어가기 · 가입 · 그 밖'];
function kind(s, hut) {
  const i = s.item || '', g = s.guide || '';
  if (/목이 마릅니다/.test(g) || /^물 (찾기|마시기)/.test(i)) return 1;
  if (/배가 고픕니다/.test(g) || /낚기|굽|받기$|받으러|물가로|먹을 것|먹기/.test(i)) return 0;
  if (/쉬어 가기/.test(i)) return 7;
  if (/터를 잡으려면|간이 움집|집터|빈터|사유지|터파기/.test(i + g) && !(hut != null && s.start >= hut)) return 5;
  if (hut != null && s.start >= hut) return 6;
  if (/부탁입니다|부탁을 채울/.test(g)) return /(광석|원석|곡괭이)/.test(g) ? (/(광석|원석).*(구해 오기|내기)/.test(i) ? 2 : 3) : 4;
  return 8;
}
console.log('## ① 묶음(분 · 칸이 시킨 일)\n'); head(['손님', ...KS, '합']);
for (const [n, r] of G) { const t = KS.map(() => 0); for (const s of segs(r)) t[kind(s, r.ms['움집'])] += s.dur; row([n, ...t.map(M), M(t.reduce((a, b) => a + b, 0))]); }
//   손 — 판틀이 적은 행동 줄 하나가 다음 줄까지 이어진 것으로 센다. 굽는 중 · 60초 기다림 · 행동 없이 15초 넘은 몫 = 선 시간
console.log('\n## ② 손(분 · 같은 60분) — 괄호 = 그 묶음 안의 걷기\n'); head(['손님', '걷기', '손일', '선 시간', '걷기 가운데 먹을 것 · 물 · 부탁 · 터']);
for (const [n, r] of G) {
  const S = segs(r), end = S.length ? S[S.length - 1].start + S[S.length - 1].dur : 0, A = r.acts || [], c = [0, 0, 0], w = KS.map(() => 0); let j = 0;
  for (let i = 0; i < A.length; i++) {
    const a = A[i].sec, b = i + 1 < A.length ? A[i + 1].sec : end; while (j + 1 < S.length && S[j + 1].start <= a) j++;
    const x = A[i].acts.join(' '), walk = /걸음|^길 답|걷기|땅 밖/.test(x), fish = /낚시|가려내기/.test(x), wait = /60초/.test(x) || /굽는 중/.test((S[j] || {}).item || ''), cap = fish ? 60 : 15, d = b - a, on = Math.min(d, cap);
    if (wait) c[2] += d; else { c[walk ? 0 : 1] += on; c[2] += d - on; if (walk && S[j]) w[kind(S[j], r.ms['움집'])] += on; }
  }
  if (A.length) c[2] += A[0].sec; row([n, ...c.map(M), `${M(w[0])} · ${M(w[1])} · ${M(w[2] + w[3] + w[4])} · ${M(w[5])}`]);
}
console.log('\n## ③ 집까지 문(분)\n'); head(['손님', '첫 먹기', '첫 부탁 채움', '가입', '집터', '터파기', '움집', '첫 부탁', '끝 가방', '모자란 것(글)']);
for (const [n, r] of G) { const m = r.ms, q = segs(r).find((s) => /부탁입니다/.test(s.guide || '')), lack = segs(r).filter((s) => /있어야 합니다|모자랍니다/.test(s.guide || '')).pop(), e = r.end || r.now || {};
  row([n, ...['먹기', '부탁 채움', '가입', '집터', '움집터', '움집'].map((k) => M(m[k])), q ? /부탁입니다\. (.+?)구해/.exec(q.guide)?.[1] || q.item : '—', inv(e.inv), m['움집'] != null ? '지음' : (lack ? `${M(lack.start)}분 ` + (/[^.]*있어야 합니다\.[^.]*\./.exec(lack.guide) || [lack.guide])[0].trim().slice(0, 130) : '—')]); }
console.log('\n## ④ 먹을 것 셈\n'); head(['손님', '낮은 허기(언제)', '끝 허기', '먹은 번', '번 허기', '깎인 허기', '1분에 깎임', '허기 하나 버는 분', '1단계 넘게 배고픈 분', '낚음/던짐', '무엇을']);
for (const [n, r] of G) { const c = {}; let k = 0, h = 0, d = 0, hg = 0; for (const x of r.notices || []) { const m = /^(.+?)을\(를\) 먹었습니다\(허기 \+(\d+)/.exec(x[1]); if (m) { k++; h += +m[2]; const q = m[1] + ' +' + m[2]; c[q] = (c[q] || 0) + 1; } }
  const s = (r.sick || []).filter((q) => q[1] && typeof q[1].hu === 'number'); for (let i = 1; i < s.length; i++) { if (s[i][1].hu < s[i - 1][1].hu) d += s[i - 1][1].hu - s[i][1].hu; if (/hunger/.test(s[i][1].m)) hg += s[i][0] - s[i - 1][0]; }
  const lo = s.reduce((a, q) => (!a || q[1].hu < a[1].hu ? q : a), null), T = s.length ? s[s.length - 1][0] / 60 : 1, f = segs(r).filter((x) => kind(x, r.ms['움집']) === 0).reduce((a, x) => a + x.dur, 0) / 60, F = r.fish || { casts: 0, bites: [] };
  row([n, lo ? `${lo[1].hu}(${M(lo[0])})` : '—', (r.end || r.now || {}).hunger, k, h, d.toFixed(0), (d / T).toFixed(2), h ? (f / h).toFixed(2) : '—', M(hg), `${F.bites.filter((q) => String(q.res || '').startsWith('낚음')).length}/${F.casts}`, Object.entries(c).map(([a, b]) => a + ' × ' + b).join(' · ')]); }
console.log('\n## ⑤ 광석 셈\n'); head(['손님', '캔 덩이', '가려낸 것(가방에 새로 든 ore·원석)', '곡괭이 만든 번', '도끼 · 괭이 만든 번', '광석 알림(가운데 셋)']);
for (const [n, r] of G) { const g = r.gain || {}, N = (r.notices || []).map((x) => x[1]), cr = (re) => (r.acts || []).filter((a) => a.acts.some((x) => re.test(x))).length, o = N.filter((x) => /⛏|광석|원석|덩이|폐석|곡괭이/.test(x)), u = {}; for (const x of o) { const k = x.replace(/[\d.]+/g, '#').slice(0, 60); u[k] = (u[k] || 0) + 1; }
  row([n, g.ore_chunk || 0, Object.entries(g).filter(([k]) => /ore_(?!chunk)|_ore|gold|silver|copper|tin|lead|obsid/.test(k)).map((x) => x.join(' ')).join(' · ') || '0', cr(/제작 곡괭이/), cr(/제작 조잡/), Object.entries(u).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, b]) => a.replace(/\|/g, '/') + ' ×' + b).join(' / ')]); }
if (STEPS) for (const [n, r] of G) {
  console.log(`\n## ⑥ 걸음표 — ${n}\n`); head(['시작 분', '선 분', '묶음', '칸', '허기', '목마름', '가방', '글']); const L = [];
  for (const s of segs(r)) { const k = kind(s, r.ms['움집']), p = L[L.length - 1]; if (p && p.k === k && s.start - p.t < 240) { p.d += s.dur; if (!p.i.includes(s.item)) p.i.push(s.item); p.g = s.guide; p.inv = s.inv; } else L.push({ t: s.start, d: s.dur, k, i: [s.item], b: s.body, g: s.guide, inv: s.inv }); }
  for (const p of L) row([M(p.t), M(p.d), KS[p.k], p.i.slice(0, 4).join(', ') + (p.i.length > 4 ? ` 외 ${p.i.length - 4}` : ''), p.b.hunger, p.b.thirst, inv(p.inv), (p.g || '').replace(/\|/g, '/').replace(/\n/g, ' ').slice(0, 120)]);
}
