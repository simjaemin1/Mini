// T1893 표 — node t1893-table.js <판 폴더> > 표.md (tables.json 도 씀)
'use strict';
const fs = require('fs'), path = require('path');
const DIR = process.argv[2] || '/root/t1893r';
const ARMS = ['a', 'b', 'c', 'ka', 'kb'], SEEDS = [1020, 7], NAME = { a: 'ⓐ 그대로', b: 'ⓑ seen', c: 'ⓒ seen + 집 · 광부 자', ka: '㉮ 가짜(쌀)', kb: '㉯ 가짜(옷)' };
const q = (arr, p) => { if (!arr.length) return null; const s = arr.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]; };
function load(a, s) { const f = path.join(DIR, `${a}-${s}.json`); if (!fs.existsSync(f)) return null; const j = JSON.parse(fs.readFileSync(f, 'utf8')); const C = {}; j.cols.forEach((c, i) => C[c] = i); return { j, C }; }
function window(L, lo, hi) {   // (lo, hi] 날
  const { j, C } = L, R = j.rows.filter((r) => r[0] > lo && r[0] <= hi);
  if (!R.length) return null;
  const lastD = R[R.length - 1][0]; if (lastD < hi) return { partial: lastD };
  const fdA = [], needA = []; let fd = 0, dead = 0, born = 0, emig = 0, farm = 0, N = 0, lumb0 = 0, vd = 0, mine = 0, houseLow = 0;
  for (const r of R) { fd += r[C.fdDead]; dead += r[C.dead]; born += r[C.born]; emig += r[C.emig];
    if (r[C.N] > 0) { vd++; N += r[C.N]; farm += r[C.farm]; mine += r[C.mine]; if (r[C.lumb] === 0) lumb0++; houseLow += r[C.houseLow]; fdA.push(r[C.fd100] / 100); if (r[C.need100] >= 0) needA.push(r[C.need100] / 100); } }
  const last = R.filter((r) => r[0] === lastD); const pop = last.reduce((a, r) => a + r[C.N], 0);
  const days = new Set(R.map((r) => r[0])).size;
  const tr = j.world.filter((w) => w[0] > lo && w[0] <= hi).reduce((a, w) => a + w[1], 0);
  return { pop, fd, dead, born, emig, fdMed: q(fdA, 0.5), fdQ1: q(fdA, 0.25), needMed: q(needA, 0.5), need90: q(needA, 0.9), farm: farm / N, lumb0: lumb0 / vd, mine: mine / days, houseLow: houseLow / vd, trade: tr };
}
function empties(L, hi) { const { j, C } = L; const first = new Map(), lastN = new Map(); for (const r of j.rows) { if (r[0] > hi) break; if (!first.has(r[1])) first.set(r[1], r[C.N]); lastN.set(r[1], [r[0], r[C.N]]); }
  const out = []; const lastDay = Math.max(...[...lastN.values()].map((x) => x[0])); for (const [vi, [d, n]] of lastN) if ((first.get(vi) > 0) && (n === 0 || d < lastDay)) out.push(j.names[vi]); return out; }
const S = {}; for (const a of ARMS) for (const s of SEEDS) { const L = load(a, s); if (!L) continue; const d0 = L.j.meta.startDay || 800; S[a + s] = { L, d0, y: {} };
  for (const y of [1, 3, 5]) { const w = window(L, d0 + 365 * (y - 1), d0 + 365 * y); if (w && !w.partial) { w.cumFd = window(L, d0, d0 + 365 * y).fd; w.cumBorn = window(L, d0, d0 + 365 * y).born; w.cumDead = window(L, d0, d0 + 365 * y).dead; w.empty = empties(L, d0 + 365 * y); } S[a + s].y[y] = w; }
  S[a + s].winter = window(L, 1090, 1180); }
const K = [['pop', '사람(해 끝)', 0], ['cumFd', '굶어 죽음 누계', 0], ['cumDead', '죽음 누계', 0], ['cumBorn', '출생 누계', 0], ['fdMed', '곳간 식량 날치 가운데', 1], ['fdQ1', '곳간 식량 날치 아래 사분위', 1],
  ['needMed', '쌓으려는 날 수 가운데', 1], ['need90', '쌓으려는 날 수 열에 아홉', 1], ['farm', '농부 몫', 4], ['lumb0', '나무꾼 0 마을-날', 3], ['mine', '광부 수(날 평균)', 0], ['houseLow', '집 짓기 문 낮음 마을-날(곳간 < 25 × 자)', 3], ['trade', '교역 값(그 해)', 0]];
