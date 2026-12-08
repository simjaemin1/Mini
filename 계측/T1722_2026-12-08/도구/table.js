// @harness-only — T1722 표: 끔(T1684 SW_OFF_42) ↔ ㉮ A_JOB(T1545_JOB_SCALE=1) ↔ ㉯ B_SITE(T1722_SITE_NEED=1) · 시드 42 · 510날
// 쓰기: node table.js > ../표.md
// 읽는 것: runs/<TAG>/pop.json(t1684 목재 탐침 · T1684_SW=1) · <판 폴더>/<TAG>-42.fd-deaths.json(굶어 죽음 누계 fdDeadTot)
const fs = require('fs'), path = require('path');
const SCR = '/tmp/claude-0/s/430354121474/scratchpad/t1722';
const ARMS = [
  { k: '끔', pop: path.join(__dirname, '../../T1684_2026-12-06/도구/runs/SW_OFF_42/pop.json'), fd: '/tmp/claude-0/-home-user-Mini/b974b8f6-c501-5b5c-a220-25e315e676d5/scratchpad/t1684/SW_OFF_42/SW_OFF_42-42.fd-deaths.json', run: '/tmp/claude-0/-home-user-Mini/b974b8f6-c501-5b5c-a220-25e315e676d5/scratchpad/t1684/SW_OFF_42/SW_OFF_42-42.json' },
  { k: '㉮', pop: path.join(__dirname, 'runs/A_JOB/pop.json'), fd: path.join(SCR, 'A_JOB/A_JOB-42.fd-deaths.json'), run: path.join(SCR, 'A_JOB/A_JOB-42.json') },
  { k: '㉯', pop: path.join(__dirname, 'runs/B_SITE/pop.json'), fd: path.join(SCR, 'B_SITE/B_SITE-42.fd-deaths.json'), run: path.join(SCR, 'B_SITE/B_SITE-42.json') },
];
const ld = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
for (const a of ARMS) { a.J = ld(a.pop); a.FD = ld(a.fd); a.R = ld(a.run); }
const out = [], P = (s = '') => out.push(s);
const f0 = (x) => (x == null || !isFinite(x) ? '—' : Math.round(x).toLocaleString('en-US'));
const f1 = (x) => (x == null || !isFinite(x) ? '—' : (Math.round(x * 10) / 10).toString());
const med = (xs) => { const s = xs.filter((x) => x != null && isFinite(x)).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
const LO = 52, HI = 506;

// T1684 table.js 와 같은 갈래
function cls(sig) {
  const h = (sig || '').split(' < ')[0];
  if (/^addProduce@|economy-sim\.js:6017/.test(h)) return '제 나무꾼';
  if (/_homeDepositV2@economy-sim-v2\.js:2833/.test(h)) return '길드 세';
  if (/_homeDepositV2/.test(h)) return '제 대상 귀환';
  if (/_caravanTrade@economy-sim-v2\.js:2669/.test(h)) return '남 대상 팖';
  if (/_caravanTrade@economy-sim-v2\.js:2771/.test(h)) return '남 대상 되사 감';
  if (/tickTradeV2Steps@economy-sim-v2\.js:2167/.test(h)) return '제 대상 싣고 나감';
  if (/economy-sim\.js:6505|smeltFuelTake|kilnDay/.test(h)) return '땔감';
  if (/actFromGranary/.test(h)) return '집터 자재';
  if (/tickDecay/.test(h)) return '썩음';
  if (/tickSubsistence/.test(h)) return '생계';
  return '그 밖';
}
// 줄 번호가 이 가지에서 움직였는지 — 표지 목록을 함께 찍는다(아래 ⑦)

function metrics(a) {
  const J = a.J; if (!J) return null;
  const N = J.names.length, C = J.sigs.map(cls);
  const m = { stDays: 0, perV: new Array(N).fill(0), first: {}, inflow: {}, ljSum: 0, ljF2: 0, nDays: 0, rot: 0, rotF2: 0, rot52: 0, births: 0 };
  const jF2 = J.names.indexOf('어촌2');
  const hs52 = {};
  for (const d of J.days) {
    if (d.d === LO) for (let j = 0; j < N; j++) hs52[j] = d.hs[j];
    for (let j = 0; j < N; j++) {
      const W = d.W[j]; if (!W) continue;
      for (const [k, x] of Object.entries(W.o || {})) if (C[k] === '썩음') { m.rot += x; if (j === jF2) m.rotF2 += x; if (d.d >= LO && d.d <= HI) m.rot52 += x; }
    }
    for (const x of d.bn || []) m.births += x;
    if (d.d < LO || d.d > HI) continue;
    m.nDays++;
    let lj = 0;
    for (let j = 0; j < N; j++) {
      const W = d.W[j]; if (!W) continue;
      lj += W.lj || 0; if (j === jF2) m.ljF2 += W.lj || 0;
      if (W.st && W.sl) { m.stDays++; m.perV[j]++; }
    }
    m.ljSum += lj;
  }
  m.over200 = m.perV.filter((x) => x > 200).length;
  for (const n of ['농촌10', '농촌20']) {
    const j = J.names.indexOf(n); let prev = null, first = null;
    const inf = { '제 나무꾼': 0, '남 대상 팖': 0, '제 대상 귀환': 0, '그 밖 들어옴': 0 };
    for (const d of J.days) {
      if (d.d >= LO && prev != null && d.hs[j] > prev && first == null) first = d.d;
      prev = d.hs[j];
      if (d.d >= LO && d.d <= HI) for (const [k, x] of Object.entries(d.W[j].i || {})) { const c = C[k]; if (c in inf) inf[c] += x; else inf['그 밖 들어옴'] += x; }
    }
    m.first[n] = first; m.inflow[n] = inf;
  }
  const last = J.days[J.days.length - 1];
  m.lastDay = last.d; m.pop = last.pop; m.dead = last.dead; m.empty = last.empty;
  m.starve = a.FD ? a.FD.fdDeadTot : null;
  m.bodyDied = a.R && a.R.bodyExit ? a.R.bodyExit.died : null;
  m.ljMean = m.ljSum / m.nDays; m.ljF2Mean = m.ljF2 / m.nDays;
  return m;
}
const M = ARMS.map(metrics);
const col = (f) => ARMS.map((a, i) => (M[i] ? f(M[i], a) : '판 없음')).join(' | ');

P('## ② 표 — 끔 ↔ ㉮ ↔ ㉯ (시드 42 · 510날 · T1684 진단판 틀 · 길 손잡이 끔)');
P('');
P('㉮ = main 저울(`T1545_JOB_SCALE=1` · 이 가지 = main 코드 · S5 가지 수와 맞대지 않음). 끔 = T1684 `SW_OFF_42` 원자료 다시 읽음.');
P('');
P('| 잣대 | 끔 | ㉮ 저울 | ㉯ 집터 몫 |');
P('|---|---|---|---|');
P(`| 집터 걸린 마을-날(날 ${LO} ~ ${HI} · 집터 있고 크루 막힘) | ${col((m) => f0(m.stDays))} |`);
P(`| 200날 넘게 걸린 마을 / 51 | ${col((m) => m.over200)} |`);
for (const n of ['농촌10', '농촌20']) P(`| ${n} 첫 집 끝난 날(날 ${LO} 뒤 집 칸이 처음 는 날) | ${col((m) => m.first[n] ?? '510 안에 없음')} |`);
for (const n of ['농촌10', '농촌20']) P(`| ${n} 들어온 목재(날 ${LO} ~ ${HI}) 제 나무꾼 · 남 대상 팖 · 제 대상 귀환 · 그 밖 | ${col((m) => ['제 나무꾼', '남 대상 팖', '제 대상 귀환', '그 밖 들어옴'].map((k) => f1(m.inflow[n][k])).join(' · '))} |`);
P(`| 세계 econ 나무꾼 평균 합(날 ${LO} ~ ${HI}) · 어촌2 몫 | ${col((m) => `${f1(m.ljMean)} · ${f1(m.ljF2Mean)} (${f1(100 * m.ljF2Mean / m.ljMean)} %)`)} |`);
P(`| 세계 목재 썩은 양(날 0 ~ 509) · 그 가운데 어촌2 · 날 ${LO} ~ ${HI} | ${col((m) => `${f0(m.rot)} · ${f0(m.rotF2)} · ${f0(m.rot52)}`)} |`);
P(`| 날 510 인구(마지막 줄 날) | ${col((m) => `${f0(m.pop)} (날 ${m.lastDay})`)} |`);
P(`| 새 몸(출생 · 이민 구분 없음 · 탐침 bn 합) | ${col((m) => f0(m.births))} |`);
P(`| 굶어 죽음(econ fdDeadTot) · 죽음 누계 | ${col((m) => `${m.starve ?? '—'} · ${f0(m.dead)}`)} |`);
P(`| 몸 죽음(굶음 · 늙음 · 전쟁 · 도적 굶음) | ${col((m) => (m.bodyDied ? `${m.bodyDied.starve} · ${m.bodyDied.old} · ${m.bodyDied.war} · ${m.bodyDied.bandit_starve}` : '—'))} |`);
P(`| 빈 마을(날 510) | ${col((m) => m.empty)} |`);
P('');
P('걸린 날 많은 마을(위 열둘): ' + ARMS.map((a, i) => M[i] ? `${a.k} ` + a.J.names.map((n, j) => [n, M[i].perV[j]]).sort((x, y) => y[1] - x[1]).slice(0, 12).map(([n, x]) => `${n} ${x}`).join(' · ') : '').join(' / '));
P('');

// ── ③ 값 줄
P('## ③ 값 줄 — 걸린 마을의 목재 값(`_priceCache.wood` · 교역 판단 날 값) ↔ 같은 날 목재가 팔린 곳');
P('');
P('끔 판(T1684)의 탐침에는 값 칸이 없다 → 끔 값은 PM 이 적은 334(T1684 농촌10 바닥값 333.7)를 그대로 쓴다.');
P('');
P('| 판 | 걸린 마을-날의 목재 값 가운데(그날 ±1 매긴 값) | 같은 날 목재를 받은 곳(tlw · 버린 짐 뺌)의 값 가운데 | 걸린 마을 값 / 팔린 곳 값(같은 날 짝 가운데) | 농촌10 걸린 동안 값 가운데 · bt(목재 목표에 얹힌 몫) 가운데 · hw(집터 몫) 가운데 |');
P('|---|---|---|---|---|');
const priceLine = {};
ARMS.forEach((a, i) => {
  const J = a.J; if (!J) { P(`| ${a.k} | 판 없음 | | | |`); return; }
  const N = J.names.length, ix = new Map(J.names.map((n, j) => [n, j]));
  const stP = [], soldP = [], ratio = [], n10 = [], n10bt = [], n10hw = [];
  const j10 = ix.get('농촌10');
  for (const d of J.days) {
    if (d.d < LO || d.d > HI) continue;
    const sold = [];
    for (const t of d.tlw || []) { if (t.ab) continue; const rcv = (t.s && t.s.res === 'wood') ? t.t : (t.b && t.b.res === 'wood') ? t.f : null; const j = ix.get(rcv); if (j != null && d.W[j] && d.W[j].pw != null && d.W[j].pd != null && d.d - d.W[j].pd <= 1) sold.push(d.W[j].pw); }   // 목재를 받은 쪽(s 가 목재면 t · b 가 목재면 f)의 그날 값
    const ms = med(sold); if (ms != null) soldP.push(...sold);
    for (let j = 0; j < N; j++) {
      const W = d.W[j]; if (!W || !(W.st && W.sl) || W.pw == null || W.pd == null || d.d - W.pd > 1) continue;   // 그날(±1) 교역 판단에서 매긴 값만
      stP.push(W.pw); if (ms != null) ratio.push(W.pw / ms);
      if (j === j10) { n10.push(W.pw); n10bt.push(W.bt); n10hw.push(W.hw); }
    }
  }
  priceLine[a.k] = { st: med(stP), sold: med(soldP), ratio: med(ratio), n10: med(n10) };
  P(`| ${a.k} | ${stP.length ? f1(med(stP)) + ` (${stP.length} 마을-날)` : '값 칸 없음'} | ${soldP.length ? f1(med(soldP)) + ` (${soldP.length} 짐)` : '—'} | ${ratio.length ? f1(med(ratio) * 100) + ' %' : '—'} | ${n10.length ? `${f1(med(n10))} · ${f1(med(n10bt))} · ${f1(med(n10hw))}` : '—'} |`);
});
P('');
// 수출 남김
P('수출 남김 — 걸린 마을-날(집터 있고 막힘)에 **제 대상이 목재를 싣고 나간** 날 · 양(농촌20 날 463 꼴) · 남 대상이 되사 간 양:');
P('');
P('| 판 | 싣고 나간 마을-날 | 싣고 나간 양 | 되사 간 마을-날 | 되사 간 양 | 농촌20 그런 날(앞 열) |');
P('|---|---|---|---|---|---|');
ARMS.forEach((a) => {
  const J = a.J; if (!J) return;
  const C = J.sigs.map(cls), N = J.names.length, j20 = J.names.indexOf('농촌20');
  let nd = 0, amt = 0, nb = 0, ab = 0; const d20 = [];
  for (const d of J.days) {
    if (d.d < LO || d.d > HI) continue;
    for (let j = 0; j < N; j++) {
      const W = d.W[j]; if (!W || !(W.st && W.sl)) continue;
      let x = 0, y = 0; for (const [k, v] of Object.entries(W.o || {})) { if (C[k] === '제 대상 싣고 나감') x += v; if (C[k] === '남 대상 되사 감') y += v; }
      if (x > 0) { nd++; amt += x; if (j === j20) d20.push(`${d.d}:${f1(x)}`); }
      if (y > 0) { nb++; ab += y; }
    }
  }
  P(`| ${a.k} | ${nd} | ${f1(amt)} | ${nb} | ${f1(ab)} | ${d20.slice(0, 12).join(' · ') || '없음'} |`);
});
P('');

// ── ④ 일 바꿈 줄
P('## ④ 일 바꿈 줄 — 걸린 마을의 고름(`_dbgSwitch` · 10날마다 한 번 · (마을, 고른 날)로 한 번만 셈)');
P('');
P('| 판 | 걸린 마을의 고름 | need=나무꾼 | 그 가운데 나무꾼으로 바꿈 | hold545(얻음 ≤ 잃음) | hold(옛 ×1.3) | 나무꾼 고름 때 저울이 읽은 얻음(가운데) · 잃음(가운데) | 그때 목재 값 가운데 | need 갈래(위 다섯) |');
P('|---|---|---|---|---|---|---|---|---|');
ARMS.forEach((a) => {
  const J = a.J; if (!J) return;
  const N = J.names.length, seen = new Set();
  let n = 0, nl = 0, sl = 0, h5 = 0, h0 = 0; const gain = [], cost = [], pw = [], needs = {};
  for (const d of J.days) {
    if (d.d < LO || d.d > HI) continue;
    for (let j = 0; j < N; j++) {
      const W = d.W[j]; if (!W || !W.sw || !(W.st && W.sl)) continue;
      const key = j + ':' + W.sw[0]; if (seen.has(key)) continue; seen.add(key);
      n++; const need = W.sw[1] || '(없음)', did = W.sw[2] || '';
      needs[need] = (needs[need] || 0) + 1;
      if (need === 'lumberjack') {
        nl++;
        if (did === 'lumberjack') sl++;
        const g = /^hold545\(([\d.]+)<=([\d.]+)\)/.exec(did); if (g) { h5++; gain.push(+g[1]); cost.push(+g[2]); }
        if (/^hold\(/.test(did)) h0++;
        if (W.pw != null) pw.push(W.pw);
      }
    }
  }
  const nt = Object.entries(needs).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `${k} ${v}`).join(' · ');
  P(`| ${a.k} | ${n} | ${nl} | ${sl} | ${h5} | ${h0} | ${gain.length ? f1(med(gain)) + ' · ' + f1(med(cost)) : '—'} | ${pw.length ? f1(med(pw)) : '—'} | ${nt} |`);
});
P('');
P('숲 없는 걸린 마을(land.wood < 0.05 · 100날 넘게 걸림):');
P('');
ARMS.forEach((a, i) => {
  const J = a.J; if (!J) return;
  const lw = {}; for (const d of J.days) if (d.d === LO) J.names.forEach((n, j) => { lw[n] = d.W[j] && d.W[j].lw; });
  const xs = J.names.map((n, j) => [n, M[i].perV[j], lw[n]]).filter(([, s, w]) => s > 100 && (w == null || w < 0.05));
  P(`- ${a.k}: ` + (xs.map(([n, s, w]) => `${n} ${s}날(land.wood ${w})`).join(' · ') || '없음'));
});
P('');
// 나무꾼 econ 평균 — 걸린 마을만
P('걸린 마을(끔에서 200날 넘게 걸린 곳)의 econ 나무꾼 평균 합(날 52 ~ 506): ' + ARMS.map((a, i) => {
  const J = a.J; if (!J) return a.k + ' —';
  const set = new Set(M[0].perV.map((x, j) => (x > 200 ? ARMS[0].J.names[j] : null)).filter(Boolean));
  let s = 0, nd = 0; for (const d of J.days) { if (d.d < LO || d.d > HI) continue; nd++; J.names.forEach((n, j) => { if (set.has(n)) s += (d.W[j] && d.W[j].lj) || 0; }); }
  return `${a.k} ${f1(s / nd)}`;
}).join(' · '));
P('');

// ── ⑦ 표지
P('## 표지(스택 맨 위) → 갈래 — 판마다');
P('');
ARMS.forEach((a) => { if (!a.J) return; P(`- ${a.k}: ` + a.J.sigs.map((s, k) => `${k} \`${s.split(' < ')[0]}\`=${cls(s)}`).join(' · ')); });
P('');
fs.writeFileSync(path.join(__dirname, 'table.json'), JSON.stringify({ M: M.map((m) => m && { ...m, perV: undefined }), priceLine }, null, 1));
process.stdout.write(out.join('\n') + '\n');
