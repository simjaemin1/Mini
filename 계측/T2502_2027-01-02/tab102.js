#!/usr/bin/env node
// T2502 — T2493 tab93.js 그대로 · 걸음 표만 guest101 의 「먼 걸음」을 읽게(든 초 = R.near 의 여섯째 칸)
// T2493 — node tab93.js <철>:<이름>=<판 폴더>[,<판 폴더>…] … : 카드 표 하나(손님마다 · 이름마다 판 여럿은 "하나 / 둘") · 이름 = 앞 · 새 · 옛판틀 …
//   첫 부탁 · 집터 · 움집 · 낮은 허기 · 쓰러짐 · 먹는 데 쓴 분(tab62 가름 「낚아 굽고 먹기」 + 「불 곁 기다림」) · 짐에 잃은 분(집터 → 움집 · 온 판) · 이웃 부탁 낸 수
//   둘째 표 = 판틀 몫: 「n걸음 옮기십시오」 걸음(가까운 몫 · 긴 몫)에 든 초와 사람이 걸었다면 든 초(n ÷ 2 ÷ 짐 배수 · 긴 몫은 한 번에 간 것으로 셈) · 가리킨 것 없이 누른 [E] · 안 누른 [E]
'use strict';
const fs = require('fs'), path = require('path'), M = (s) => s == null ? '없음' : (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |'), head = (a) => { row(a); row(a.map(() => '---')); };
const s62 = fs.readFileSync(path.join(__dirname, '../T2462_2026-12-30/tab62.js'), 'utf8').replace(/^#!.*\n/, ''), B = new Function('require', '__dirname', 'process', 'console', s62 + '\nreturn B;')(require, path.join(__dirname, '../T2462_2026-12-30'), { argv: ['', ''] }, { log() {} });
const rd = (d) => fs.existsSync(d + '/run.json') ? JSON.parse(fs.readFileSync(d + '/run.json')).guests : fs.readdirSync(d).filter((f) => /^part-/.test(f)).map((f) => JSON.parse(fs.readFileSync(d + '/' + f)));
const of = (s) => (B.find((b) => b[1](s)) || ['그 밖'])[0];
function one(r) {
  const S = (r.segs || []).filter((s) => s.dur > 0), K = (r.sick || []).filter((x) => x[1] && typeof x[1].hu === 'number'), ms = r.ms, sum = (f) => S.filter(f).reduce((a, s) => a + s.dur, 0);
  let lo = 1e9, at = 0, lost = 0, lostH = 0; for (let i = 0; i < K.length; i++) { const k = K[i][1]; if (k.hu < lo) { lo = k.hu; at = K[i][0]; } if (i) { const d = Math.min(20, K[i][0] - K[i - 1][0]) * (1 - (K[i - 1][1].mv == null ? 1 : K[i - 1][1].mv)); lost += d; if (ms['집터'] != null && K[i][0] >= ms['집터'] && K[i][0] <= (ms['움집'] == null ? 1e9 : ms['움집'])) lostH += d; } }
  const give = (r.notices || []).map((n) => /^(\S+?)에 .+바쳤습니다/.exec(n[1])).filter(Boolean).map((m) => m[1]);
  let near = 0, nearT = 0, nearH = 0, long = 0, longT = 0, longH = 0, blind = 0; const A = r.acts || [], mvAt = (t) => { const k = K.filter((x) => x[0] <= t).pop(); return k && k[1].mv || 1; };
  A.forEach((a, i) => { for (const s of a.acts) { const m = /^(?:집터 옮김|가까운 걸음) .* (\d+)$/.exec(s); if (m) { const n = +m[1], w = Math.min(7, A[i + 1] ? A[i + 1].sec - a.sec : 5.6), h = n / 2 / (n <= 12 ? mvAt(a.sec) : 1);   // 긴 몫은 짐 배수만큼 덜 가므로(64 × 배수) n ÷ 2 초가 그 거리의 사람 걸음
      if (n <= 12) { near++; nearT += A[i + 1] ? Math.min(20, A[i + 1].sec - a.sec) : 5; nearH += h; } else { long++; longT += w; longH += h; } }
    if (s === 'E 누름(목표 없음)') { const q = S.filter((z) => z.start <= a.sec && z.start + z.dur >= a.sec).pop(); if (q && /걸음 옮기십시오/.test(q.guide)) blind++; } } });
  if (A.some((a) => a.acts.some((s) => /^먼 걸음/.test(s))) || (r.near || []).some((x) => x.length > 5)) { near = nearT = nearH = long = longT = longH = 0; for (const x of r.near || []) if (x[4] <= 12) { near++; nearT += x[5]; nearH += x[2]; } else { long++; longT += x[5]; longH += x[2]; } nearT = Math.round(nearT); longT = Math.round(longT); }   // [T2502]
  return { ask: M(ms['부탁 채움']), lot: M(ms['집터']), hut: M(ms['움집']), lo: `${lo.toFixed(0)}(${M(at)})`, down: r.downs, eat: M(sum((s) => /^낚아 굽고|^불 곁에서/.test(of(s)))), eatH: M(S.filter((s) => /^낚아 굽고|^불 곁에서/.test(of(s)) && (ms['움집'] == null || s.start < ms['움집'])).reduce((a, s) => a + s.dur, 0)), lostH: ms['집터'] == null ? '—' : M(lostH), lost: M(lost), nb: give.filter((v) => v !== r.vname).length, own: give.filter((v) => v === r.vname).length,
    near: `${near}번 ${nearT}초(사람 ${nearH.toFixed(0)})`, long: `${long}번 ${longT}초(사람 ${longH.toFixed(0)})`, blind, noE: (r.noE || []).length };
}
const G = new Map(); for (const a of process.argv.slice(2)) { const [k, p] = a.split('='), [s, n] = k.split(':'); p.split(',').forEach((d) => { for (const r of rd(d)) { const g = `${s}|${r.vname}`; if (!G.has(g)) G.set(g, new Map()); const m = G.get(g); if (!m.has(n)) m.set(n, []); m.get(n).push(one(r)); } }); }
const T = (cols) => { head(['철', '마을', '판', ...cols.map((c) => c[0])]); for (const [g, m] of G) for (const [n, L] of m) row([...g.split('|'), n, ...cols.map((c) => L.map((x) => x[c[1]]).join(' / '))]); console.log(''); };
T([['첫 부탁 채움', 'ask'], ['집터', 'lot'], ['움집 끝', 'hut'], ['낮은 허기(언제)', 'lo'], ['쓰러짐', 'down'], ['먹는 데 쓴 분', 'eat'], ['그 가운데 움집 앞', 'eatH'], ['짐에 잃은 분(집터 → 움집)', 'lostH'], ['짐에 잃은 분(온 판)', 'lost'], ['이웃 부탁 낸 수', 'nb'], ['제 마을 부탁 낸 수', 'own']]);
T([['가까운 걸음(12 안)', 'near'], ['긴 걸음', 'long'], ['가리킨 것 없이 누른 [E]', 'blind'], ['안 누른 [E]', 'noE']]);
// 철마다 합
const NS = [...new Set([...G.values()].flatMap((m) => [...m.keys()]))], SS = [...new Set([...G.keys()].map((g) => g.split('|')[0]))], num = (x) => parseFloat(x) || 0;
head(['철', '판', '집 지은 손님', '먹는 데 쓴 분 합', '짐에 잃은 분 합(온 판)', '이웃 부탁 합']);
for (const s of SS) for (const n of NS) { const L = [...G].filter(([g, m]) => g.startsWith(s + '|') && m.has(n)).map(([, m]) => m.get(n)); if (!L.length) continue; const N = L[0].length, f = (fn) => Array.from({ length: N }, (_, i) => fn(L.map((l) => l[i]).filter(Boolean))).join(' / '); row([s, n, f((l) => `${l.filter((x) => x.hut !== '없음').length} ÷ ${l.length}`), f((l) => l.reduce((a, x) => a + num(x.eat), 0).toFixed(1)), f((l) => l.reduce((a, x) => a + num(x.lost), 0).toFixed(1)), f((l) => l.reduce((a, x) => a + x.nb, 0))]); }
