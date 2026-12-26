#!/usr/bin/env node
// T2409 — node tab09.js <철>=<앞 run.json>,<뒤 판 폴더> … : ① T2392 와 나란히 ② 집터 문(언제 · 어느 문 · 안 열린 손님의 채운 수 ÷ 셋) ③ 받은 광석
//   묶음 가름은 T2405 tab05.js 의 글자 규칙 그대로(파일을 불러 함수만 꺼냄 — 사본 0). 집터 문은 lotwatch.js 가 5초마다 적은 온보딩 장부(lot.jsonl).
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'T2405_2026-12-26', 'tab05.js'), 'utf8');
const { kind, segs } = new Function(src.match(/const segs = .*\n/)[0] + src.match(/const KS = .*\n/)[0] + src.match(/function kind[\s\S]*?\n}\n/)[0] + 'return { kind, segs };')();
const M = (s) => s == null ? '없음' : (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |'), head = (a) => { row(a); row(a.map(() => '---')); };
const VID = { 임업1: 10, 어촌1: 5, 광산4: 4 }, G = [];
for (const a of process.argv.slice(2)) {
  const [s, p] = a.split('='), [o, d] = p.split(','), rd = (f) => JSON.parse(fs.readFileSync(f)).guests;
  const now = fs.existsSync(d + '/run.json') && fs.existsSync(d + '/done') ? rd(d + '/run.json') : fs.readdirSync(d).filter((f) => /^part-/.test(f)).map((f) => JSON.parse(fs.readFileSync(d + '/' + f)));
  const lot = fs.existsSync(d + '/lot.jsonl') ? fs.readFileSync(d + '/lot.jsonl', 'utf8').trim().split('\n').map((x) => JSON.parse(x)) : [];
  for (const q of rd(o)) G.push([s, q.vname, q, now.find((r) => r && r.vname === q.vname), lot.filter((x) => x.v === VID[q.vname])]);
}
const sum = (r) => {
  const t = Array(9).fill(0); for (const s of segs(r)) t[kind(s, r.ms['움집'])] += s.dur;
  const k = (r.sick || []).filter((q) => q[1] && typeof q[1].hu === 'number'), lo = k.reduce((a, q) => !a || q[1].hu < a[1].hu ? q : a, null);
  let fz = 0; for (let i = 1; i < k.length; i++) { const a = k[i - 1][0], b = k[i][0]; if (b - a > 20 && !(r.acts || []).some((x) => x.sec >= a - 4 && x.sec <= b + 1 && x.acts.some((y) => /낚시|가려내기/.test(y)))) fz++; }
  const fe = r.notices.find((x) => /먹었습니다/.test(x[1])), L = segs(r).filter((s) => s.dur >= 180);
  const ore = Object.entries(r.gain || {}).filter(([x]) => /ore_(?!chunk)|_ore|gold|silver|copper|tin|lead|obsid/.test(x));
  return { food: t[0], water: t[1], house: t[5], req: t[2] + t[3] + t[4], after: t[6], rest: t[7], etc: t[8], lo, fz, fe: fe && fe[0], hut: r.ms['움집'], end: (r.end || r.now || {}).hunger, downs: r.downs, ore: ore.map((x) => x.join(' ')).join(' · ') || '0', chunk: (r.gain || {}).ore_chunk || 0, long: L.length, longT: L.reduce((a, s) => a + s.dur, 0) };
};
const two = (a, b, f) => `${f(a)} → ${b ? f(b) : '—'}`;
console.log('## ① 앞(T2392) → 뒤(T2409)\n');
head(['철', '마을', '먹을 것', '물', '터 · 움집', '부탁', '집 뒤 일', '쉬어 가기', '그 밖', '3분 넘는 토막 합', '첫 먹기', '낮은 허기', '끝 허기', '움집', '쓰러짐', '화면 멎음']);
const tot = {}; let h0 = 0, h1 = 0;
for (const [s, v, o, n] of G) { const a = sum(o), b = n && sum(n); if (a.hut != null) h0++; if (b && b.hut != null) h1++;
  for (const k of ['food', 'water', 'house', 'req', 'after', 'rest', 'etc', 'longT']) { tot[k] = tot[k] || [0, 0]; tot[k][0] += a[k]; tot[k][1] += b ? b[k] : 0; }
  row([s, v, ...['food', 'water', 'house', 'req', 'after', 'rest', 'etc', 'longT', 'fe'].map((k) => two(a, b, (x) => M(x[k]))), two(a, b, (x) => x.lo ? `${Math.floor(x.lo[1].hu)}(${M(x.lo[0])})` : '—'), two(a, b, (x) => x.end), two(a, b, (x) => M(x.hut)), two(a, b, (x) => x.downs), two(a, b, (x) => x.fz)]); }
row(['합', '', ...['food', 'water', 'house', 'req', 'after', 'rest', 'etc', 'longT'].map((k) => M(tot[k][0]) + ' → ' + M(tot[k][1])), '', '', '', `집 ${h0} → ${h1} ÷ ${G.length}`, '', '']);
console.log('\n## ② 집터 문\n'); head(['철', '마을', '열린 때', '어느 문', '60분 끝 채운 수 ÷ 셋', '장부가 달라진 때(분 · 채운 수 · 첫 부탁)', '집터', '움집']);
for (const [s, v, , n, L] of G) { if (!n || !L.length) { row([s, v, '—', '장부 없음', '', '', '', '']); continue; }
  const t0 = L[0].t, z = L[L.length - 1], i = L.findIndex((x) => x.l), at = i >= 0 ? (L[i].t - t0) / 1000 : null;
  // 문 = 권리가 선 줄에서 채운 수가 셋 이상이면 합 문, 아니면 첫 부탁 문(서버 onboarding.onDeliver 의 두 줄 그대로)
  row([s, v, M(at), i < 0 ? '안 열림' : (L[i].c >= 3 ? '합 셋' : '제 마을 첫 부탁'), `${z.c} ÷ 3`, L.slice(1).map((x) => `${M((x.t - t0) / 1000)} · ${x.c} · ${x.i || '—'}${x.l ? ' · 열림' : ''}`).join(' / ') || '없음', M(n.ms['집터']), M(n.ms['움집'])]); }
console.log('\n## ③ 광석(앞 → 뒤)\n'); head(['철', '마을', '캔 덩이', '받은 광석', '모아 둔 알림']);
for (const [s, v, o, n] of G) { const a = sum(o), b = n && sum(n); row([s, v, two(a, b, (x) => x.chunk), two(a, b, (x) => x.ore), n ? n.notices.filter((x) => /모아 두었습니다/.test(x[1])).map((x) => M(x[0]) + '분 ' + x[1].slice(0, 50)).join(' / ') || '없음' : '—']); }
