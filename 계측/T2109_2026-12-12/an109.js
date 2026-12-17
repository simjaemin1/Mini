// an109.js <o109> — 갑옷장이 · 대장장이 장부(온 세계 · 구간)
const fs = require('fs'); const j = JSON.parse(fs.readFileSync(process.argv[2])); const c = j.cols; const ix = (n) => c.indexOf(n); const J = ix('j9');
const W = (process.env.WIN || '1-100,101-250,251-400').split(',').map((x) => x.split('-').map(Number));
const add = (o, k, q) => { o[k] = (o[k] || 0) + q; };
const out = [];
for (const [a, b] of W) {
  const T = { days: 0, arN: 0, arIdle: 0, arAway: 0, smN: 0, smIdle: 0, smAway: 0, arMade: 0, sh: {}, smSh: {}, smOut: {}, inA: {}, outA: {}, arT: 0, smT: 0, over: 0, vd: 0, hb: 0, smelt: 0, war: 0, swArmed: 0, arArmed: 0, aUse: 0, aRot: 0, aTr: {}, wUse: 0, wRot: 0, arVd: 0, oreZero: 0, smVd: 0, smHb: 0 };
  for (const [d, R] of j.D) { if (d < a || d > b) continue; T.days++;
    R.forEach((v) => { if (!v) return; const x = v[J]; if (!x || x.err) return; T.vd++;
      for (const k of ['arN', 'arIdle', 'arAway', 'smN', 'smIdle', 'smAway', 'arMade']) T[k] += x[k] || 0;
      for (const k in x.sh) add(T.sh, k, x.sh[k]); for (const k in x.smSh) add(T.smSh, k, x.smSh[k]); for (const k in x.smOut) add(T.smOut, k, x.smOut[k]);
      for (const k in x.inArm) add(T.inA, k, x.inArm[k]); for (const k in x.outArm) add(T.outA, k, x.outArm[k]);
      T.arT += x.arT || 0; T.smT += x.smT || 0; if (x.arN > 0) { T.arVd++; if (x.arN > (x.arT || 0)) T.over++; if (!(x.ore >= 0.2)) T.oreZero++; }
      if (x.smN > 0) { T.smVd++; if (x.hb) T.smHb++; }
      if (x.hb) T.hb++; T.smelt += x.sm || 0;
      const w = v[ix('warrior')] || 0; T.war += w; T.swArmed += Math.min(w, v[ix('swordStock')] || 0); T.arArmed += Math.min(w, v[ix('armor')] || 0);
      T.aUse += v[ix('aUse')] || 0; T.aRot += v[ix('aRot')] || 0; T.wUse += v[ix('wUse')] || 0; T.wRot += v[ix('wRot')] || 0;
      for (const k of c) if (/^a_/.test(k)) add(T.aTr, k, v[ix(k)] || 0); }); }
  out.push([a, b, T]); }
const f = (x, n = 0) => (+x).toFixed(n), pct = (p, q) => q > 0 ? (100 * p / q).toFixed(0) + ' %' : '–';
const top = (o, n = 6) => Object.entries(o).sort((p, q) => q[1] - p[1]).slice(0, n).map(([k, v]) => `${k} ${f(v)}`).join(' · ') || '–';
console.log('| 구간 | 갑옷장이(평균) | 낸 것 0 사람-날 | 나가 있음 | 갑옷 만든 양 | 못 만든 까닭(사람-날) | 갑옷장이 목표(합 평균) | 있는 마을-날 중 목표 넘음 · 원석 < 0.2 | 갑옷 쓰는 닳음 · 썩음 | 전사(평균) · 검 든 몫 · 갑옷 든 몫 |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const [a, b, T] of out) console.log(`| ${a}–${b} | ${f(T.arN / T.days, 1)} | ${pct(T.arIdle, T.arN)} | ${pct(T.arAway, T.arN)} | ${f(T.arMade, 1)} | ${top(T.sh)} | ${f(T.arT / T.days, 1)} | ${pct(T.over, T.arVd)} · ${pct(T.oreZero, T.arVd)} | ${f(T.aUse, 1)} · ${f(T.aRot, 1)} | ${f(T.war / T.days, 0)} · ${pct(T.swArmed, T.war)} · ${pct(T.arArmed, T.war)} |`);
console.log('\n| 구간 | 대장장이(평균) | 낸 것 0 사람-날 | 나가 있음 | 낸 것(종류별) | 하루 갈래(사람-날) | 대장장이 목표(합 평균) · 제련 몫 | 있는 마을-날 중 청동 자격 | 청동 자격 마을-날(온 세계) | 무기 쓰는 닳음 · 썩음 |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const [a, b, T] of out) console.log(`| ${a}–${b} | ${f(T.smN / T.days, 1)} | ${pct(T.smIdle, T.smN)} | ${pct(T.smAway, T.smN)} | ${top(T.smOut)} | ${top(T.smSh)} | ${f(T.smT / T.days, 1)} · ${f(T.smelt / T.days, 1)} | ${pct(T.smHb, T.smVd)} | ${pct(T.hb, T.vd)} | ${f(T.wUse, 1)} · ${f(T.wRot, 1)} |`);
console.log('\n세운 문(들어옴 · 직업|문|옛 직업):'); for (const [a, b, T] of out) console.log(`- ${a}–${b}: ${top(T.inA, 10)}`);
console.log('\n나간 문(직업|문|새 직업):'); for (const [a, b, T] of out) console.log(`- ${a}–${b}: ${top(T.outA, 10)}`);
console.log('\n갑옷 거래 칸(a_*):'); for (const [a, b, T] of out) console.log(`- ${a}–${b}: ${top(T.aTr, 8)}`);
