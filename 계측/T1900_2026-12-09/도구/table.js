// @harness-only — T1900 표: ⓞ O_OFF(끔) ↔ ㉮ A_JOB(T1545_JOB_SCALE=1) ↔ ㉰ C_K2(㉮ + ⓚ₂) · 시드 42 · 510날 · T1684 진단판 판틀
// 쓰기: node table.js > ../표.md
// 읽는 것: runs/<TAG>/pop.json(t1684 목재 탐침 · T1684_SW=1 · ★T1900 마을 누계 fdd/ndd/emg/dtt) · <판>/<TAG>-42.fd-deaths.json · <판>/<TAG>-42.json
const fs = require('fs'), path = require('path');
const SCR = '/tmp/claude-0/-home-user-Mini/b974b8f6-c501-5b5c-a220-25e315e676d5/scratchpad/t1900';
const C = require(path.join(__dirname, '../../../server/calendar'));
const ARMS = [['ⓞ 끔', 'O_OFF'], ['㉮ 저울', 'A_JOB'], ['㉰ 저울 + ⓚ₂', 'C_K2']].map(([k, t]) => ({ k, t,
  pop: path.join(__dirname, 'runs', t, 'pop.json'), fd: path.join(SCR, t, `${t}-42.fd-deaths.json`), run: path.join(SCR, t, `${t}-42.json`) }));
const ld = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
for (const a of ARMS) { a.J = ld(a.pop); a.FD = ld(a.fd); a.R = ld(a.run); }
const out = [], P = (s = '') => out.push(s);
const f0 = (x) => (x == null || !isFinite(x) ? '—' : Math.round(x).toLocaleString('en-US'));
const f1 = (x) => (x == null || !isFinite(x) ? '—' : (Math.round(x * 10) / 10).toString());
const LO = 52, HI = 506;
const ymd = (d) => { const t = C.dateOf(d); return `${t.year}년 ${t.month}/${t.dom}`; };
const season = (d) => { const m = C.dateOf(d).month; return m >= 3 && m <= 5 ? '봄' : m <= 8 && m >= 6 ? '여름' : m >= 9 && m <= 11 ? '가을' : '겨울'; };

function firstHouse(J, j) { let prev = null; for (const d of J.days) { if (d.d >= LO && prev != null && d.hs[j] > prev) return d.d; prev = d.hs[j]; } return null; }
function metrics(a) {
  const J = a.J; if (!J) return null;
  const N = J.names.length, m = { stDays: 0, perV: new Array(N).fill(0), ljSum: 0, nDays: 0, births: 0, first: {} };
  for (const d of J.days) {
    for (const x of d.bn || []) m.births += x;
    if (d.d < LO || d.d > HI) continue;
    m.nDays++;
    for (let j = 0; j < N; j++) { const W = d.W[j]; if (!W) continue; m.ljSum += W.lj || 0; if (W.st && W.sl) { m.stDays++; m.perV[j]++; } }
  }
  m.over200 = m.perV.filter((x) => x > 200).length;
  for (const n of ['농촌10', '농촌20']) m.first[n] = firstHouse(J, J.names.indexOf(n));
  const last = J.days[J.days.length - 1];
  m.lastDay = last.d; m.pop = last.pop; m.dead = last.dead;
  m.emptyV = last.vp.map((x, j) => (x === 0 ? J.names[j] : null)).filter(Boolean);
  m.fdV = last.W.map((W, j) => [J.names[j], W.fdd | 0]).filter((x) => x[1] > 0).sort((x, y) => y[1] - x[1]);
  m.fdSumV = m.fdV.reduce((s, x) => s + x[1], 0);
  m.emg = last.W.reduce((s, W) => s + (W.emg | 0), 0);
  m.starve = a.FD ? a.FD.fdDeadTot : null;
  m.body = a.R && a.R.bodyExit ? a.R.bodyExit : null;
  m.ljMean = m.ljSum / m.nDays;
  return m;
}
const M = ARMS.map(metrics);
const col = (f) => ARMS.map((a, i) => (M[i] ? f(M[i], a) : '판 없음')).join(' | ');

