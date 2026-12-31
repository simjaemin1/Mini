// [T2486] node cat86.js <판 폴더…> — 날 바뀜마다: 앞뒤 60초(머리 − 60 ~ 꼬리 끝 + 60)의 가장 긴 멈춤 셋 · 100 ms · 50 ms 넘는 수 · 덩이마다 한 번 최대 · 마감에 걸린 초(머리 → 꼬리 끝 · 꼬리만) · 일한 ms · 힙
'use strict';
const fs = require('fs'), path = require('path'), f1 = (x) => x.toFixed(1), f0 = (x) => x.toFixed(0), WIN = +(process.env.WIN || 60) * 1e6;
const NAME = { 'econ:trade': '교역', 'econ:head': '교역 머리', events: '사건', terr: '땅', wx: '방송', 'wx:bnd': '외곽선', caravan_sync: '캐러밴 몸', 'econ:caravan': '캐러밴 장부', life: '생활', 'econ:vil': '마을' };
for (const d of process.argv.slice(2)) {
  const K = JSON.parse(fs.readFileSync(d + '/tick80.json')), D = K.M.filter((m) => m[1] === 'day' && m[0] > K.t0), W = []; let c = null;
  for (const m of D) { if (m[2] === 'head') W.push(c = { a: m[0] }); else if (c && m[2] === 'tail') c.t = m[0]; else if (c && m[2] === 'end') c.b = m[0]; }
  console.log(`\n## ${path.basename(d)} — ${fs.readFileSync(d + '/what.txt', 'utf8').trim()} · 잰 ${f0((K.t1 - K.t0) / 1e6)}초`);
  W.filter((w) => w.b).forEach((w, i) => {
    const lo = w.a - WIN, hi = w.b + WIN, G = [], Q = []; for (let j = 0; j + 1 < K.T.length; j++) { const a = K.T[j][0], ms = (K.T[j + 1][0] - a) / 1e3; if (a >= lo && a <= hi) { G.push(ms); if (K.T[j][2] != null) Q.push([ms, (K.T[j + 1][2] - K.T[j][2]) / 1e3]); } } G.sort((a, b) => b - a); Q.sort((a, b) => b[0] - a[0]);
    const J = {}; let work = 0; for (const [t, us, n] of K.J) if (t >= lo && t <= hi) { const o = (J[n] = J[n] || { n: 0, max: 0, sum: 0 }); o.n++; o.sum += us / 1e3; o.max = Math.max(o.max, us / 1e3); work += us / 1e3; }
    const F = {}; for (const m of K.M) if (m[1] === 'fn' && m[0] >= lo && m[0] <= hi) { const p = m[2].split(' '), o = (F[p[0]] = F[p[0]] || { n: 0, max: 0, sum: 0 }); o.n++; o.max = Math.max(o.max, +p[1]); o.sum += +p[1]; }
    console.log(`날 바뀜 ${i + 1}(${f0((w.a - K.t0) / 1e6)} ~ ${f0((w.b - K.t0) / 1e6)}초): 가장 긴 멈춤 ${G.slice(0, 3).map(f0).join(' · ')} ms · 100 넘는 것 ${G.filter((x) => x > 100).length} · 50 넘는 것 ${G.filter((x) => x > 50).length} · 마감 ${f1((w.b - w.a) / 1e6)}초(꼬리 ${f1((w.b - w.t) / 1e6)}초) · 조각 일 ${f0(work)} ms`);
    if (Q.length) console.log('   긴 멈춤마다 [벽시계 · 존이 쓴 CPU] ms: ' + Q.slice(0, 6).map((q) => q.map(f0).join(' · ')).join(' / ') + ` · CPU 로 100 넘는 것 ${Q.filter((q) => Math.min(q[0], q[1]) > 100).length}`);
    console.log('   덩이 최대 ms(번 · 모두): ' + ['meta', 'meta.build', 't1005'].filter((k) => F[k]).map((k) => `${{ meta: '메타', 'meta.build': '메타 짓기', t1005: '마을 줄' }[k]} ${f0(F[k].max)}(${F[k].n} · ${f0(F[k].sum)})`).concat(Object.entries(J).sort((a, b) => b[1].max - a[1].max).slice(0, 12).map(([k, o]) => `${NAME[k] || k} ${f0(o.max)}(${o.n} · ${f0(o.sum)})`)).join(' · '));
  });
  try { const L = fs.readFileSync(d + '/heap.txt', 'utf8').trim(); console.log('   힙: ' + L); } catch (e) {}
}
