// @harness-only — 표 스크립트(제품 무접촉 · 판정 0) · T1641 할 일 1 "먼저 · 표"
// === scripts/t1641-table.js — T1620 세 판(같은 판틀로 다시 돌려 `t1641-probe.cjs` 로 적은 것) 위에서 식만 대 본다 ===
//   ⓐ 지금 식: 그날 dP > 0 인가 · 태어난 수 · 떠난 수 · 식의 죽음(기아 사망 고리 `_dPAccum` ≤ −1 → 가장 늙은 사람)
//   ⓑ 새 식(T1620 §5 ② · ③ + T1641 "왜"): 한 사람 더의 몫 c(N + 1)과 세 조각(먹을 것 · 잘 곳 · 거둠 몫)
//   ⓒ 새 식의 출생 · q*(MB = MC) · 출생이 멎는 사람 수 ↔ 떠남이 시작하는 사람 수
//   쓰는 법: node scripts/t1641-table.js <판 폴더 뿌리(/root/t1641runs/srv)> <내보낼 폴더(계측/T1641_2026-12-05)>
//   식의 고름(카드 · T1620 §5 가 안 정한 것)은 내보낸 `표-먼저.md` 머리에 적는다 — 이 파일의 상수 CH 와 같다.
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const ROOT = process.argv[2] || '/root/t1641runs/srv';
const OUTD = process.argv[3] || path.join(__dirname, '..', '계측', 'T1641_2026-12-05');
const CH = {
  emaA: 0.05,                 // 하루 거둠 흐름 P = 실제 식량 생산의 EMA(econ `surplusEMA.food` 와 같은 0.05)
  packFE: 25 / 0.7,           // 제 짐 상한: 25 kg(carry CAP_KG) ÷ 0.7 kg(food 한 단위 · weights.js) = 먹인 사람-날
  win: 7,                     // "낳으면서 식이 지우는" — 앞 7날 안에 태어난 아이가 있나(같은 날 dP > 0 과 함께 적는다)
  nMax: 3000,
};
const RUNS = [
  { tag: 'new-1020-on-base', starve: ['농촌10', '농촌15', '농촌20'], big: ['임업5', '어촌3', '임업6', '어촌4'] },
  { tag: 'new-42-on-v02', starve: ['농촌6', '농촌9', '농촌18'], big: ['임업6', '농촌2', '어촌5', '어촌11', '어촌14'] },
  { tag: 'old-1020-on-v02', starve: ['농촌14'], big: ['임업1', '임업5', '임업6', '농촌2', '어촌5', '어촌15', '농촌8'] },
];
const CROWD = ['어촌2', '임업2'];
const clip01 = (x) => Math.max(0, Math.min(1, x));
const R = (x, k = 2) => (x == null || !isFinite(x)) ? null : Math.round(x * 10 ** k) / 10 ** k;
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return b.length ? b[(b.length - 1) >> 1] : null; };

function load(tag) {
  const J = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, tag, 'probe.json.gz'))));
  const ci = Object.fromEntries(J.cols.map((c, i) => [c, i]));
  const byV = new Map();   // 이름 → Map(날 → 줄)
  for (const r of J.rows) {
    const o = {}; for (const c of J.cols) o[c] = r[ci[c]];
    const name = J.names[o.v]; o.name = name;
    if (!byV.has(name)) byV.set(name, new Map());
    byV.get(name).set(o.d, o);
  }
  // P = 실제 생산 EMA(마을마다 날 차례로)
  for (const [, m] of byV) {
    let e = null;
    for (const d of [...m.keys()].sort((a, b) => a - b)) { const o = m.get(d); e = e == null ? (o.prod || 0) : (1 - CH.emaA) * e + CH.emaA * (o.prod || 0); o.P = e; }
  }
  return { J, byV };
}