P('# T1900 표 — ⓞ 끔 ↔ ㉮ 저울 ↔ ㉰ 저울 + ⓚ₂ (시드 42 · 510날 · T1684 진단판 판틀 · 길 손잡이 끔 · main 코드)');
P('');
P('㉮ = `T1545_JOB_SCALE=1` · ㉰ = ㉮ + `T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1`. 날 줄 ' + LO + ' ~ ' + HI + ' 은 T1722 §3 과 같은 칸.');
P('');
P(`| 잣대 | ${ARMS.map((a) => a.k).join(' | ')} |`);
P('|---|---|---|---|');
P(`| 집터 걸린 마을-날(날 ${LO} ~ ${HI}) | ${col((m) => f0(m.stDays))} |`);
P(`| 200날 넘게 걸린 마을 / 51 | ${col((m) => m.over200)} |`);
for (const n of ['농촌10', '농촌20']) P(`| ${n} 첫 집 끝난 날 | ${col((m) => m.first[n] ?? '510 안에 없음')} |`);
P(`| 세계 econ 나무꾼 평균 합(날 ${LO} ~ ${HI}) | ${col((m) => f1(m.ljMean))} |`);
P(`| 날 510 사람(마지막 줄 날) | ${col((m) => `${f0(m.pop)} (날 ${m.lastDay})`)} |`);
P(`| 출생(새 몸 bn 합 — 마을 사이 옮김은 같은 객체라 안 셈) | ${col((m) => f0(m.births))} |`);
P(`| 굶어 죽음 fdDeadTot (마을 수 · 마을 fdd 합) | ${col((m) => `${m.starve ?? '—'} (${m.fdV.length} · ${m.fdSumV})`)} |`);
P(`| 몸 죽음 굶음 · 늙음 · 싸움 · 도적 굶음 | ${col((m) => (m.body ? `${m.body.died.starve} · ${m.body.died.old} · ${m.body.died.war} · ${m.body.died.bandit_starve}` : '—'))} |`);
P(`| 빈 마을(날 510) | ${col((m) => (m.emptyV.length ? `${m.emptyV.length} (${m.emptyV.join(' · ')})` : '0'))} |`);
P(`| 떠남 econ _emigTot 합 · 몸 걸어 나감(move) | ${col((m) => `${f0(m.emg)} · ${m.body ? f0(m.body.walk.move) : '—'}`)} |`);
P(`| 사람 > K 인 마을-날 | ${col(() => '못 잼(아래)')} |`);
P('');
P('사람 > K: 출생 K 는 `economy-sim.js` 출생 줄의 지역값(`const K = Math.max(POP_MIN, Kraw)`)이라 마을에 남지 않는다 · 탐침 `K`(`_t341K`)는 서버 쪽 다른 칸으로 이 판틀에서 늘 null — 제품 코드 0 줄이라 못 잼(회부).');
P('');
P('굶어 죽은 마을(fdd 누계): ' + ARMS.map((a, i) => (M[i] ? `${a.k} ${M[i].fdV.map(([n, x]) => `${n} ${x}`).join(' · ') || '없음'}` : '')).join(' / '));
P('');
P('걸린 날 많은 마을(위 열): ' + ARMS.map((a, i) => (M[i] ? `${a.k} ` + a.J.names.map((n, j) => [n, M[i].perV[j]]).sort((x, y) => y[1] - x[1]).slice(0, 10).map(([n, x]) => `${n} ${x}`).join(' · ') : '')).join(' / '));
P('');

