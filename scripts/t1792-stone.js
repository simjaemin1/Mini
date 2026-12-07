// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1792 덧붙임 · 새 판 0) 돌을 받고 석기를 내준 26 밤(T1785 tools.json)의 마을마다 돌 · 석기 값 줄
// 쓰는 법: node scripts/t1792-stone.js <판 폴더(imp92)> <T1785 계측 폴더(tools.json)> <내보낼 폴더>
//   값 곡선(economy-sim-v2.js `_targetV2` · 정산 `_priceParamsV2` 같은 꼴): p = base × clamp(0.01, 위끝 배수, (목표 ÷ 유효 재고)^e)
//   돌 목표 = 하루치(SUBSISTENCE stone 0.04) × 사람 × 30(T1419 끔) = 1.2 × 사람(파생 수요 · 짓는 수요가 있으면 더) · 석기 목표 = 도구 쓰는 사람 수(`_targetCtxV2` CAP_TARGET)
//   칸 값은 그 밤의 날 줄(밤 = 날 d 저녁 → d + 1 아침 · 날 d 줄)
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DIR, T85, OUTD] = process.argv.slice(2);
const IM = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'imp92.json.gz')))).rows;
const by = new Map(IM.map((r) => [r.v + '|' + r.d, r]));
const T = JSON.parse(fs.readFileSync(path.join(T85, 'tools.json'), 'utf8'));
const R2 = (x) => x == null || !isFinite(x) ? null : Math.round(x * 100) / 100;
const nights = T.out.filter((o) => o.stone10);
const L = ['# T1792 덧붙임 — 돌을 받고 석기를 내준 26 밤의 돌 · 석기 값 줄(T1781 판과 바이트 같은 다시 돈 판의 관찰기 칸)', '',
  '| 마을 | 밤 | 사람 | 석공 | 돌 곳간 ÷ 돌 목표 | 돌 값 ÷ 기준 | 돌 끝? | 석기 곳간 ÷ 쓰는 사람(목표) | 석기 값 ÷ 기준 | 석기 끝? | 석기 값 < 돌 값 × 0.5 |', '|---|---|---|---|---|---|---|---|---|---|---|'];
const out = [];
const edge = (P) => { if (!P) return null; const [base, e, tgt, s, mx] = P; const raw = Math.pow(Math.max(1e-9, tgt) / Math.max(0.1, s), e); return raw >= mx ? '위끝' : raw <= 0.01 ? '아래끝' : '—'; };
for (const n of nights) {
  const r = by.get(n.v + '|' + n.d); if (!r) continue;
  const S = r.tS, Tt = r.tT;
  const o = { v: n.v, d: n.d, N: r.N, mason: r.mason, stoneCov: S ? R2(S[3] / S[2]) : null, stoneTgt: S ? R2(S[2]) : null, pStoneRel: S ? R2(r.pStone / S[0]) : null, stoneEdge: edge(S),
    toolCov: Tt ? R2(Tt[3] / Tt[2]) : null, toolTgt: Tt ? Tt[2] : null, pToolRel: Tt ? R2(r.pTool / Tt[0]) : null, toolEdge: edge(Tt), cheap: r.pTool < r.pStone * 0.5 };
  out.push(o);
  L.push(`| ${o.v} | ${o.d} | ${o.N} | ${o.mason} | ${o.stoneCov}(목표 ${o.stoneTgt}) | ${o.pStoneRel} | ${o.stoneEdge} | ${o.toolCov}(목표 ${o.toolTgt}) | ${o.pToolRel} | ${o.toolEdge} | ${o.cheap ? '○' : '✗'} |`);
}
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const sum = { n: out.length, mason01: out.filter((o) => o.mason <= 1).length, stone2x: out.filter((o) => o.pStoneRel > 2).length, cheap: out.filter((o) => o.cheap).length,
  medStoneRel: med(out.map((o) => o.pStoneRel)), medStoneCov: med(out.map((o) => o.stoneCov)), medToolRel: med(out.map((o) => o.pToolRel)), medToolCov: med(out.map((o) => o.toolCov)),
  both: out.filter((o) => o.mason <= 1 && o.pStoneRel > 2).length };
L.push('', `밤 ${sum.n} · 석공 0 ~ 1 ${sum.mason01} · 돌 값 > 기준 × 2 ${sum.stone2x} · 둘 다 ${sum.both} · 석기 값 < 돌 값 × 0.5 ${sum.cheap} · 가운데: 돌 곳간 ÷ 목표 ${sum.medStoneCov} · 돌 값 ÷ 기준 ${sum.medStoneRel} · 석기 곳간 ÷ 목표 ${sum.medToolCov} · 석기 값 ÷ 기준 ${sum.medToolRel}`);
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'stone.md'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUTD, 'stone.json'), JSON.stringify({ out, sum }, null, 1));
console.log(L.join('\n'));
