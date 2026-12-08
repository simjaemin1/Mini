// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1796 덧붙임) 돌 관찰기(stone96)로 곳간 돌이 어디로 나갔나 · 26 밤의 돌 목표를 정한 항 · 받은 돌이 열흘 안에 나간 까닭
// 쓰는 법: node scripts/t1796-stone-table.js <Ⓑ 판 폴더(stone96 있음)> <T1785 계측 폴더(tools.json)> <내보낼 폴더>
//   ① 날 1 ~ 400 합(마을 다): 들어옴(제 캐러밴 · 남이 와서 팜) · 빠짐(살림 몫 0.04 × N · 건축 유지 0.02 × N · 석기 · 돌 무기 · 짓기(v1) · 썩음 · 제 캐러밴 실어 냄 · 남이 사 감 · 길드 세) · 나머지(그날 곳간 차에서 위를 뺀 몫)
//      + 쓰는 자리별 합(관찰기 접근자 · 파일 : 줄 · 늘어난 몫 / 줄어든 몫 / 번)
//   ② 26 밤(T1785 tools.json `stone10`): 받은 날 사람 · 돌 곳간 · 목표 · 목표 항(살림 몫 × 30 · 버퍼 · 흐름 · 파생 · 짓기) · 곳간 ÷ 목표 · 내보낼 문턱(목표 × 0.8) 넘었나 ·
//      그 뒤 열흘 실어 냄 · 사 감 · 열흘 가운데 곳간 > 문턱인 날
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [D, T85, OUTD] = process.argv.slice(2);
const J = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(D, 'stone96.json.gz'))));
const tools = JSON.parse(fs.readFileSync(path.join(T85, 'tools.json'), 'utf8'));
const R2 = (x) => x == null || !isFinite(x) ? null : Math.round(x * 100) / 100;
const K = ['inOwn', 'inVis', 'subs', 'maint', 'make', 'build', 'decay', 'outOwn', 'outSell', 'outBasket', 'tax', 'rest'];
const sum = {}, sumY = {}; for (const k of K) { sum[k] = 0; sumY[k] = 0; }
const at = new Map(); for (const r of J.rows) at.set(r.v + '|' + r.d, r);
for (const r of J.rows) { if (r.d > 400) continue; for (const k of K) { sum[k] += r[k] || 0; if (r.d <= 365) sumY[k] += r[k] || 0; } }
let tsum = 0, tY = 0; const yr = J.rows.filter((r) => r.d === 365); for (const r of yr) tY += (r.t ? r.t[5] : 0);
const nights = tools.out.filter((r) => r.stone10).map((o) => {
  const r = at.get(o.v + '|' + o.d) || {}, r1 = at.get(o.v + '|' + (o.d + 1)) || {};
  const t = r1.t || r.t || [0, 0, 0, 0, 0, 0], N = r1.N || r.N, tg = t[5], s1 = r1.s;
  const terms = { subs30: tg - t[4] }, top = Math.max(t[1], t[2], t[3]);
  const by = t[4] > 0 && t[4] >= tg * 0.5 ? '짓기' : (t[2] >= tg - t[4] - 1e-9 && t[2] > 0) ? '흐름' : (t[3] >= tg - t[4] - 1e-9 && t[3] > 0) ? '파생' : (t[1] >= tg - t[4] - 1e-9 && t[1] > 0) ? '버퍼' : '살림 몫 × 30';
  let out10 = 0, sell10 = 0, over = 0, n = 0;
  for (let d = o.d + 1; d <= o.d + 10; d++) { const x = at.get(o.v + '|' + d); if (!x) continue; n++; out10 += x.outOwn || 0; sell10 += x.outSell || 0; if (x.t && x.s > 0.8 * x.t[5]) over++; }
  return { v: o.v, d: o.d, N, got: R2(o.stone10.got), s: R2(s1), tg: R2(tg), subs: R2(t[0]), buf: R2(t[1]), flow: R2(t[2]), deriv: R2(t[3]), build: R2(t[4]), by, cover: R2(s1 / tg), thr: R2(0.8 * tg), overThr: s1 > 0.8 * tg, out10: R2(out10), sell10: R2(sell10), overDays: over + '/' + n };
});
const M = ['# T1796 덧붙임 — 돌의 살림 몫은 실제로 닳나(Ⓑ 1020 판 · 날 1 ~ 400 · 관찰기 stone96)', ''];
M.push('## 곳간 돌 드나듦 합(마을 다)', '', '| 칸 | 날 1 ~ 400 | 날 1 ~ 365 |', '|---|---|---|');
const NAME = { inOwn: '들어옴 — 제 캐러밴', inVis: '들어옴 — 남이 와서 팜', subs: '빠짐 — 살림 몫(v2 `tickSubsistence` 0.04 × N)', maint: '빠짐 — 건축 유지(v1 `STONE_MAINT_PC` 0.02 × N)', make: '빠짐 — 석기 · 돌 무기 · 막석기 재료(v1)', build: '빠짐 — 집 짓기(v1)', decay: '빠짐 — 썩음(v2 `tickDecay`)', outOwn: '빠짐 — 제 캐러밴 실어 냄', outSell: '빠짐 — 남의 캐러밴이 사 감', outBasket: '빠짐 — 바구니', tax: '빠짐 — 길드 세', rest: '나머지(곳간 차 − 위 · 캔 돌 + 서버 짓기 등)' };
for (const k of K) M.push(`| ${NAME[k]} | ${R2(sum[k])} | ${R2(sumY[k])} |`);
M.push('', `날 365 의 돌 목표 합(마을 다) ${R2(tY)}`, '', '## 쓰는 자리별(관찰기 접근자 · 날 1 ~ 400 = a · 401 ~ = b · 늘어난 몫 / 줄어든 몫 / 번)', '', '| 자리 | 늘어난 몫 | 줄어든 몫 | 번 |', '|---|---|---|---|');
for (const [k, r] of (J.sites || []).sort((x, y) => (y[1][0] + y[1][1]) - (x[1][0] + x[1][1]))) M.push(`| ${k} | ${r[0]} | ${r[1]} | ${r[2]} |`);
M.push('', '## 돌을 받은 26 밤(받은 다음 날 곳간 · 목표 항)', '', '| 마을 | 밤 | 사람 | 받은 돌 | 곳간 | 목표 | 살림 몫(× N) | 버퍼 | 흐름 × 30 | 파생 | 짓기 | 목표를 정한 항 | 곳간 ÷ 목표 | 내보낼 문턱(× 0.8) 넘음 | 열흘 실어 냄 | 열흘 사 감 | 열흘 중 문턱 넘은 날 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const n of nights) M.push(`| ${n.v} | ${n.d} | ${n.N} | ${n.got} | ${n.s} | ${n.tg} | ${n.subs} | ${n.buf} | ${n.flow} | ${n.deriv} | ${n.build} | ${n.by} | ${n.cover} | ${n.overThr ? '○' : '✗'} | ${n.out10} | ${n.sell10} | ${n.overDays} |`);
const c = (f) => nights.filter(f).length;
M.push('', `26 밤: 목표를 정한 항 — 살림 몫 × 30 ${c((n) => n.by === '살림 몫 × 30')} · 흐름 ${c((n) => n.by === '흐름')} · 짓기 ${c((n) => n.by === '짓기')} · 파생 ${c((n) => n.by === '파생')} · 버퍼 ${c((n) => n.by === '버퍼')} · 받은 다음 날 곳간 > 문턱 ${c((n) => n.overThr)}`);
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'stone.md'), M.join('\n') + '\n');
fs.writeFileSync(path.join(OUTD, 'stone.json'), JSON.stringify({ sum, sumY, sites: J.sites, nights }, null, 1));
console.log(M.join('\n'));
