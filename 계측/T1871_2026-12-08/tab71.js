// T1871 표: node tab71.js — 팔 ⓐ(T1824) · ⓓ · ㉮(w) · ㉯(n) · ⓑ(T1824) · ⓑ+㉮(bm)
const fs = require('fs'); const J = (f) => { try { return JSON.parse(fs.readFileSync(f)); } catch (e) { return null; } };
const SRC = { a: '/home/user/t1824/a', b: '/home/user/t1824/b', d: '/home/user/t1871/d', w: '/home/user/t1871/w', n: '/home/user/t1871/n', bm: '/home/user/t1871/bm' };
const NM = { a: 'ⓐ 끔', d: 'ⓓ 불 한 번 홀로', w: '㉮ 가짜 숯', n: '㉯ 가짜 쌀', b: 'ⓑ 전사 최소', bm: 'ⓑ + ㉮' };
const BASE = { a: 'a', d: 'a', w: 'a', n: 'a', b: 'b', bm: 'b' };
const A = Object.keys(SRC).filter((a) => J(SRC[a] + '/pick.json'));
const P = {}, W = {}, FD = {}; for (const a of A) { P[a] = J(SRC[a] + '/pick.json'); W[a] = J(SRC[a] + '/war.json') || {}; FD[a] = J(`${SRC[a]}/run/${a}-1020.fd-deaths.json`); }
const days = (a) => Object.keys(P[a].dx).map(Number).sort((x, y) => x - y);
const S = (a, d, i) => P[a].dx[d] ? Object.values(P[a].dx[d]).reduce((s, x) => s + (x[i] || 0), 0) : NaN;
const fp = (a) => Object.entries(W[a]).filter(([d, w]) => w && w.fpBefore).map(([d, w]) => d + ' ' + w.fpBefore.slice(0, 12)).join(' · ');
console.log('지문: ' + A.map((a) => NM[a] + ' ' + fp(a)).join(' / '));
for (const a of A) if (P[a].fake) { const f = P[a].fake; console.log(`가짜 일 ${NM[a]}: 날 ${f.d} ${f.v} ${f.key} ${(+f.before).toFixed(2)} 가운데 ${(+f.take).toFixed(2)} 뺌`); }
// 갈린 첫 날(날 줄 dx 0 ~ 11 칸 · 바탕 팔과)
const firstDiff = (a) => { const B = BASE[a]; if (B === a) return '-'; for (const d of days(a)) { const x = P[a].dx[d], y = P[B].dx[d]; if (!y) return '?'; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { const p = (x[k] || []).slice(0, 12), q = (y[k] || []).slice(0, 12); if (JSON.stringify(p) !== JSON.stringify(q)) return `${d}(${k})`; } } return '같음'; };
const starts = (a, D) => { const o = []; for (const [k, x0] of Object.entries(P[a].dx[101] || {})) { let f = null; let prev = x0[5]; for (const d of days(a)) { if (d > D) break; const x = P[a].dx[d][k]; if (!x) continue; if (x[5] > prev + 1e-9) { f = d; break; } prev = x[5]; } if (f) o.push(`${k} ${f}`); } return o.sort((p, q) => +p.split(' ')[1] - +q.split(' ')[1]).join(', '); };
console.log('\n### 팔 표\n');
console.log('| 팔 · 날 | 곳간 통나무 쓴 양(101 ~) | 제련 통나무 누계 · 숯 누계 | 부은 청동 누계 | 사람 | 굶어 죽음 누계 | 땔감 모자란 마을-날(101 ~) | 날 101 뒤 붓기 시작한 마을 · 첫 날 | 바탕과 갈린 첫 날 |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const D of [150, 200, 250]) for (const a of A) { if (!P[a].dx[D]) { console.log(`| ${NM[a]} 날 ${D} | (아직) |`); continue; }
  let cw = 0, fs0 = 0; for (const d of days(a)) if (d > 100 && d <= D) for (const x of Object.values(P[a].dx[d])) { cw += x[8]; if (x[9] != null && x[9] < 0.999) fs0++; }
  let N = 0; for (const r of Object.values(P[a].day[D] || {})) N += r[0];
  const fdv = FD[a] ? (FD[a].rows.find((x) => x[0] === D) || [])[1] : '(끝에 씀)';
  console.log(`| ${NM[a]} 날 ${D} | ${cw.toFixed(0)} | ${S(a, D, 7).toFixed(1)} · ${S(a, D, 6).toFixed(1)} | ${S(a, D, 5).toFixed(1)} | ${N} | ${fdv} | ${fs0} | ${starts(a, D) || '없음'} | ${D === 150 ? firstDiff(a) : ''} |`); }
// 야금공 몫(ⓐ · ⓓ) — ⓐ 는 관찰기 3 칸이 없어 야금공 수(칸 3) × 0.5(끔 식 그대로) · ⓓ 는 칸 12(쓴 값) · 13(끔 식)
console.log('\n### 야금공 몫(날 101 ~ 250 누계)\n');
for (const a of ['a', 'd', 'w', 'n'].filter((x) => P[x])) { let sh = 0, sh0 = 0, cw = 0, need = 0, chk = 0, chkN = 0; const byV = {};
  for (const d of days(a)) { if (d <= 100) continue; for (const [k, x] of Object.entries(P[a].dx[d])) { const s0 = x[3] * 0.5, s = x.length > 12 ? x[12] : s0, s0b = x.length > 13 ? x[13] : s0; if (x.length > 13) { chkN++; if (Math.abs(x[13] - s0) > 1e-6) chk++; }
    sh += s; sh0 += s0b; cw += x[8]; need += x.length > 14 ? x[14] : 0; const p = P[a].dx[d - 1] && P[a].dx[d - 1][k]; const dW = p ? x[7] - p[7] : 0, dC = p ? x[6] - p[6] : 0;
    if (x[3] > 0 || dW > 0 || dC > 0) { const b = byV[k] || (byV[k] = [0, 0, 0, 0, 0]); b[0] += s0b; b[1] += s; b[2] += dW; b[3] += dC; b[4] += x[8]; } } }
  console.log(`${NM[a]}: 야금공 몫(끔 식) ${sh0.toFixed(1)} · 쓴 몫 ${sh.toFixed(1)} · 덜어 낸 것 ${(sh0 - sh).toFixed(1)} · 세계 곳간 통나무 쓴 양 ${cw.toFixed(1)} · 덜어 낸 것 ÷ 통나무 ${(100 * (sh0 - sh) / cw).toFixed(1)} % · 야금공 몫 ÷ 통나무 ${(100 * sh0 / cw).toFixed(1)} % · 연료 수요 합 ${need.toFixed(1)}${chkN ? ` · (칸 13 = 야금공 × 0.5 어긋남 ${chk}/${chkN})` : ''}`);
  for (const [k, b] of Object.entries(byV).sort((p, q) => q[1][0] - p[1][0])) console.log(`  - ${k}: 몫(끔 식) ${b[0].toFixed(1)} · 쓴 몫 ${b[1].toFixed(1)} · 제련 통나무 ${b[2].toFixed(1)} · 숯 ${b[3].toFixed(1)} · 곳간 통나무 쓴 양 ${b[4].toFixed(1)}`); }
