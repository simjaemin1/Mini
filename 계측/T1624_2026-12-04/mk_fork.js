'use strict';
// T1624 1단계 표 — fork.js 다섯 갈래(base · fm · fp · hm · hp)에서 마을 | 직업 | n | 평균 | 한 사람 더(+1 · −1) · 식(어장 MF).
// 쓰는 법: node 계측/T1624_2026-12-04/mk_fork.js 계측/T1624_2026-12-04/fk > 표_fork.md
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const L = (n) => JSON.parse(fs.readFileSync(path.join(dir, n + '.json'), 'utf8'));
const A = { base: L('base'), fm: L('fm'), fp: L('fp'), hm: L('hm'), hp: L('hp') };
const D0 = A.base.DAY0, LEN = +(process.env.W || A.base.LEN);
function agg(run, vn, job) {   // 창 [D0, D0+LEN) — 그 직업 산출 합 · 사람-날 · 날 수
  let prod = 0, nd = 0, days = 0, fsus = 0, fraw = 0, nf = 0, fe0 = null, fe1 = null;
  for (const r of run.rows) { if (r.v !== vn || r.day < D0 || r.day >= D0 + LEN) continue;
    prod += (r.prod[job] || 0); nd += (r.c[job] || 0); days++;
    if (r.fsus != null) { fsus += r.fsus; fraw += r.fraw || 0; nf++; }
    if (fe0 === null) fe0 = r.fe; fe1 = r.fe; }
  return { prod, nd, days, n: days ? nd / days : 0, fsus: nf ? fsus / nf : null, fraw: nf ? fraw / nf : null, fe0, fe1 };
}
const VS = [...new Set(A.base.rows.map((r) => r.v))];
const f = (x, d = 3) => (x == null || !isFinite(x)) ? '—' : (+x).toFixed(d);
let out = `# T1624 1단계 — 한 사람 더(판에서) · 시드 1020 · 켬 '2'(T1602 셋째 꼴 · 고침 전) · ${D0} ~ ${D0 + LEN - 1}날 · 대상 마을 직업 전환 얼림\n\n`;
out += `갈래: base(손 안 댐) · −1(그 일 하나 → 채집꾼) · +1(채집꾼 — 없으면 농부 — 하나 → 그 일). 산출 = 그 직업 일로 곳간에 든 먹을 것(세금 뗀 뒤 · 식량 환산 \`_t86Factor\`) — 하루 1인 = 합 ÷ 날.\n`;
out += `한 사람 더 = (갈래 산출 − base 산출) ÷ (갈래 사람-날 − base 사람-날) × 날 — 사람 수가 갈래에서 실제로 바뀐 만큼으로 나눈다(출생 · 죽음으로 n 이 같이 움직인다).\n`;
out += `옮긴 사람: ${JSON.stringify({ fm: A.fm.moved, fp: A.fp.moved, hm: A.hm.moved, hp: A.hp.moved })}\n\n`;
out += `| 마을 | 직업 | n(base 평균) | 평균 1인·날 | +1 한 사람 더 | −1 마지막 한 사람 | (+1) ÷ 평균 | (−1) ÷ 평균 | 어장 지속량 ÷ 잠재(base) | 곳간 ${D0}→${D0 + LEN - 1}(base) |\n|---|---|---|---|---|---|---|---|---|---|\n`;
const sum = { fisher: { p: [], m: [] }, hunter: { p: [], m: [] } };
for (const vn of VS) for (const [job, m, p] of [['fisher', 'fm', 'fp'], ['hunter', 'hm', 'hp']]) {
  const b = agg(A.base, vn, job), am = agg(A[m], vn, job), ap = agg(A[p], vn, job);
  const avg = b.nd > 0 ? b.prod / b.nd : null;
  const dp = (ap.nd - b.nd) !== 0 ? (ap.prod - b.prod) / (ap.nd - b.nd) : null;
  const dm = (b.nd - am.nd) !== 0 ? (b.prod - am.prod) / (b.nd - am.nd) : null;
  const rp = (avg > 0 && dp != null) ? dp / avg : null, rm = (avg > 0 && dm != null) ? dm / avg : null;
  if (rp != null) sum[job].p.push(rp); if (rm != null) sum[job].m.push(rm);
  out += `| ${vn} | ${job === 'fisher' ? '어부' : '사냥'} | ${f(b.n, 1)} | ${f(avg)} | ${f(dp)} | ${f(dm)} | ${f(rp, 2)} | ${f(rm, 2)} | ${job === 'fisher' && b.fsus != null && b.fraw > 0 ? f(b.fsus / b.fraw, 2) : '—'} | ${f(b.fe0, 0)} → ${f(b.fe1, 0)} |\n`;
}
const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
out += `\n**한 사람 더 ÷ 평균(마을 평균):** 어부 +1 ${f(mean(sum.fisher.p), 2)} · −1 ${f(mean(sum.fisher.m), 2)} · 사냥 +1 ${f(mean(sum.hunter.p), 2)} · −1 ${f(mean(sum.hunter.m), 2)}\n`;
process.stdout.write(out);
