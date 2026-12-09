// T1929 표 ① — node tab28.js : 시드 1020 · 7 · 42 × ⓐ ⓓ(T1906 줄) · ⓢ ⓓˢ(이 카드) · 날 800 사람 · 굶어 죽음 · 빈 마을 · 떠남 · 출생
const fs = require('fs');
const F = { 'ⓐ': (s) => `/tmp/t1906/lab/${s}-off.jsonl`, 'ⓓ': (s) => `/tmp/t1906/lab/${s}-d.jsonl`, 'ⓐᶠ': (s) => `/tmp/t1929/af-${s}-v.jsonl`, 'ⓓᶠ': (s) => `/tmp/t1929/df-${s}-v.jsonl`, 'ⓢ⁺': (s) => `/tmp/t1929/sg-${s}-v.jsonl` };
const out = ['| 시드 | 팔 | 사람(날 800) | 굶어 죽음 | 빈 마을(끝 · 한 번이라도) | 떠남 | 출생 | 굶어 죽음 많은 마을 |', '|---|---|---|---|---|---|---|---|'];
for (const s of [1020, 7, 42]) for (const [a, f] of Object.entries(F)) {
  const p = f(s); if (!fs.existsSync(p)) continue;
  const R = fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.r);
  if (!R.length || R[R.length - 1].d < 800) { out.push(`| ${s} | ${a} | (판 날 ${R.length ? R[R.length - 1].d : 0}) |`); continue; }
  let fd = 0, em = 0, b = 0; const e0 = new Set(), m = {};
  for (const r of R) for (const x of r.r) { fd += x[5] || 0; em += x[9] || 0; b += x[3] || 0; if (x[2] === 0) e0.add(x[1]); if (x[5]) m[x[1]] = (m[x[1]] || 0) + x[5]; }
  const L = R[R.length - 1], pop = L.r.reduce((t, x) => t + x[2], 0), emp = L.r.filter((x) => x[2] === 0).length;
  const top = Object.entries(m).sort((p, q) => q[1] - p[1]).slice(0, 4).map((e) => e.join(' ')).join(' · ');
  out.push(`| ${s} | ${a} | ${pop.toLocaleString()} | ${fd} | ${emp} · ${e0.size}${e0.size ? ' (' + [...e0].join(', ') + ')' : ''} | ${em} | ${b.toLocaleString()} | ${top || '—'} |`);
}
console.log(out.join('\n'));
