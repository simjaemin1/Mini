// T1697 표 — node tab97.js <판 폴더> [팔=h] > tab97-h.md · 원자료 t1690-<팔>-1020.days.jsonl(T1690 · T1697 관찰기 칸)
const fs = require('fs'), zlib = require('zlib');
const dir = process.argv[2], arm = process.argv[3] || 'h';
const f = `${dir}/t1690-${arm}-1020.days.jsonl`, raw = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : zlib.gunzipSync(fs.readFileSync(f + '.gz')).toString('utf8');
const L = raw.trim().split('\n').map(JSON.parse), last = L[L.length - 1].day;
const fmt = (n) => Math.round(n).toLocaleString('en-US'), pct = (a, b) => b > 0 ? (100 * a / b).toFixed(1) + ' %' : '-';
const SE = [['첫 봄', 30, 120], ['가을', 213, 274], ['둘째 봄', 395, 485]];
const ORG = ['판 시작 때 있던 칸', '첫 해에 일군 칸', '둘째 해에 일군 칸'];
const out = [`# T1697 표 — 판 ${dir} · 팔 ${arm} · 날 1 ~ ${last}`];
// 1. 철마다 문
out.push('\n## 1. 철마다 빈 칸-날이 걸린 문 (씨 문 · 한 해 문을 칸마다 따로 — 창이 열린 칸만 둘을 본다)');
out.push('| 철 | 칸 내력 | 빈 칸-날 | 창 닫힘 | 씨만 | 한 해만 | 씨 ∩ 한 해 | 고를 수 있음 | (씨 걸린 칸 가운데 손에 씨) |'); out.push('|---|---|---:|---:|---:|---:|---:|---:|---:|');
const SUM = {};
for (const [nm, a, b] of SE) { const T = new Array(21).fill(0); let sown = 0, pick = 0, busy = 0, nd = 0;
  for (const l of L) { if (l.day < a || l.day > b) continue; nd++;
    for (const r of l.vil) { const c2 = r[13]; if (!c2) continue; for (let i = 0; i < 21; i++) T[i] += c2[i]; const cls = r[1]; if (cls) { pick += cls[5]; const s = Math.min(r[3], cls[5]); sown += s; if (cls[5] - s > 0 && r[7] === 0 && r[8] > 0) busy += cls[5] - s; } } }
  if (!nd) { out.push(`| ${nm} | (판 밖) | | | | | | | |`); continue; }
  const tot = [0, 1, 2, 3, 4, 5, 6].map((j) => T[j] + T[7 + j] + T[14 + j]);
  for (let o = 0; o < 3; o++) { const x = T.slice(7 * o, 7 * o + 7); if (!x[0]) continue; out.push(`| ${nm} | ${ORG[o]} | ${fmt(x[0])} | ${pct(x[1], x[0])} | ${pct(x[2], x[0])} | ${pct(x[3], x[0])} | ${pct(x[4], x[0])} | ${pct(x[5], x[0])} | ${pct(x[6], x[2] + x[4])} |`); }
  out.push(`| **${nm} 합** (날 ${nd}) | | ${fmt(tot[0])} | ${pct(tot[1], tot[0])} | ${pct(tot[2], tot[0])} | ${pct(tot[3], tot[0])} | ${pct(tot[4], tot[0])} | ${pct(tot[5], tot[0])} | ${pct(tot[6], tot[2] + tot[4])} |`);
  out.push(`| ${nm} · 고를 수 있음의 행방 | | 고를 수 있음 ${fmt(pick)} | 그날 심김 ${pct(sown, tot[0])} | 몸이 내내 일감(null 0) ${pct(busy, tot[0])} | 그 밖 ${pct(pick - sown - busy, tot[0])} | | | |`);
  SUM[nm] = { tot, pick, sown, busy }; }
// 2. 씨 장부
out.push('\n## 2. 씨 장부 (철 머리 · 작물마다 마을 합)');
for (const d of [30, 213, 395]) { const l = L.find((x) => x.day === d); if (!l) { out.push(`날 ${d}: 판 밖`); continue; }
  const A = {}; let empty = 0, farm = 0; for (const r of l.vil) { if (r[1]) empty += r[1][0]; farm += r[10]; const s = r[14]; if (!s) continue; for (const id in s) { const o = A[id] || (A[id] = [0, 0, 0, 0, s[id][4], s[id][5]]); o[0] += s[id][0]; o[1] += s[id][1]; o[2] += s[id][2]; o[3] += s[id][3]; } }
  out.push(`\n### 날 ${d} · 밭 칸 ${fmt(farm)} · 빈 칸 ${fmt(empty)}`);
  out.push('| 작물 | 자리 | 곳간 씨 | 손 씨 | 그 철 그 작물 자리 칸 | 그 가운데 빈 칸 | 씨 ÷ 자리 칸 | 씨 ÷ 빈 칸 전체 |'); out.push('|---|---|---:|---:|---:|---:|---:|---:|');
  let sum = 0; for (const id of Object.keys(A).sort()) { const o = A[id], s = o[0] + o[1]; sum += s; out.push(`| ${id} | ${o[5]} | ${fmt(o[0])} | ${fmt(o[1])} | ${fmt(o[2])} | ${fmt(o[3])} | ${(s / (o[2] || 1)).toFixed(2)} | ${(s / (empty || 1)).toFixed(2)} |`); }
  out.push(`작물 합 씨 ${fmt(sum)} ÷ 빈 칸 ${fmt(empty)} = ${(sum / (empty || 1)).toFixed(2)}`); }
