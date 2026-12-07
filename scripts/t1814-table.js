// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1814 할 일 4) 바탕(T1796 Ⓑ 판 날 1 ~ 400) ↔ 팔 — 돌 장부 · 다시 나간 몫 · 목표 · 값 · 도구 · 원석 짐 · 굶음
// 쓰는 법: node scripts/t1814-table.js <내보낼 폴더> <꼬리표=판 폴더> …(앞 것이 바탕 · 날 400 까지 · `폴더@날` 이면 그 날까지)
//   돌 장부 = stone96 칸(T1796 §5 와 같은 칸) · 캔 돌 ≈ 나머지 + 서버 짓는 크루(나머지 = 곳간 차 − 센 칸)
//   다시 나간 몫 = 돌을 받은 마을-날(들어옴 > 0)마다 min(받은 양, 다음 열흘 실어 냄 + 사 감) 합 ÷ 받은 양 합
//   받은 다음 날 곳간 ÷ 목표(가운데) · 돌 목표 ÷ 사람(마을-날 가운데) · 돌 값 = 판이 적은 그날 목표 · 곳간으로 정산 곡선(base 1.67 · e 0.9 · 0.01 ~ 251.19 · T1792 관찰기가 읽은 칸)
//     파는 마을 = 400날 실어 냄 + 사 감 > 들어옴 인 마을(다 캐므로 캐는 · 안 캐는 대신 순수출로 가름) · 석공(stone96 mason · 마을-날 가운데 합) · 도구 곳간 ÷ 바라는 도구(farm78 T1 합 ÷ td · 가운데)
//   구리 · 주석 원석 짐 = 판 로그 캐러밴 출발 줄 가운데 ore_copper · ore_tin(econ 날 ≤ 400)
//   굶어 죽음 · 굶는 마을-날 · 끝 사람 = probe · food70(t1796-table 과 같은 셈)
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [OUTD, ...ARGS] = process.argv.slice(2);
const gz = (d, f) => { try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(d, f)))); } catch (e) { return null; } };
const R2 = (x) => x == null || !isFinite(x) ? null : Math.round(x * 100) / 100;
const med = (a) => { const s = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const K = ['inOwn', 'inVis', 'subs', 'maint', 'make', 'build', 'decay', 'outOwn', 'outSell', 'outBasket', 'tax', 'rest'];
const price = (t, s) => 1.67 * Math.max(0.01, Math.min(251.19, Math.pow(t / Math.max(0.1, s), 0.9)));
const res = {};
for (const a of ARGS) {
  const [tag, dd] = a.split('='), [dir, cutS] = dd.split('@'), CUT = cutS ? +cutS : 400;   // `판 폴더@날` = 그 날까지(끊는 규칙에 걸린 팔)
  const S = gz(dir, 'stone96.json.gz'), P = gz(dir, 'probe.json.gz'), F = gz(dir, 'food70.json.gz'), FM = gz(dir, 'farm78.json.gz');
  const rows = S.rows.filter((r) => r.d <= CUT), at = new Map(rows.map((r) => [r.v + '|' + r.d, r]));
  const sum = {}; for (const k of K) sum[k] = 0; for (const r of rows) for (const k of K) sum[k] += r[k] || 0;
  let crew = 0; for (const [k, v] of S.sites || []) if (/economy-sim\.js:(2367|2369)\|a$/.test(k) && CUT >= 400) crew += v[1];   // ★[T1822] T1822 계측 값 두 줄이 v1 머리에 들어 크루 줄이 2367 → 2369
  sum.crew = crew; sum.mined = sum.rest + crew;
  // 다시 나간 몫
  let got = 0, back = 0; const cover = [];
  for (const r of rows) { const g = (r.inOwn || 0) + (r.inVis || 0); if (!(g > 0)) continue; let o = 0; for (let d = r.d + 1; d <= r.d + 10; d++) { const x = at.get(r.v + '|' + d); if (x) o += (x.outOwn || 0) + (x.outSell || 0); } got += g; back += Math.min(g, o); const n = at.get(r.v + '|' + (r.d + 1)); if (n && n.t && n.t[5] > 0) cover.push(n.s / n.t[5]); }
  const tpn = rows.filter((r) => r.t && r.N > 0).map((r) => r.t[5] / r.N);
  const netV = {}; for (const r of rows) netV[r.v] = (netV[r.v] || 0) + (r.outOwn || 0) + (r.outSell || 0) - (r.inOwn || 0) - (r.inVis || 0);
  const pMine = [], pNo = []; for (const r of rows) if (r.t) (netV[r.v] > 0 ? pMine : pNo).push(price(r.t[5], r.s));
  const masonByD = {}; for (const r of rows) masonByD[r.d] = (masonByD[r.d] || 0) + (r.mason || 0);
  const tq = []; if (FM) for (const r of FM.rows) if (r.d <= CUT && r.td > 0 && r.T1) tq.push(r.T1.reduce((x, y) => x + y, 0) / r.td);
  // 원석 짐
  let ore = { ore_copper: 0, ore_tin: 0 };
  try { const L = zlib.gunzipSync(fs.readFileSync(path.join(dir, 'run-1020.log.gz'))).toString('utf8').split('\n'); for (const l of L) { if (!/출발:/.test(l)) continue; const m = /→\S+ (ore_copper|ore_tin)×([\d.]+)/.exec(l), dm = /econ d(\d+)/.exec(l); if (m && (!dm || +dm[1] <= CUT)) ore[m[1]] += +m[2]; } } catch (e) { ore = null; }
  // 굶음 · 끝 사람
  const ci = Object.fromEntries(P.cols.map((c, i) => [c, i])); let starve = 0, end = 0; for (const r of P.rows) { if (r[ci.d] > CUT) continue; starve += (r[ci.fdel] || 0) + (r[ci.fdd] || 0); if (r[ci.d] === CUT) end += r[ci.pop2] || 0; }
  let hungry = 0; if (F) for (const r of F.rows) if (r.d <= CUT && (r.gap > 0 || r.dn > 0)) hungry++;
  res[tag] = { sum: Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, R2(v)])), reship: R2(got ? back / got : null), got: R2(got), back: R2(back), coverMed: R2(med(cover)), tpnMed: R2(med(tpn)), pMine: R2(med(pMine)), pNo: R2(med(pNo)), masonMed: R2(med(Object.values(masonByD))), masonD400: masonByD[400], toolQ: R2(med(tq)), ore, starve, hungry, end };
}
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'arms.json'), JSON.stringify(res, null, 1));
const T = Object.keys(res), row = (name, f) => `| ${name} | ${T.map((t) => f(res[t])).join(' | ')} |`;
const M = ['# T1814 표 — 바탕 ↔ 팔(시드 1020 · 날 1 ~ 400 · Ⓑ 판틀)', '', `| 칸 | ${T.join(' | ')} |`, `|---|${T.map(() => '---').join('|')}|`];
const NAME = { mined: '캔 돌(나머지 + 서버 크루)', inOwn: '들어옴 — 제 캐러밴', inVis: '들어옴 — 남이 와서 팜', subs: '빠짐 — 살림 몫 0.04 × N', maint: '빠짐 — 건축 유지 0.02 × N', make: '빠짐 — 석기 · 돌 무기 · 막석기 재료', build: '빠짐 — 집 짓기(v1)', crew: '빠짐 — 서버 짓는 크루', decay: '빠짐 — 썩음', outOwn: '빠짐 — 제 캐러밴 실어 냄', outSell: '빠짐 — 남의 캐러밴이 사 감', tax: '빠짐 — 길드 세' };
for (const k of Object.keys(NAME)) M.push(row(NAME[k], (r) => r.sum[k]));
M.push(row('길 위 돌(실어 냄 + 사 감)', (r) => R2(r.sum.outOwn + r.sum.outSell)));
M.push(row('받은 돌 · 열흘 안에 다시 나간 몫', (r) => `${r.got} · ${r.reship}`));
M.push(row('받은 다음 날 곳간 ÷ 목표(가운데)', (r) => r.coverMed));
M.push(row('돌 목표 ÷ 사람(마을-날 가운데)', (r) => r.tpnMed));
M.push(row('돌 값 가운데 — 돌 파는 마을 · 사는 마을', (r) => `${r.pMine} · ${r.pNo}`));
M.push(row('석공(날마다 세계 합 가운데 · 날 400)', (r) => `${r.masonMed} · ${r.masonD400}`));
M.push(row('도구 곳간 ÷ 바라는 도구(마을-날 가운데)', (r) => r.toolQ));
M.push(row('구리 · 주석 원석 실어 냄(로그 출발 줄)', (r) => r.ore ? `${r.ore.ore_copper} · ${r.ore.ore_tin}` : '—'));
M.push(row('굶어 죽음(식 + 빚)', (r) => r.starve));
M.push(row('굶는 마을-날', (r) => r.hungry));
M.push(row('끝 사람(마지막 센 날)', (r) => r.end));
fs.writeFileSync(path.join(OUTD, 'arms.md'), M.join('\n') + '\n');
console.log(M.join('\n'));
