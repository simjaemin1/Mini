'use strict';
// T1894 표 — node tab94.js <시드> <해 수>  (ⓐ ⓒ ㉮ ㉯ = T1885 줄 · ⓓ ⓔ = T1894 줄 · 날 1,900 판은 tag 뒤 -d1900)
//   env T94_SV=1900 이면 /tmp/t1894/runs/<시드>-<팔>-d1900.jsonl 만(ⓐ ⓒ ⓓ)
const fs = require('fs');
const [SEED, YN] = process.argv.slice(2); const NY = +(YN || 5);
const SV = process.env.T94_SV || '800';
const src = (a) => SV === '800' ? ({ a: `/tmp/t1885/runs/${SEED}-a.jsonl`, c: `/tmp/t1885/runs/${SEED}-c.jsonl`, ma: `/tmp/t1885/runs/${SEED}-ma.jsonl`, mb: `/tmp/t1885/runs/${SEED}-mb.jsonl`, d: `/tmp/t1894/runs/${SEED}-d-d800.jsonl`, e: `/tmp/t1894/runs/${SEED}-e-d800.jsonl` })[a] : `/tmp/t1894/runs/${SEED}-${a}-d${SV}.jsonl`;
const ARMS = SV === '800' ? ['a', 'ma', 'mb', 'c', 'd', 'e'] : ['a', 'c', 'd'];
const LAB = { a: 'ⓐ 그대로', ma: '㉮ 쌀 −40', mb: '㉯ 늙은이 하나', c: 'ⓒ T1457+T1838', d: 'ⓓ ⓒ + T1769_BIRTH_IN_K', e: 'ⓔ ⓐ + T1769_BIRTH_IN_K' };
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
const R = {};
for (const a of ARMS) {
  const f = src(a); if (!fs.existsSync(f)) continue;
  const D = fs.readFileSync(f, 'utf8').trim().split('\n').map((x) => JSON.parse(x)).filter((x) => x.r);
  const d0 = D[0].d, Y = {};
  for (let i = 0; i < D.length; i++) {
    const x = D[i], y = Math.floor((x.d - d0) / 365) + 1; if (y > NY) continue;
    const S = Y[y] || (Y[y] = { n0: null, n1: 0, birth: 0, bOver: 0, form: 0, fd: 0, nat: 0, p: [0, 0, 0, 0, 0], NK: [], h: [], fdays: [], empty: 0, days: 0 });
    let n = 0; const last = (i === D.length - 1) || (Math.floor((D[i + 1].d - d0) / 365) + 1 !== y);
    for (const r of x.r) {
      const N = r[2], birth = r[3], form = r[4], fd = r[5], nat = r[6], K = r[14];
      n += N; S.birth += birth; S.form += form; S.fd += fd; S.nat += nat;
      const over = r.length > 18 ? r[18] : ((K && (N - birth + form + fd + nat) > K) ? 1 : 0);
      if (over) S.bOver += birth;
      if (r.length > 18) for (let k = 0; k < 5; k++) S.p[k] += r[19 + k] || 0;
      if (last) { if (K) S.NK.push(N / K); S.h.push(r[15]); S.fdays.push(r[16]); if (N === 0) S.empty++; }
    }
    if (S.n0 == null) S.n0 = n; S.n1 = n; S.days++;
  }
  R[a] = Y;
}
const f0 = (x) => x == null ? '—' : Math.round(x).toLocaleString('en'), f2 = (x) => x == null ? '—' : x.toFixed(2);
const tot = (a, k) => Object.values(R[a] || {}).reduce((s, v) => s + v[k], 0);
const lastY = (a) => (R[a] || {})[NY] || {};
// 띠 = ⓐ ㉮ ㉯(800 판만)
const band = {};
if (SV === '800') for (const [k, fn] of Object.entries({ N: (a) => lastY(a).n1, birth: (a) => tot(a, 'birth'), NK: (a) => med(lastY(a).NK || []), h: (a) => med(lastY(a).h || []) })) { const v = ['a', 'ma', 'mb'].filter((a) => R[a]).map(fn); band[k] = [Math.min(...v), Math.max(...v)]; }
const inb = (k, x) => band[k] ? (x >= band[k][0] && x <= band[k][1] ? '안' : '밖') : '—';
console.log(`\n### 시드 ${SEED} · 날 ${SV} 에 뜬 세계 · ${NY}해`);
console.log('| 팔 | 해 | 사람 처음 → 끝 | 늘어난 % | 출생 | 사람 > K 날 출생 몫 | 식 죽음 | 굶어 죽음 | 빈 마을 | N÷K 가운데 | 행복 가운데 | 곳간 날치 가운데 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const a of ARMS) { if (!R[a]) continue; for (const y of (NY === 5 ? [1, 3, 5] : [1, 2, 3])) { const S = R[a][y]; if (!S) continue;
  console.log(`| ${LAB[a]} | ${y} | ${f0(S.n0)} → ${f0(S.n1)} | ${(100 * (S.n1 - S.n0) / S.n0).toFixed(1)} % | ${f0(S.birth)} | ${S.birth ? (100 * S.bOver / S.birth).toFixed(0) : '—'} % | ${f0(S.form)} | ${f0(S.fd)} | ${S.empty} | ${f2(med(S.NK))} | ${f2(med(S.h))} | ${f0(med(S.fdays))} |`); } }
if (SV === '800') {
  console.log(`\n띠(ⓐ · ㉮ · ㉯) — 끝 사람 ${band.N.map(f0).join(' ~ ')} · 다섯 해 출생 ${band.birth.map(f0).join(' ~ ')} · 해 5 N÷K ${band.NK.map(f2).join(' ~ ')} · 해 5 행복 ${band.h.map(f2).join(' ~ ')}`);
  console.log('| 팔 | 끝 사람 | 띠 | 다섯 해 출생 | 띠 | N÷K 해 5 | 띠 | 행복 해 5 | 띠 | 식 죽음 | 굶어 죽음 | 빈 마을 끝 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const a of ['c', 'd', 'e']) { if (!R[a]) continue; const L = lastY(a), nk = med(L.NK || []), h = med(L.h || []);
    console.log(`| ${LAB[a]} | ${f0(L.n1)} | ${inb('N', L.n1)} | ${f0(tot(a, 'birth'))} | ${inb('birth', tot(a, 'birth'))} | ${f2(nk)} | ${inb('NK', nk)} | ${f2(h)} | ${inb('h', h)} | ${f0(tot(a, 'form'))} | ${f0(tot(a, 'fd'))} | ${L.empty} |`); }
}
const sp = Object.entries(R).filter(([a]) => ['d', 'e'].includes(a) || SV !== '800').map(([a, Y]) => { const p = [0, 0, 0, 0, 0]; for (const S of Object.values(Y)) for (let k = 0; k < 5; k++) p[k] += S.p[k]; const s = p.reduce((q, v) => q + v, 0) || 1; return `${LAB[a]}: ${p.map((v) => (100 * v / s).toFixed(0) + ' %').join(' · ')}`; });
if (sp.length) console.log('\n출생 항 몫(압력 비 · 로지스틱 · 기대 자연사 메움 +ne · 건강 · 행복 · 위신): ' + sp.join(' / '));