const ps = (d) => { let x = null; for (const l of L) if (l.day <= d && l.ps) x = l; return x; };
for (const d of [120, 274, 364, last]) { const x = ps(d); if (x) out.push(`날 ${x.day} 누계: 몸 거둠 ${fmt(x.hk)} kg · 씨로 남긴 ${fmt(x.ps.seedKg)} kg(거둠의 ${pct(x.ps.seedKg, x.hk)}) · 남긴 씨 낱 ${fmt(x.ps.seedBack)} · 쓴 씨 ${fmt(x.ps.seedUse)} · 심음 ${fmt(x.ps.pick)} · 거둠 ${fmt(x.ps.reaped)}`); }
// 3. 한 해에 한 번이라도 심긴 칸
out.push('\n## 3. 한 해에 한 번이라도 심긴 칸 (찍은 날의 빈 칸 대신)');
const sownBy = new Map(); for (const l of L) for (const s of (l.sown || [])) { const y = l.day <= 364 ? 1 : 2; const m = sownBy.get(s) || 0; sownBy.set(s, m | y); }
const dumpAt = (d) => { let x = null; for (const l of L) if (l.dump && l.day <= d) x = l; return x; };
out.push('| 해 | 찍은 날(칸 목록) | 칸 내력 | 칸 | 그 해에 한 번이라도 심김 | 몫 |'); out.push('|---|---|---|---:|---:|---:|');
for (const [y, d] of [[1, 364], [2, last]]) { const x = dumpAt(d); if (!x || (y === 2 && x.day <= 364)) { out.push(`| ${y} | 판 밖 | | | | |`); continue; }
  const T = [[0, 0], [0, 0], [0, 0]]; for (const vid in x.dump) for (const [k, fd] of x.dump[vid]) { const o = fd <= 1 ? 0 : fd <= 365 ? 1 : 2; T[o][0]++; if ((sownBy.get(vid + '|' + k) || 0) & y) T[o][1]++; }
  let a = 0, b = 0; for (let o = 0; o < 3; o++) { if (!T[o][0]) continue; a += T[o][0]; b += T[o][1]; out.push(`| ${y} | ${x.day} | ${ORG[o]} | ${fmt(T[o][0])} | ${fmt(T[o][1])} | ${pct(T[o][1], T[o][0])} |`); }
  out.push(`| **${y} 합** | ${x.day} | | ${fmt(a)} | ${fmt(b)} | **${pct(b, a)}** |`); }
// 4. 사람당 심은 칸
const popAt = (d) => { const l = L.find((x) => x.day === d); return l ? l.vil.reduce((a, r) => a + r[11], 0) : null; };
const sownIn = (a, b) => L.filter((l) => l.day >= a && l.day <= b).reduce((s, l) => s + (l.sown || []).length, 0);
out.push('\n## 4. 사람당 심은 칸 (몸이 심은 칸 · 철 끝 날 사람)');
for (const [nm, a, b] of SE) { const p = popAt(Math.min(b, last)); const s = sownIn(a, b); out.push(`- ${nm}(날 ${a} ~ ${Math.min(b, last)}): 심은 칸 ${fmt(s)} · 사람 ${p == null ? '-' : fmt(p)} · 사람당 ${p ? (s / p).toFixed(1) : '-'}`); }
// 5. 둘째 봄 몸 시간이 묶는 날
{ let vd = 0, busyVd = 0; for (const l of L) { if (l.day < 395 || l.day > 485) continue; for (const r of l.vil) { if (!r[1] || !(r[8] > 0)) continue; vd++; const left = r[1][5] - Math.min(r[3], r[1][5]); if (left > 0 && r[7] === 0) busyVd++; } }
  out.push(`\n## 5. 둘째 봄 몸 시간이 묶는 마을-날(고를 수 있는 칸이 남았고 몸이 "일감 없음"을 한 번도 안 받음): ${fmt(busyVd)} / 농부 몸 있는 마을-날 ${fmt(vd)} = ${pct(busyVd, vd)}`); }
console.log(out.join('\n'));