// 귀속: 마을 fdd 가 오른 날마다 한 줄 — 마을 · 날(달력) · 죽은 수 · 그날 사람 · 곳간 먹을 것 날치(fd ÷ 사람 · 하루 소비 1.0) · 지난 60날 사람 % · 지난 60날 농부 수 변화 · 그 마을 첫 집 날
function attrib(a) {
  const J = a.J; if (!J) return null; const N = J.names.length, byD = new Map(J.days.map((d) => [d.d, d]));
  const rows = [], per = {};
  let prev = null;
  for (const d of J.days) {
    if (prev) for (let j = 0; j < N; j++) {
      const k = (d.W[j].fdd | 0) - (prev.W[j].fdd | 0); if (k <= 0) continue;
      const b = byD.get(d.d - 60) || J.days[0];
      const p = d.vp[j], p60 = b.vp[j], f60 = (b.W[j].cnt && b.W[j].cnt.farmer) | 0, f = (d.W[j].cnt && d.W[j].cnt.farmer) | 0;
      rows.push({ n: J.names[j], d: d.d, k, p, fd: d.W[j].fd, fdDays: p > 0 ? d.W[j].fd / p : null, g60: p60 > 0 ? 100 * (p - p60) / p60 : null, df: f - f60, f, f60, fh: firstHouse(J, j) });
      const q = per[J.names[j]] || (per[J.names[j]] = { k: 0, d0: d.d, d1: d.d, seas: {}, fh: firstHouse(J, j), g: [], df: [] });
      q.k += k; q.d1 = d.d; q.seas[season(d.d)] = (q.seas[season(d.d)] || 0) + k; q.g.push(rows[rows.length - 1].g60); q.df.push(rows[rows.length - 1].df);
    }
    prev = d;
  }
  return { rows, per };
}
for (const [i, a] of ARMS.entries()) {
  const A = attrib(a); if (!A) continue;
  P(`## 귀속 — ${a.k} (마을 fdd 가 오른 날마다 · 죽음 ${A.rows.reduce((s, r) => s + r.k, 0)})`);
  P('');
  const ps = Object.entries(A.per).sort((x, y) => y[1].k - x[1].k);
  const allSeas = {}; for (const [, q] of ps) for (const [s, x] of Object.entries(q.seas)) allSeas[s] = (allSeas[s] || 0) + x;
  P(`마을 ${ps.length} · 철: ${Object.entries(allSeas).map(([s, x]) => `${s} ${x}`).join(' · ') || '없음'}`);
  P('');
  if (ps.length) {
    P('| 마을 | 굶어 죽음 | 첫 날 ~ 끝 날(달력) | 철 | 그 마을 첫 집 날 | 지난 60날 사람 % (가운데) | 지난 60날 농부 변화(가운데) |');
    P('|---|---|---|---|---|---|---|');
    const md = (xs) => { const s = xs.filter((x) => x != null).sort((p, q) => p - q); return s.length ? s[s.length >> 1] : null; };
    for (const [n, q] of ps) P(`| ${n} | ${q.k} | ${q.d0} ~ ${q.d1} (${ymd(q.d0)} ~ ${ymd(q.d1)}) | ${Object.entries(q.seas).map(([s, x]) => `${s} ${x}`).join(' · ')} | ${q.fh ?? '없음'} | ${f1(md(q.g))} | ${f1(md(q.df))} |`);
    P('');
    P('<details><summary>날마다 줄</summary>');
    P('');
    P('| 마을 | 날 | 죽음 | 그날 사람 | 곳간 먹을 것 · 날치 | 지난 60날 사람 % | 농부 60날 전 → 그날 | 첫 집 날 |');
    P('|---|---|---|---|---|---|---|---|');
    for (const r of A.rows) P(`| ${r.n} | ${r.d} (${ymd(r.d)}) | ${r.k} | ${r.p} | ${f1(r.fd)} · ${f1(r.fdDays)} | ${f1(r.g60)} | ${r.f60} → ${r.f} | ${r.fh ?? '없음'} |`);
    P('');
    P('</details>');
    P('');
  }
}
fs.writeFileSync(path.join(__dirname, 'table.json'), JSON.stringify(M.map((m, i) => m && { arm: ARMS[i].t, ...m, perV: undefined })));
process.stdout.write(out.join('\n') + '\n');