// 마을 한 날의 셈 거리(사람 수 n 에 따라 이어지는 꼴)
function model(o, noBed) {
  const N = Math.max(1, o.homeN || o.N || 1), H = Math.max(1, o.nd || 30), F = Math.max(0, o.fe || 0);
  const P = Math.max(0, o.P || 0), Imp = Math.max(0, o.imp || 0);
  const cntF = o.cntF || 0, capF = o.capF || 0;
  const avgF = cntF > 0 ? P / cntF : 0;
  const mpIn = avgF * clip01(capF - cntF);        // 한 사람 더가 빈 식량 자리에 서면 더하는 거둠(자리가 없으면 0)
  const mpOut = P / N;                             // 한 사람 덜이 덜어 가는 거둠(기대값 — 가장 젊은 사람의 일이 식량 일일 몫)
  const beds = (noBed || o.hcap == null) ? Infinity : o.hcap;
  const Pn = (n) => Imp + Math.max(0, P + (n >= N ? (n - N) * mpIn : -(N - n) * mpOut));
  const Rf = (n) => F / H + Pn(n);                 // n 명일 때 지평 H 동안 먹일 수 있는 사람 수(먹인 사람-날 ÷ H)
  const c = (n) => n <= 0 ? 1 : Math.min(1, Rf(n) / n, beds / n);
  return { N, H, F, P, Imp, mpIn, mpOut, beds, Pn, Rf, c };
}
function travelAt(mats, d) { let m = mats[0]; for (const x of mats) if (x.d <= d) m = x; return m; }

function evalDay(run, name, o, noBed) {
  const M = model(o, noBed), N = M.N, H = M.H;
  // ⓑ 한 사람 더의 몫과 세 조각
  const n1 = N + 1;
  const foodOnly = (M.F / H + M.Imp + M.P) / n1;   // 먹을 것(곳간 + 흐름 — 거둠 몫 없이)
  const bed = M.beds / n1;                          // 잘 곳
  const harv = M.mpIn;                              // 한 사람 더의 거둠 몫(사람-날/날)
  const foodH = M.Rf(n1) / n1;                      // 먹을 것 + 거둠 몫
  const room = Math.min(M.Rf(n1), M.beds) - n1;     // 새 아이를 먹이고 재운 뒤 남는 자리(사람)
  const s1 = Math.min(M.Rf(n1), M.beds) / n1;       // c(N + 1) 의 min(1, ·) 앞 값
  const beta = clip01(room);
  const newBirth = Math.max(0, o.logi || 0) * beta;
  // ⓒ q* — 받는 곳 후보(행렬 길이 유한한 곳만 · 들은 값 = 걸음 날만큼 앞 날의 그 마을 줄)
  const mat = travelAt(run.J.mats, o.d), vi = mat.names.indexOf(name);
  const cands = [];
  if (vi >= 0) for (let j = 0; j < mat.names.length; j++) {
    if (j === vi) continue; const t = mat.t[vi][j]; if (t == null) continue;
    const um = run.byV.get(mat.names[j]); if (!um) continue;
    const dh = Math.max(1, o.d - Math.round(t)); let ou = um.get(dh); if (!ou) continue;
    if (!((ou.homeN || 0) > 0)) continue;
    cands.push({ n: mat.names[j], t, Mu: model(ou, noBed), Nu: ou.homeN });
  }
  const pack = Math.min(M.F, CH.packFE);
  const MB = (u, k) => { const t = u.t, pi = clip01(pack / Math.max(t, 1e-9)); return Math.min(t, H) * pi + Math.max(0, H - t) * u.Mu.c(u.Nu + k); };
  const MC = (q) => H * M.c(N - q);
  let best0 = -Infinity, bestName = null;
  for (const u of cands) { const b = MB(u, 0); if (b > best0) { best0 = b; bestName = u.n; } }
  let q = 0, g0 = cands.length ? best0 - MC(0) : -Infinity;
  if (g0 > 0) {
    const picked = new Map(); let gPrev = g0, k = 0;
    for (k = 1; k < N; k++) {
      let bb = -Infinity, bu = null;
      for (const u of cands) { const b = MB(u, (picked.get(u.n) || 0) + 1); if (b > bb) { bb = b; bu = u; } }
      const g = bb - MC(k);
      if (!(g > 0)) { q = (k - 1) + gPrev / (gPrev - g); break; }
      picked.set(bu.n, (picked.get(bu.n) || 0) + 1); gPrev = g;
    }
    if (k >= N) q = N - 1;
  }
  // 출생이 멎는 사람 수 · 떠남이 시작하는 사람 수(같은 날 곳간 · 흐름 · 침상 · 이웃을 두고 사람 수만 바꿔 본다)
  let nb = null, nl = null;
  for (let n = 1; n <= CH.nMax; n++) {
    const Mn = model(Object.assign({}, o, { homeN: n, cntF: o.cntF * n / N }), noBed);   // 사람 수를 바꾸면 식량 일꾼도 같은 비로
    if (nb == null) { const rm = Math.min(Mn.Rf(n + 1), Mn.beds) - (n + 1); if (!(rm > 0)) nb = n; }
    if (nl == null && cands.length) { if (best0 - H * Mn.c(n) > 0) nl = n; }
    if (nb != null && (nl != null || !cands.length)) break;
  }
  return { d: o.d, N, born: o.born || 0, dP: o.dP, out: o.out || 0, fdel: o.fdel || 0, fdd: o.fdd || 0,
    F: R(M.F, 1), H, P: R(M.P), Imp: R(M.Imp), beds: isFinite(M.beds) ? R(M.beds, 1) : null,
    c1: R(Math.min(1, s1), 3), s1: R(s1, 3), foodOnly: R(foodOnly, 3), foodH: R(foodH, 3), bed: R(Math.min(9, bed), 3), harv: R(harv, 3),
    beta: R(beta, 3), nb: newBirth > 0 ? 1 : 0, newBirth: R(newBirth, 3), q: R(q, 3), g0: R(g0, 2), best: bestName, nBirthStop: nb, nLeaveStart: nl };
}

