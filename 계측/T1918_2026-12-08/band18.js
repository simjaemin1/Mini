// T1918 띠 표: node band18.js <tag>... — /tmp/t1918/<tag>-v.jsonl(T1894 마을 줄) + <tag>.jsonl(어촌9 곳간)
const fs = require('fs');
const D = process.env.T18_DIR || '/tmp/t1918';
const out = ['| 팔 | 사람(날 800) | 굶어 죽음 | 빈 마을(날 800 · 한 번이라도 0) | 출생 | 어촌9 사람 · 굶어 죽음 | 어촌9 곳간 0 날(첫 날) |', '|---|---|---|---|---|---|---|'];
for (const tag of process.argv.slice(2)) {
  const V = fs.readFileSync(`${D}/${tag}-v.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.r);
  let fd = 0, birth = 0, f9 = 0; const ever0 = new Set();
  for (const r of V) for (const x of r.r) { fd += x[5] || 0; birth += x[3] || 0; if (x[1] === '어촌9') f9 += x[5] || 0; if (x[2] === 0) ever0.add(x[1]); }
  const L = V[V.length - 1]; const pop = L.r.reduce((s, x) => s + x[2], 0); const emp = L.r.filter((x) => x[2] === 0).length; const n9 = (L.r.find((x) => x[1] === '어촌9') || [])[2];
  const G = fs.readFileSync(`${D}/${tag}.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.d != null && !r.fake);
  let z = 0, zf = null; for (const r of G) { const g = r.slim ? r.g : r.st && r.st[8]; if (g != null && g < 1) { z++; if (zf == null) zf = r.d; } }
  out.push(`| ${tag} | ${pop} | ${fd} | ${emp} · ${ever0.size}${ever0.size ? ' (' + [...ever0].join(', ') + ')' : ''} | ${birth} | ${n9} · ${f9} | ${z}${zf != null ? ' (' + zf + ')' : ''} |`);
}
console.log(out.join('\n'));
