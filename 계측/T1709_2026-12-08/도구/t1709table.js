// @harness-only
// [T1709 표 기계] 관찰기 `t1709x.js` 가 낸 JSON 만 읽는다(판을 다시 돌리지 않는다).
//   쓰는 법: node t1709table.js <이름>=<파일.json[.gz]> … > 표.md
'use strict';
const fs = require('fs'), zlib = require('zlib');
const load = (f) => JSON.parse((f.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(f)) : fs.readFileSync(f)).toString());
const P = (x, d = 1) => (x == null || !isFinite(x)) ? '—' : x.toFixed(d);
const pct = (a, b) => b !== 0 && b != null ? (100 * a / b).toFixed(1) + ' %' : '—';
const runs = process.argv.slice(2).map((s) => { const i = s.indexOf('='); return { name: s.slice(0, i), J: load(s.slice(i + 1)) }; });

const out = [];
const W = 10;   // 앞뒤 열흘
const BANDS = [[1.15, 1.25, '1.2'], [1.05, 1.15, '1.1'], [0.95, 1.05, '1.0'], [0.85, 0.95, '0.9']];
const S = {};
for (const { name, J } of runs) {
  const C = J.v; const R = { name };
  let ds = 0, df = 0, dn = 0, dw = 0, dww = 0, b = 0, de = 0, end = 0, empty = 0, emptyMax = 0, vd = 0, coldVd = 0, coldShortVd = 0;
  // 식의 죽음 갈래
  let dsHealthy = 0, dsFd30 = 0, dsFc1 = 0, dsCold = 0, dsStarv = 0, dsBirthWin = 0, dsDays = 0, dsDaysBirth = 0;
  const fdBand = { '≤3': 0, '3~14': 0, '14~30': 0, '30~90': 0, '>90': 0 };
  const kArg = { slot: 0, prod: 0, fuel: 0 }, kArgNf = { slot: 0, fuel: 0 };
  let negLg = 0, negHl = 0, negPr = 0, posNe = 0, posHp = 0, dsLgNeg = 0, dsHlOnly = 0, dsHlNeg = 0;
  let healthyLg = 0, healthyHl = 0;
  // 띠 — 출생률(K = 온 K · K' = min(자리 · 땔감) — 지우는 K)
  const band = (key) => BANDS.map(() => ({ b: 0, n: 0, ds: 0, vd: 0 }));
  const bandK = band(), bandKnf = band();
  // 넘김
  let over = 0, overNf = 0, crossUp = 0, crossDown = 0, crossN = 0;
  const vill = [];
  const lastEmpty = new Set();
  // 빈 마을 최대(날마다)
  const nDays = Math.max(...C.map((o) => o.day.length ? o.day[o.day.length - 1] + 1 : 0));
  const emptyByDay = new Array(nDays + 1).fill(0);
  for (let i = 0; i < C.length; i++) {
    const o = C[i], L = o.day.length; let vds = 0;
    for (let t = 0; t < L; t++) {
      const n0 = o.n0[t]; if (!(n0 > 0)) { if (o.n1[t] === 0) emptyByDay[o.day[t]]++; continue; }
      if (o.n1[t] === 0) emptyByDay[o.day[t]]++;
      vd++;
      ds += o.ds[t]; df += o.df[t]; dn += o.dn[t]; dw += o.dw[t]; dww += o.dww[t]; b += o.b[t]; de += o.de[t];
      const cold = o.cs[t] > 0; if (cold) { coldVd++; if (o.fc[t] < 0.999) coldShortVd++; }
      const K = o.K[t], Knf = Math.min(o.ks[t], o.kf[t]);
      if (n0 > K) over++; if (n0 > Knf) overNf++;
      for (const [bb, B] of [[bandK, K], [bandKnf, Knf]]) {
        const r = B / n0; for (let k = 0; k < BANDS.length; k++) if (r >= BANDS[k][0] && r < BANDS[k][1]) { bb[k].b += o.b[t]; bb[k].n += n0; bb[k].ds += o.ds[t]; bb[k].vd++; }
      }
      if (t >= W) {   // 지우는 K' 를 넘는 날(어제 ≤ · 오늘 >)
        const Kp = Math.min(o.ks[t - 1], o.kf[t - 1]);
        if (n0 > Knf && o.n0[t - 1] <= Kp && o.n0[t - W] > 0) {
          crossN++;
          const KW = Math.min(o.ks[t - W], o.kf[t - W]);
          const up = Math.log(n0 / o.n0[t - W]), down = Math.log(KW / Knf);
          if (up >= down) crossUp++; else crossDown++;
        }
      }
      const d = o.ds[t]; if (!(d > 0)) continue;
      vds += d; dsDays++;
      const fd = o.fd[t], fc = o.fc[t];
      if (fd > 30) dsFd30 += d; if (fc >= 0.999) dsFc1 += d; if (fd > 30 && fc >= 0.999) { dsHealthy += d; healthyLg += Math.min(0, o.lg[t]); healthyHl += Math.min(0, o.hl[t]); }
      if (cold) dsCold += d; if (o.st[t] > 0) dsStarv += d;
      fdBand[fd <= 3 ? '≤3' : fd <= 14 ? '3~14' : fd <= 30 ? '14~30' : fd <= 90 ? '30~90' : '>90'] += d;
      const ks = o.ks[t], kp = o.kp[t], kf = o.kf[t];
      kArg[ks <= kp && ks <= kf ? 'slot' : kp <= kf ? 'prod' : 'fuel'] += d;
      kArgNf[ks <= kf ? 'slot' : 'fuel'] += d;
      if (o.lg[t] < 0) dsLgNeg += d; else if (o.hl[t] < 0) dsHlOnly += d; if (o.hl[t] < 0) dsHlNeg += d;
      negLg += Math.min(0, o.lg[t]) * d; negHl += Math.min(0, o.hl[t]) * d; negPr += Math.min(0, o.pr[t]) * d; posNe += Math.max(0, o.ne[t]) * d; posHp += o.hp[t] * d;
      let bw = 0; for (let u = Math.max(0, t - W); u <= Math.min(L - 1, t + W); u++) bw += o.b[u];
      dsBirthWin += bw; if (bw > 0) dsDaysBirth++;
    }
    const lastN = o.n1[L - 1]; end += lastN; if (lastN === 0) empty++;
    vill.push({ name: J.names[i], ds: vds });
  }
  emptyMax = Math.max(...emptyByDay);
  Object.assign(R, { ds, df, dn, dw, dww, b, de, end, empty, emptyMax, vd, coldVd, coldShortVd, dsHealthy, dsFd30, dsFc1, dsCold, dsStarv, dsDays, dsDaysBirth, dsBirthWin,
    fdBand, kArg, kArgNf, negLg, negHl, negPr, posNe, dsLgNeg, dsHlOnly, dsHlNeg, posHp, healthyLg, healthyHl, bandK, bandKnf, over, overNf, crossN, crossUp, crossDown,
    top: vill.sort((a, c) => c.ds - a.ds).slice(0, 6), knobs: J.knobs });
  S[name] = R;
}
const names = Object.keys(S);
out.push('## 죽음 까닭 · 끝 인구 (랩 t17 · 마을-날 = 틱 하나)\n');
out.push('| 판 | 끝 인구 | 식 | 굶음 | 추위(길 없음 — 0) | 늙음 | 싸움(그 가운데 전쟁) | 출생 | 떠남 | 추운 마을-날(그 가운데 땔감 < 1) | 빈 마을(끝/최대) |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|');
for (const n of names) { const R = S[n]; out.push(`| ${n} | ${R.end} | ${R.ds} | ${R.df} | 0 | ${R.dn} | ${R.dw}(${R.dww}) | ${R.b} | ${R.de} | ${R.coldVd}(${R.coldShortVd}) | ${R.empty}/${R.emptyMax} |`); }
out.push('\n## 식의 죽음이 난 그날 그 마을\n');
out.push('| 판 | 식 | 먹을 것 > 30날치 | 땔감 충당 ≥ 1 | **둘 다(멀쩡)** | 추운 날 | 굶는 사람 > 0 | 죽음 난 마을-날 | 앞뒤 열흘 출생 > 0 인 날 | 앞뒤 열흘 출생(합 · 날당) |');
out.push('|---|---|---|---|---|---|---|---|---|---|');
for (const n of names) { const R = S[n]; out.push(`| ${n} | ${R.ds} | ${R.dsFd30}(${pct(R.dsFd30, R.ds)}) | ${R.dsFc1}(${pct(R.dsFc1, R.ds)}) | **${R.dsHealthy}(${pct(R.dsHealthy, R.ds)})** | ${R.dsCold}(${pct(R.dsCold, R.ds)}) | ${R.dsStarv}(${pct(R.dsStarv, R.ds)}) | ${R.dsDays} | ${R.dsDaysBirth}(${pct(R.dsDaysBirth, R.dsDays)}) | ${R.dsBirthWin} · ${P(R.dsBirthWin / Math.max(1, R.dsDays))} |`); }
out.push('\n먹을 것 며칠치 띠(식의 죽음 수):\n');
out.push('| 판 | ≤3 | 3~14 | 14~30 | 30~90 | >90 |'); out.push('|---|---|---|---|---|---|');
for (const n of names) { const f = S[n].fdBand; out.push(`| ${n} | ${f['≤3']} | ${f['3~14']} | ${f['14~30']} | ${f['30~90']} | ${f['>90']} |`); }
out.push('\nK 를 누른 칸(식의 죽음 수 · 온 K = min(자리 · 생산 · 땔감) / 지우는 K\' = min(자리 · 땔감) — T1074 켬이면 음수 logi 는 K\' 로 다시 셈):\n');
out.push('| 판 | 온 K: 자리 | 생산 | 땔감 | K\': 자리 | 땔감 |'); out.push('|---|---|---|---|---|---|');
for (const n of names) { const R = S[n], a = R.kArg, c = R.kArgNf; out.push(`| ${n} | ${a.slot}(${pct(a.slot, R.ds)}) | ${a.prod}(${pct(a.prod, R.ds)}) | ${a.fuel}(${pct(a.fuel, R.ds)}) | ${c.slot}(${pct(c.slot, R.ds)}) | ${c.fuel}(${pct(c.fuel, R.ds)}) |`); }
out.push('\n그날 dP 의 음수 몫(식의 죽음 수로 무게 · 사람/날 합):\n');
out.push('| 판 | logi 음수(K\' 넘김) | health 음수(추위 · 병 · 약초) | prestige 음수 | 자연사 맞춤 +ne | happy(음수면 출생만 깎음 — 6644 · 죽이지 않는다) | logi 몫 | health 몫 | 멀쩡한 마을만: logi · health | 죽음 날 logi < 0 | logi 0 · health 만 < 0 | health < 0 인 날 |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const n of names) { const R = S[n], neg = R.negLg + R.negHl + R.negPr; out.push(`| ${n} | ${P(R.negLg)} | ${P(R.negHl)} | ${P(R.negPr)} | +${P(R.posNe)} | ${P(R.posHp)} | ${pct(R.negLg, neg)} | ${pct(R.negHl, neg)} | ${P(R.healthyLg)} · ${P(R.healthyHl)} | ${R.dsLgNeg}(${pct(R.dsLgNeg, R.ds)}) | ${R.dsHlOnly}(${pct(R.dsHlOnly, R.ds)}) | ${R.dsHlNeg}(${pct(R.dsHlNeg, R.ds)}) |`); }
out.push('\n## 출생은 K 앞에서 멎는가 — K ÷ 사람 띠(사람 1,000명당 하루 출생 · 식의 죽음)\n');
out.push('| 판 | K | ' + BANDS.map((x) => `${x[2]} 출생 · 식`).join(' | ') + ' |'); out.push('|---|---|' + BANDS.map(() => '---').join('|') + '|');
for (const n of names) for (const [lab, key] of [['온 K', 'bandK'], ["K'(지우는)", 'bandKnf']]) {
  const bb = S[n][key]; out.push(`| ${n} | ${lab} | ` + bb.map((x) => `${P(1000 * x.b / Math.max(1, x.n), 2)} · ${P(1000 * x.ds / Math.max(1, x.n), 2)} (${x.vd})`).join(' | ') + ' |');
}
out.push('\nK 를 넘긴 마을-날 · 넘는 날(어제 ≤ K\' · 오늘 > K\') 가름(열흘 앞과 견줘 ln 사람 증가 ≥ ln K 감소 = 사람이 올라감):\n');
out.push('| 판 | 사람 > 온 K 마을-날 | 사람 > K\' 마을-날 | 넘는 날 | 사람이 올라감 | K 가 내려옴 |'); out.push('|---|---|---|---|---|---|');
for (const n of names) { const R = S[n]; out.push(`| ${n} | ${R.over}(${pct(R.over, R.vd)}) | ${R.overNf}(${pct(R.overNf, R.vd)}) | ${R.crossN} | ${R.crossUp}(${pct(R.crossUp, R.crossN)}) | ${R.crossDown}(${pct(R.crossDown, R.crossN)}) |`); }
out.push('\n식의 죽음이 많은 마을(판마다 위 여섯):\n');
for (const n of names) out.push(`- ${n}: ` + S[n].top.map((x) => `${x.name} ${x.ds}`).join(' · '));
out.push('\n손잡이(관찰기가 판 끝에 읽은 값):\n');
for (const n of names) out.push(`- ${n}: ${JSON.stringify(S[n].knobs)}`);
console.log(out.join('\n'));
fs.writeFileSync(process.env.T1709_SUM || '/dev/null', JSON.stringify(S));