function main() {
  for (let i = RUNS.length - 1; i >= 0; i--) if (!fs.existsSync(path.join(ROOT, RUNS[i].tag, 'probe.json.gz'))) { console.error('없음: ' + RUNS[i].tag); RUNS.splice(i, 1); }
  fs.mkdirSync(OUTD, { recursive: true });
  const all = [], summ = [];
  for (const spec of RUNS) {
    const run = load(spec.tag);
    const groups = [['굶는 일곱', spec.starve], ['큰 마을', spec.big], ['붐빈 둘', CROWD]];
    for (const [grp, list] of groups) for (const name of list) {
      const m = run.byV.get(name); if (!m) { summ.push({ run: spec.tag, grp, name, missing: 1 }); continue; }
      const days = [...m.keys()].sort((a, b) => a - b).map((d) => evalDay(run, name, m.get(d)));
      const daysNB = [...m.keys()].sort((a, b) => a - b).map((d) => evalDay(run, name, m.get(d), true));   // 잘 곳 조각을 뺀 셈(먹을 것 · 거둠만) — 무엇이 떠남을 내는지 가르려고
      const bornDays = new Set(days.filter((x) => x.born > 0).map((x) => x.d));
      const s = { run: spec.tag, grp, name, days: days.length,
        // ⓐ 지금
        nowBirthDays: days.filter((x) => x.dP > 0).length, nowBorn: days.reduce((a, x) => a + x.born, 0), nowOut: days.reduce((a, x) => a + x.out, 0), nowOutDays: days.filter((x) => x.out > 0).length,
        nowBirthLeave: days.filter((x) => x.dP > 0 && x.out > 0).length, nowBornLeave: days.filter((x) => x.born > 0 && x.out > 0).length,
        fdel: days.reduce((a, x) => a + x.fdel, 0), fdelDays: days.filter((x) => x.fdel > 0).length,
        fdelDP: days.filter((x) => x.fdel > 0 && x.dP > 0).length,
        fdelBornWin: days.filter((x) => x.fdel > 0 && [...Array(CH.win + 1).keys()].some((k) => bornDays.has(x.d - k))).length,
        fdd: days.reduce((a, x) => a + x.fdd, 0),
        // ⓒ 새
        newBirthDays: days.filter((x) => x.nb).length, qDays: days.filter((x) => x.q > 0).length, q1Days: days.filter((x) => x.q >= 1).length,
        newBirthLeave: days.filter((x) => x.nb && x.q > 0).length,
        newOnFdel: days.filter((x) => x.fdel > 0 && x.nb).length,           // 식이 지운 날에 새 식은 낳는가
        qOnFdel: days.filter((x) => x.fdel > 0 && x.q > 0).length,           // 식이 지운 날에 새 식은 떠나보내나
        overNow: days.filter((x) => x.fdel > 0 && x.N > x.nBirthStop).length,  // 식이 지운 날, 사람이 새 식의 출생 멎는 수 위에 있었나
        qOnNowLeave: days.filter((x) => x.out > 0 && x.q > 0).length,
        qSumFloor: days.reduce((a, x) => a + Math.floor(x.q), 0),
        firstQ: (days.find((x) => x.q > 0) || {}).d ?? null, firstFdd: (days.find((x) => x.fdd > 0) || {}).d ?? null,
        band: days.filter((x) => x.nBirthStop != null && x.nLeaveStart != null && x.nBirthStop < x.nLeaveStart).length,      // 출생이 먼저 멎고 사이에 띠
        touch: days.filter((x) => x.nBirthStop != null && x.nLeaveStart != null && x.nBirthStop === x.nLeaveStart).length,  // 같은 사람 수(겹침 0 · 띠 0)
        overlap: days.filter((x) => x.nBirthStop != null && x.nLeaveStart != null && x.nBirthStop > x.nLeaveStart).length,  // 떠남이 먼저 — 낳으면서 내보내는 사람 수가 있다
        newBirthLeave1: days.filter((x) => x.nb && x.q >= 1).length,
        qDaysFoodOnly: daysNB.filter((x) => x.q > 0).length, firstQFoodOnly: (daysNB.find((x) => x.q > 0) || {}).d ?? null,
        newBirthLeaveFoodOnly: daysNB.filter((x) => x.nb && x.q > 0).length, nbDaysFoodOnly: daysNB.filter((x) => x.nb).length,
        bedShortDays: days.filter((x) => x.beds != null && x.beds < x.N).length,
        medN: med(days.map((x) => x.N)), medNb: med(days.map((x) => x.nBirthStop)), medNl: med(days.map((x) => x.nLeaveStart)),
        medC1: med(days.map((x) => x.c1)), medFood: med(days.map((x) => x.foodOnly)), medBed: med(days.map((x) => x.bed)), medHarv: med(days.map((x) => x.harv)),
      };
      summ.push(s);
      all.push({ run: spec.tag, grp, name, days });
    }
  }
  fs.writeFileSync(path.join(OUTD, '일별.json.gz'), zlib.gzipSync(JSON.stringify({ CH, cols: Object.keys(all[0].days[0]), sets: all.map((a) => ({ run: a.run, grp: a.grp, name: a.name, rows: a.days.map((x) => Object.values(x)) })) })));
  fs.writeFileSync(path.join(OUTD, '요약.json'), JSON.stringify({ CH, summ }, null, 1));
  // 세계 전체(판마다): 지금 떠남 · 식의 죽음 · 붐빈 둘 몫
  const world = RUNS.map((spec) => {
    const run = load(spec.tag); let out = 0, fdel = 0, fdelDays = 0, outDP = 0, fdelDP = 0, fdelWin = 0, fdelWinN = 0; const fdelBy = {};
    for (const [nm, m] of run.byV) for (const [d, o] of m) {
      out += o.out || 0; fdel += o.fdel || 0; if (o.out > 0 && o.dP > 0) outDP++;
      if (o.fdel > 0) { fdelDays++; fdelBy[nm] = (fdelBy[nm] || 0) + o.fdel; if (o.dP > 0) fdelDP++;
        let w = false; for (let k = 0; k <= CH.win; k++) { const p = m.get(d - k); if (p && p.born > 0) w = true; } if (w) { fdelWin++; fdelWinN += o.fdel; } }
    }
    const top = Object.entries(fdelBy).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const pop = [...run.byV.values()].reduce((a, m) => { const last = m.get(Math.max(...m.keys())); return a + (last ? last.pop2 : 0); }, 0);
    return { run: spec.tag, out, outDP, fdel, fdelDays, fdelDP, fdelWin, fdelWinN, top, popEnd: pop };
  });
  fs.writeFileSync(path.join(OUTD, '세계.json'), JSON.stringify(world, null, 1));
  console.log(JSON.stringify(world));
  for (const s of summ) console.log([s.run, s.grp, s.name, 'now b&l', s.nowBirthLeave, 'out', s.nowOut, 'fdel', s.fdel, s.fdelDP, s.fdelBornWin, 'new b&l', s.newBirthLeave, 'qD', s.qDays, 'band/touch/over', s.band, s.touch, s.overlap, 'N', s.medN, s.medNb, s.medNl].join(' '));
}
main();
