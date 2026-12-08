// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1752 할 일 2 · 3) 판 폴더(probe · leave74)마다 굶어 죽음을 날 1 ~ 326 / 327 ~ 400 으로 나누고, 겨울에 몫 < 1 이 된 마을마다 한 줄
// 쓰는 법: node scripts/t1752-winter.js <내보낼 .md> <꼬리표=판 폴더> …
//   몫 = t1674-leave 탐침의 cN(그날 떠남 셈이 본 집 몫 c(N) — 켬 팔의 모형 그대로 · Ⓓ 는 min 꼴) · 곳간 = probe fe(식량 등가) · H = 탐침 H(t1297NeedDays)
//   마을 줄 = 겨울에 몫 < 1 이 하루라도 있거나 곳간 0(fe < 1) 이 하루라도 있는 마을(뒤 것은 Ⓐ 의 '몫 1 인 채 굶음'을 보이려 덧붙임) · 곳간 < H · 몫 < 1 첫날은 그 줄기를 거슬러 간 첫날
//   겨울 = 날 327 ~ 400(카드 §2 의 굶음 나눔 · 철 달력의 겨울 275 ~ 364 를 넘어 봄 첫 달까지 — Ⓐ 굶음이 다 여기) · 마을 줄은 그 날들 가운데 몫 < 1 이 하루라도 있는 마을
//   칸: 곳간 < H 날치(F < N·H) 첫날 · 몫 < 1 첫날 · 처음 떠난 날 · 곳간 0(fe < 1) 첫날 · 처음 떠난 날부터 열흘 하루 떠남 ÷ 그날 사람 · 몫 1 밑 첫날 ~ 곳간 0 첫날(없으면 끝날) 출생 · 굶어 죽음
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [OUT, ...ARGS] = process.argv.slice(2);
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const med = (a) => { const b = a.filter((x) => x != null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const f2 = (x) => x == null ? '—' : (Math.round(x * 100) / 100).toString();
const L = [], J = {};
for (const a of ARGS) {
  const [tag, dir] = a.split('=');
  const P = gz(path.join(dir, 'probe.json.gz')), ci = Object.fromEntries(P.cols.map((c, i) => [c, i]));
  const g = (r, c) => r[ci[c]];
  const LV = gz(path.join(dir, 'leave74.json.gz')).rows;
  const lv = new Map(); for (const r of LV) lv.set(r.v + '|' + r.d, r);
  const byV = {}; for (const r of P.rows) (byV[g(r, 'v')] || (byV[g(r, 'v')] = [])).push(r);
  for (const k in byV) byV[k].sort((x, y) => g(x, 'd') - g(y, 'd'));
  let st1 = 0, st2 = 0;
  for (const r of P.rows) { const s = (g(r, 'fdel') || 0) + (g(r, 'fdd') || 0); if (g(r, 'd') <= 326) st1 += s; else st2 += s; }
  const vrows = [];
  for (const [vi, rows] of Object.entries(byV)) {
    const vn = P.names ? P.names[vi] : vi;   // probe v = 이름 번호
    const W = rows.filter((r) => { const l = lv.get(vn + '|' + g(r, 'd')); return l && g(r, 'd') >= 327; });
    const L1 = (r) => lv.get(vn + '|' + g(r, 'd'));
    const shareLo = W.some((r) => L1(r).cN < 1), empty = W.some((r) => g(r, 'fe') < 1);
    if (!shareLo && !empty) continue;
    const first = (fn) => { const r = W.find(fn); return r ? g(r, 'd') : null; };
    // 그 줄기의 첫날 — 창 안 첫날에서 뒤로, 조건이 이어지는 동안 거슬러 간다(327 보다 앞에서 시작한 줄기도 제날로)
    const back = (d, fn) => { if (d == null) return null; let i = rows.findIndex((x) => g(x, 'd') === d); while (i > 0 && L1(rows[i - 1]) && fn(rows[i - 1])) i--; return g(rows[i], 'd'); };
    const fH = (r) => { const l = L1(r); return l && l.F < l.N * l.H; }, f1 = (r) => { const l = L1(r); return l && l.cN < 1; };
    const dH = back(first(fH), fH);
    const d1 = back(first(f1), f1);
    const dOut = first((r) => (g(r, 'out') || 0) > 0);
    const d0 = first((r) => g(r, 'fe') < 1);
    const ten = [];
    if (dOut != null) for (let d = dOut; d < dOut + 10; d++) { const r = rows.find((x) => g(x, 'd') === d); ten.push(r ? (g(r, 'out') || 0) / Math.max(1, g(r, 'N')) : null); }
    const hi = d0 != null ? d0 : Math.max(...W.map((r) => g(r, 'd')));
    let born = 0, starve = 0;
    for (const r of rows) { const d = g(r, 'd'); if (d1 != null && d >= d1 && d <= hi) { born += g(r, 'born') || 0; starve += (g(r, 'fdel') || 0) + (g(r, 'fdd') || 0); } }
    let born0 = 0, starve0 = 0;
    if (d0 != null) for (const r of rows) { if (g(r, 'd') >= d0) { born0 += g(r, 'born') || 0; starve0 += (g(r, 'fdel') || 0) + (g(r, 'fdd') || 0); } }
    const r0 = d0 != null ? rows.find((x) => g(x, 'd') === d0) : null;
    const out0 = r0 ? (g(r0, 'out') || 0) / Math.max(1, g(r0, 'N')) : null;
    const outW = W.reduce((s, r) => s + (g(r, 'out') || 0), 0), maxW = Math.max(0, ...W.map((r) => g(r, 'out') || 0));
    vrows.push({ v: vn + (shareLo ? '' : ' (몫 1 그대로 · 곳간 0)'), dH, d1, dOut, d0, ten, born, starve, born0, starve0, out0, lead: dOut != null && d0 != null ? d0 - dOut : null, outW, maxW, N1: (d1 ?? d0) != null ? g(rows.find((x) => g(x, 'd') === (d1 ?? d0)), 'N') : null });
  }
  vrows.sort((x, y) => (x.d1 || 0) - (y.d1 || 0));
  J[tag] = { st1, st2, vrows, out0Med: med(vrows.map((r) => r.out0)), leadMed: med(vrows.map((r) => r.lead)), bornSum: vrows.reduce((s, r) => s + (r.d1 == null ? 0 : r.born), 0), born0Sum: vrows.reduce((s, r) => s + r.born0, 0), starve0Sum: vrows.reduce((s, r) => s + r.starve0, 0), starveSum: vrows.reduce((s, r) => s + r.starve, 0) };
  L.push(`### ${tag} — 굶어 죽음 1 ~ 326날 ${st1} · 327 ~ 400날 ${st2} · 겨울에 몫 < 1 이 되거나 곳간 0 인 마을 ${vrows.length}(몫 < 1 ${vrows.filter((r) => r.d1 != null).length}) · 곳간 0 첫날 떠난 몫(가운데) ${f2(J[tag].out0Med)} · 떠남이 곳간 0 보다 앞선 날(가운데) ${J[tag].leadMed == null ? '—' : J[tag].leadMed} · 몫 1 밑 ~ 곳간 0 출생 ${J[tag].bornSum} · 굶어 죽음 ${J[tag].starveSum} · 곳간 0 첫날 ~ 끝 출생 ${J[tag].born0Sum} · 굶어 죽음 ${J[tag].starve0Sum}`, '',
    '| 마을 | 그날 사람 | 곳간 < H 날치 | 몫 < 1 첫날 | 처음 떠남 | 곳간 0 첫날 | 처음 떠난 날부터 열흘 하루 떠남 ÷ 사람 | 겨울 떠남 합 · 하루 가장 큰 | 곳간 0 첫날 떠난 몫 | 몫 1 밑 ~ 곳간 0 출생 · 굶어 죽음 | 곳간 0 첫날 ~ 끝 출생 · 굶어 죽음 |', '|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of vrows) L.push(`| ${r.v} | ${r.N1 ?? '—'} | ${r.dH ?? '—'} | ${r.d1 ?? '—'} | ${r.dOut ?? '—'} | ${r.d0 ?? '—'} | ${r.ten.length ? r.ten.map(f2).join(' · ') : '—'} | ${r.outW} · ${r.maxW} | ${f2(r.out0)} | ${r.d1 == null ? '—' : r.born + ' · ' + r.starve} | ${r.d0 == null ? '—' : r.born0 + ' · ' + r.starve0} |`);
  L.push('');
}
fs.writeFileSync(OUT, L.join('\n') + '\n');
fs.writeFileSync(OUT.replace(/\.md$/, '.json'), JSON.stringify(J, null, 1));
console.log(L.join('\n'));
