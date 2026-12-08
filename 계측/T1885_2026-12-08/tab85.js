'use strict';
// T1885 표 — node tab85.js <폴더> <시드> [팔…]  (t1885-obs 줄)
const fs = require('fs'), path = require('path');
const [DIR, SEED, ...ARMS0] = process.argv.slice(2);
const ARMS = ARMS0.length ? ARMS0 : ['a', 'b', 'c', 'ma', 'mb'];
const LAB = { a: 'ⓐ 그대로', b: 'ⓑ T1457', c: 'ⓒ 둘 다', ma: '㉮ 쌀 −40', mb: '㉯ 늙은이 하나' };
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
const f0 = (x) => x == null ? '—' : Math.round(x).toLocaleString('en');
const f2 = (x) => x == null ? '—' : x.toFixed(2);
const out = [];
const summ = {};
for (const a of ARMS) {
  const f = path.join(DIR, `${SEED}-${a}.jsonl`); if (!fs.existsSync(f)) continue;
  const L = fs.readFileSync(f, 'utf8').trim().split('\n').map((x) => JSON.parse(x));
  const fake = L.find((x) => x.fake), D = L.filter((x) => x.d != null && x.r);
  const d0 = D[0].d;
  const yr = (d) => Math.floor((d - d0) / 365) + 1;
  const Y = {}, W = { form: 0, formW: 0, fd: 0, fdW: 0 };
  let startN = null;
  for (const x of D) {
    const y = yr(x.d); if (y > 5) continue;
    const S = Y[y] || (Y[y] = { first: null, last: null, birth: 0, form: 0, fd: 0, nat: 0, war: 0, cap: 0, emig: 0, out: 0, nL: 0, nO: 0, nH: 0, fuelShort: 0, NK: [], h: [], fdays: [] });
    const byName = {};
    for (const r of x.r) {
      const [id, name, N, birth, form, fd, nat, war, cap, emig, outv, nL, nO, nH, K, h, fdays, fc] = r;
      S.birth += birth; S.form += form; S.fd += fd; S.nat += nat; S.war += war; S.cap += cap; S.emig += emig; S.out += outv; S.nL += nL; S.nO += nO; S.nH += nH;
      if (fc != null && fc < 1) S.fuelShort++;
      byName[name] = N;
      if (x === D[D.length - 1] || yr(x.d + 1) !== y) { if (K) S.NK.push(N / K); S.h.push(h); S.fdays.push(fdays); }
      const win = x.mo === 12 || x.mo === 1 || x.mo === 2;
      W.form += form; W.fd += fd; if (win) { W.formW += form; W.fdW += fd; }
    }
    if (!S.first) S.first = byName; S.last = byName;
    if (!startN) startN = byName;
  }
  out.push(`\n### 시드 ${SEED} · ${LAB[a]}${fake ? ` · 가짜 일 ${JSON.stringify(fake)}` : ''}`);
  out.push('| 해 | 사람(처음 → 끝) | 출생 | 식 죽음 | ㄴ 부양력 넘김 · 굶주림 항 · 건강 항(압력 비) | 굶음(빚) | 자연사 | 싸움 | 포로로 빠짐 | 떠남 | 틱 밖 순 줄어듦 | 빈 마을 | 가장 많이 준 마을 셋 | 가장 큰 마을 | N÷K 가운데 | 행복 가운데 | 곳간 날치 가운데 | 땔감 모자란 마을-날 |');
  out.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const y of [1, 2, 3, 4, 5]) {
    const S = Y[y]; if (!S) continue;
    const n0 = Object.values(S.first).reduce((s, v) => s + v, 0), n1 = Object.values(S.last).reduce((s, v) => s + v, 0);
    const neg = S.nL + S.nO + S.nH || 1;
    const sp = `${f0(S.form * S.nL / neg)} · ${f0(S.form * S.nO / neg)} · ${f0(S.form * S.nH / neg)}`;
    const empty = Object.values(S.last).filter((v) => v === 0).length;
    const loss = Object.keys(S.last).map((k) => [k, S.first[k], S.last[k]]).sort((p, q) => (p[2] - p[1]) - (q[2] - q[1])).slice(0, 3).map(([k, p, q]) => `${k} ${p}→${q}`).join(' · ');
    const big = Object.entries(S.last).sort((p, q) => q[1] - p[1])[0];
    out.push(`| ${y} | ${f0(n0)} → ${f0(n1)} | ${f0(S.birth)} | ${f0(S.form)} | ${sp} | ${f0(S.fd)} | ${f0(S.nat)} | ${f0(S.war)} | ${f0(S.cap)} | ${f0(S.emig)} | ${f0(S.out - S.war)} | ${empty} | ${loss} | ${big[0]} ${big[1]} | ${f2(med(S.NK))} | ${f2(med(S.h))} | ${f0(med(S.fdays))} | ${S.fuelShort} |`);
    summ[a] = summ[a] || {}; summ[a][y] = { n1, form: S.form, fd: S.fd, birth: S.birth, empty };
  }
  out.push(`겨울(12 ~ 2월) 몫 — 식 죽음 ${f0(W.formW)} / ${f0(W.form)}(${W.form ? (100 * W.formW / W.form).toFixed(0) : '—'} %) · 굶음 ${f0(W.fdW)} / ${f0(W.fd)}`);
}
out.push('\n요약(끝 해 사람 · 다섯 해 식 죽음 · 굶음 · 출생 · 빈 마을): ' + JSON.stringify(Object.fromEntries(Object.entries(summ).map(([a, s]) => [a, { N5: s[5] && s[5].n1, form: Object.values(s).reduce((q, v) => q + v.form, 0), fd: Object.values(s).reduce((q, v) => q + v.fd, 0), birth: Object.values(s).reduce((q, v) => q + v.birth, 0), empty5: s[5] && s[5].empty }]))));
console.log(out.join('\n'));
