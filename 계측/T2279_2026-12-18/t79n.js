// T2279 표(T2274 t74.js 그대로 · 날 경계만 340) — node t79n.js [dir=/home/user/t2279] · who-<팔>-<번>.json(who-hook 결과)
'use strict';
const fs = require('fs');
const A = process.argv[2] || '/home/user/t2279';
const ld = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const runs = (process.argv[3] || 'off-1,on-1').split(',');
const out = [], vtab = [];
out.push('| 판 | 몸 날(처음 → 끝) | 마을 몸 | 깎인 몸 | 밖에서 깎인 몸 | 집 안에서 깎인 몸(화덕 F ≥ 0.5 마을 · 밑 마을) | 깎인 HP 밖 · 안 | 최저 체력 | 얼어 쓰러짐 | 체력 0 닿은 몸 | 날 340 넘어 첫 표본 60 밑 몸(전체) · 끝 60 밑 | 직업별 밖 깎임 |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of runs) {
  const j = ld(`${A}/who-${r}.json`); if (!j) { out.push(`| ${r} | (없음) |`); continue; }
  const rows = Object.values(j.rows || {}), V = j.vilS || [], last = V.length ? V[V.length - 1][2] : {};
  const hearthOn = (vn) => last[vn] ? last[vn][2] >= 0.5 : null;   // 화덕 F(t1518HearthF) 0.5 이상 = 탄 마을
  const outR = rows.filter((x) => x.nOut > 0), inR = rows.filter((x) => x.nIn > 0);
  const inOn = inR.filter((x) => hearthOn(x.vil) === true).length, inOff = inR.filter((x) => hearthOn(x.vil) === false).length;
  const hpO = rows.reduce((a, x) => a + x.hpOut, 0), hpI = rows.reduce((a, x) => a + x.hpIn, 0);
  const minHp = rows.length ? Math.min(...rows.map((x) => x.minHp)) : 100, zero = rows.filter((x) => x.minHp <= 0).length;
  const L = j.low60 || [], aft = L.find((x) => x[1] >= 340.05), lastL = L[L.length - 1];
  const jobs = {}; for (const x of outR) { const k = x.job || x.simJob || '?'; jobs[k] = (jobs[k] || 0) + 1; }
  const d0 = V.length ? V[0][1] : null, d1 = j.bodyDayT;
  out.push(`| ${r} | ${d0 != null ? d0.toFixed(2) : '—'} → ${d1 != null ? d1.toFixed(2) : '—'} | ${j.npcs} | ${rows.length} | ${outR.length} | ${inR.length}(${inOn} · ${inOff}) | ${Math.round(hpO)} · ${Math.round(hpI)} | ${Math.round(minHp)} | ${j.stat ? j.stat.froze : '—'} | ${zero} | ${aft ? aft[2] : '—'} · ${lastL ? lastL[2] : '—'} | ${Object.entries(jobs).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(' · ')} |`);
  const byV = {}; for (const x of rows) { const b = byV[x.vil] = byV[x.vil] || { n: 0, hp: 0, wx: [], min: 100 }; b.n++; b.hp += x.hpOut + x.hpIn; if (x.wx0 != null) b.wx.push(x.wx0); b.min = Math.min(b.min, x.minHp); }
  const top = Object.entries(byV).sort((a, b) => b[1].hp - a[1].hp).slice(0, 5).map(([vn, b]) => { const s = last[vn] || []; return `${vn} 몸 ${b.n} · HP ${Math.round(b.hp)} · 최저 ${Math.round(b.min)} · 나무 곳간 ${s[0] ?? '—'} · 땔감 ${s[1] ?? '—'} · 화덕 F ${s[2] ?? '—'} · 바람 ${b.wx.length ? (b.wx.reduce((a, c) => a + c, 0) / b.wx.length).toFixed(2) : '—'}`; });
  vtab.push(`- ${r}: ${top.join(' / ')}`);
  if (j.err) vtab.push(`  · 훅 err: ${j.err}`);
}
console.log(out.join('\n')); console.log('\n### 가장 깎인 마을 다섯(깎인 HP 합 · 끝 표본 곳간)'); console.log(vtab.join('\n'));
