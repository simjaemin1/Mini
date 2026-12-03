#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1567 표 · 제품 무변)
// === scripts/t1567-table.js — T1567 판(`계측/T1567_*/diag.sh`)의 탐침 넷을 한 표로 ===
//   node scripts/t1567-table.js <runs 폴더> <표 .md>
//   읽는 것: <태그>.json(판 · 인구) · diag-/funnel-/share-/stock-<태그>-<시드>.json
const fs = require('fs'), path = require('path');
const DIR = process.argv[2], OUTF = process.argv[3];
if (!DIR || !OUTF) { console.error('쓰는 법: t1567-table.js <runs> <out.md>'); process.exit(2); }
const pc = (a, b) => (b > 0 ? (100 * a / b).toFixed(1) : '—');
const load = (f) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { return null; } };
const tags = fs.readdirSync(DIR).filter((f) => /^diag-.*-\d+\.json$/.test(f)).map((f) => /^diag-(.*)-(\d+)\.json$/.exec(f)).map((m) => ({ tag: m[1], seed: m[2] })).sort((a, b) => a.tag.localeCompare(b.tag));
const L = ['# T1567 판 표 (스크립트 `scripts/t1567-table.js` 가 쓴 파일)', '', `판 폴더 \`${DIR}\` · 판 ${tags.length}`, ''];
const R = {};
for (const { tag, seed } of tags) R[tag] = { seed, diag: load(`diag-${tag}-${seed}.json`), fun: load(`funnel-${tag}-${seed}.json`), share: load(`share-${tag}-${seed}.json`), stock: load(`stock-${tag}-${seed}.json`), run: load(`${tag}.json`) };
const fish = Object.keys(R).filter((t) => /^fish/.test(t)), hunt = Object.keys(R).filter((t) => /^hunt/.test(t));
// ① 어부
L.push('## ① 어부 — 일함 · 재고 거절 · 몸이 곳간에 넣은 것 · 인구', '');
L.push('| 팔 | 날 | 어부 몸-날 | 닿음 % | 일함 %(몸-날 · T1502 자) | 일함 %(닿음 중 · T1542 자) | **재고 거절 %**(닿음 중) | 마을 몫 0 % | 던짐 0 % | 물림 결말 손 · 짐 · 몫0 · 재고거절 | 몸이 넣은 것 | 일괄이 넣은 것 | 몸 몫 % | 인구 끝 | 소멸/전체 마을 | runHash |');
L.push('|' + '---|'.repeat(16));
for (const t of fish) {
  const r = R[t], d = r.diag, f = r.fun && r.fun.rows && r.fun.rows.fisher, F = d && d.fisher, sh = r.share && r.share.acc && r.share.acc.fisher, c = F && F.catch;
  const e = r.run && r.run.byseed && r.run.byseed[r.seed] && r.run.byseed[r.seed].eight, rh = r.run && r.run.byseed && r.run.byseed[r.seed] && r.run.byseed[r.seed].runHash;
  L.push(`| ${t} | ${d && d.lastDay} | ${F && F.bd} | ${F && pc(F.reach, F.bd)} | ${f ? pc(f.work, f.bd) : '—'} | ${F && pc(F.why.work || 0, F.reach)} | **${F && pc(F.why.draw || 0, F.reach)}** | ${F && pc(F.why.budget || 0, F.reach)} | ${F && pc(F.why.noTry || 0, F.reach)} | ${c ? [c.ok, c.full, c.budget, c.draw].join(' · ') : '—'} | ${sh ? sh.body.toFixed(1) : '—'} | ${sh ? sh.batch.toFixed(1) : '—'} | ${sh ? pc(sh.body, sh.body + sh.batch) : '—'} | ${e ? e.pop : '—'} | ${e ? e.dead + '/' + e.ever : '—'} | ${rh || '—'} |`);
}
L.push('');
// ② 어장 재고
L.push('## ② 어장 재고 — 어부 몸이 서 본 일터의 던질 원판(반경 3칸) 재고 비 (5날마다 표본 · 어장 = 마을)', '');
L.push('| 팔 | 표본 | 마을 수 | 판 전체 가장 낮은 값 | 그 마을 · 날 | 마을별 가장 낮은 값 중간 | 마을별 가장 낮은 값 하위 10 % | 마을별 가장 낮은 값 < 0.10 인 마을 | 마지막 표본 마을 평균 | 첫 표본 마을 평균 | 저울 부름 · 옮김 · 머묾 · 후보 · 닿음 아직 |');
L.push('|' + '---|'.repeat(11));
for (const t of fish) {
  const s = R[t].stock; if (!s) continue;
  const v = Object.values(s.vmin).sort((a, b) => a - b), q = (p) => v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))] : '—';
  const st = s.stat;
  L.push(`| ${t} | ${s.samples} | ${v.length} | **${s.gmin}** | ${s.gminAt ? s.gminAt.v + ' · ' + s.gminAt.day : '—'} | ${q(0.5)} | ${q(0.1)} | ${v.filter((x) => x < 0.1).length} | ${s.lastMean} | ${s.meanByDay.length ? s.meanByDay[0][1] : '—'} | ${st && st.on ? [st.q, st.move, st.stay, st.cand, st.pend].join(' · ') : '끔'} |`);
}
L.push('');
// 표본 날 평균 곡선
const days = new Set(); for (const t of fish) if (R[t].stock) for (const m of R[t].stock.meanByDay) days.add(m[0]);
const dl = [...days].sort((a, b) => a - b).filter((d, i, a) => d % 25 === 0 || i === a.length - 1);
if (dl.length) {
  L.push('마을 평균 재고 비(표본 날):', '', '| 팔 | ' + dl.join(' | ') + ' |', '|' + '---|'.repeat(dl.length + 1));
  for (const t of fish) { const s = R[t].stock; if (!s) continue; const m = new Map(s.meanByDay.map((x) => [x[0], x[1]])); L.push(`| ${t} | ` + dl.map((d) => m.has(d) ? m.get(d) : '—').join(' | ') + ' |'); }
  L.push('');
}
// ②-b 어부 — 앞 100날 · 뒤 100날(T1542 100날 판의 수와 같은 날 수로 견주려고 · 탐침이 날마다 남긴 줄을 모은다)
L.push('## ②-b 어부 몸-날 — 앞 100날 ↔ 뒤 100날 (닿은 몸-날 중 %)', '');
L.push('| 팔 | 날 | 닿은 몸-날 | 일함 % | 재고 거절 % | 던짐 0 % | 마을 몫 0 % |', '|' + '---|'.repeat(7));
for (const t of fish) {
  const d = R[t].diag; if (!d || !d.days) continue;
  for (const [lo, hi] of [[1, 100], [101, 200]]) {
    const S = {}; let n = 0;
    for (const r of d.days) if (r.day >= lo && r.day <= hi) for (const k of Object.keys(r.fisher || {})) { S[k] = (S[k] || 0) + r.fisher[k]; n += r.fisher[k]; }
    if (n) L.push(`| ${t} | ${lo}–${hi} | ${n} | ${pc(S.work || 0, n)} | ${pc(S.draw || 0, n)} | ${pc(S.noTry || 0, n)} | ${pc(S.budget || 0, n)} |`);
  }
}
L.push('');
// ③ 사냥꾼
L.push('## ③ 사냥꾼 일터 — 옛 탐침(T1502 자 · `lib-act-funnel` 고치기 전 T1542 보고의 수) ↔ 고친 탐침(T1567 · 같은 파일) ↔ T1542 자(`lib-t1542-diag`)', '');
L.push('| 팔 | 날 | 몸-날(T1502 자) | 나섬 % | 닿음 % | 일함 % | **일터 없음 %(고친 T1502 자)** | 멂 % | 생활 틱 0 % | T1542 자: 일터 없음 % | T1542 자: 닿음 % | 잡음(닿음 중) % |');
L.push('|' + '---|'.repeat(12));
for (const t of hunt) {
  const r = R[t], f = r.fun && r.fun.rows && r.fun.rows.hunter, h = r.diag && r.diag.hunter;
  L.push(`| ${t} | ${r.diag && r.diag.lastDay} | ${f ? f.bd : '—'} | ${f ? pc(f.out, f.bd) : '—'} | ${f ? pc(f.reach, f.bd) : '—'} | ${f ? pc(f.work, f.bd) : '—'} | **${f ? pc(f.why.noSite, f.bd) : '—'}** | ${f ? pc(f.why.far, f.bd) : '—'} | ${f ? pc(f.why.noTick, f.bd) : '—'} | ${h ? pc(h.why.noSite || 0, h.bd) : '—'} | ${h ? pc(h.why.reach || 0, h.bd) : '—'} | ${h ? pc(h.kill, h.why.reach || 0) : '—'} |`);
}
L.push('', '옛 수(T1542 보고 §②): hunt 시드 1020 · 7 · 42 에서 못 닿은 까닭 "일터 없음" 99.9 · 99.6 · 99.9 % · 나섬 0.1 · 0.4 · 0.1 % (T1522 표 97.8 %).', '');
const errs = Object.keys(R).map((t) => [t, R[t].diag && R[t].diag.err, R[t].fun && R[t].fun.err, R[t].share && R[t].share.err, R[t].stock && R[t].stock.err]).filter((x) => x.slice(1).some(Boolean));
L.push(`탐침 오류: ${errs.length ? errs.map((e) => e.join(' ')).join(' · ') : '0'}`);
fs.writeFileSync(OUTF, L.join('\n') + '\n');
console.log(`쓴 표 ${OUTF} · 판 ${tags.length} · 오류 ${errs.length}`);