const f = (x, n) => x == null || !isFinite(x) ? '—' : (n === 0 ? Math.round(x).toLocaleString('en-US') : x.toFixed(n));
let md = '# T1893 표 — 랩 뜬 세계(날 800 에 떠서 1,825날 · 손잡이 다 끈 기본 세계)\n\n띠 = 두 시드 가짜 일 넷(㉮ · ㉯)이 저마다 제 ⓐ 와 낸 차 가운데 큰 절댓값. ⓑ · ⓒ 칸은 (ⓐ 대비 차 · 안/밖).\n\n';
for (const s of SEEDS) for (const y of [1, 3, 5]) {
  const A = S['a' + s] && S['a' + s].y[y]; if (!A) { md += `## 시드 ${s} · 해 ${y} — ⓐ 미완\n\n`; continue; }
  md += `## 시드 ${s} · 해 ${y}\n\n| 칸 | ${ARMS.map((a) => NAME[a]).join(' | ')} | 띠 |\n|---|${ARMS.map(() => '---').join('|')}|---|\n`;
  for (const [k, lab, n] of K) {
    const band = []; for (const s2 of SEEDS) { const B = S['a' + s2] && S['a' + s2].y[y]; if (!B) continue; for (const a of ['ka', 'kb']) { const X = S[a + s2] && S[a + s2].y[y]; if (X && X[k] != null && B[k] != null) band.push(Math.abs(X[k] - B[k])); } }
    const bw = band.length ? Math.max(...band) : null;
    md += `| ${lab} | ${ARMS.map((a) => { const X = S[a + s] && S[a + s].y[y]; if (!X) return '—'; if (a === 'a' || a === 'ka' || a === 'kb') return f(X[k], n); const d = X[k] - A[k]; return `${f(X[k], n)}(${d >= 0 ? '+' : ''}${f(d, n)} · ${bw == null ? '띠 없음' : Math.abs(d) <= bw ? '안' : '**밖**'})`; }).join(' | ')} | ${f(bw, n)} |\n`;
  }
  md += `| 빈 마을 | ${ARMS.map((a) => { const X = S[a + s] && S[a + s].y[y]; return X ? (X.empty.length ? X.empty.join(' · ') : '0') : '—'; }).join(' | ')} | |\n\n`;
}
md += '## 켠 첫 해 겨울 석 달(날 1,091 ~ 1,180)\n\n| 시드 | 팔 | 굶어 죽음 | 죽음 | 출생 | 곳간 식량 날치 가운데 · 아래 사분위 | 쌓으려는 날 수 가운데 | 나무꾼 0 마을-날 |\n|---|---|---|---|---|---|---|---|\n';
for (const s of SEEDS) for (const a of ARMS) { const W = S[a + s] && S[a + s].winter; if (!W || W.partial) continue; md += `| ${s} | ${NAME[a]} | ${W.fd} | ${W.dead} | ${W.born} | ${f(W.fdMed, 1)} · ${f(W.fdQ1, 1)} | ${f(W.needMed, 1)} | ${f(W.lumb0, 3)} |\n`; }
// 부팅 한 쌍
md += '\n## 부팅 800날 한 쌍(시드 1020)\n\n| 팔 | 굶어 죽음 날 1 ~ 360 | 해 넘김 겨울(날 361 ~ 450) | 날 451 ~ 800 | 죽음 누계 | 사람(날 800) | 빈 마을 | 곳간 식량 날치 가운데(날 401 ~ 800) | 쌓으려는 날 수 가운데(날 401 ~ 800) | 나무꾼 0 마을-날(날 401 ~ 800) |\n|---|---|---|---|---|---|---|---|---|---|\n';
for (const a of ['boota', 'bootb']) { const L = load(a, 1020); if (!L) { md += `| ${a} | 미완 |\n`; continue; }
  const w1 = window(L, 0, 360), w2 = window(L, 360, 450), w3 = window(L, 450, 800), all = window(L, 0, 800), late = window(L, 400, 800);
  if (!w3 || w3.partial) { md += `| ${a} | 미완(날 ${w3 && w3.partial}) |\n`; continue; }
  md += `| ${a === 'boota' ? 'ⓐ 끔' : 'ⓑ seen'} | ${w1.fd} | ${w2.fd} | ${w3.fd} | ${all.dead} | ${f(all.pop, 0)} | ${empties(L, 800).join(' · ') || '0'} | ${f(late.fdMed, 1)} | ${f(late.needMed, 1)} | ${f(late.lumb0, 3)} |\n`; }
const J = {}; for (const k in S) J[k] = { y: S[k].y, winter: S[k].winter };
fs.writeFileSync(path.join(__dirname, 'tables.json'), JSON.stringify(J, null, 1));
process.stdout.write(md);
