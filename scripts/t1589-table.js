#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1589 표 만들기 · 제품 무변 · 읽기만)
// === scripts/t1589-table.js — `lib-t1589-probe.js` 가 쓴 폴더(days.jsonl · summary.json)를 마크다운 표로 ===
//   쓰는 법: node scripts/t1589-table.js <탐침 폴더> [--out <md 파일>]
//   철(계절) = 달력 정본(server/calendar.js — 기상청: 봄 3~5월 · 여름 6~8월 · 가을 9~11월 · 겨울 12~2월 · 게임 0날 = 1년 3월 1일).
//     첫 해 길이: 봄 92 · 여름 92 · 가을 91 · 겨울 90 날(합 365). 철이 바뀌는 날마다 새 묶음(봄1 · 여름1 · 가을1 · 겨울1 · 봄2 …).
const fs = require('fs'), path = require('path');
const DIR = process.argv[2];
if (!DIR) { console.error('쓰는 법: node scripts/t1589-table.js <탐침 폴더> [--out <md>]'); process.exit(2); }
const oi = process.argv.indexOf('--out');
const Cal = require(path.join(__dirname, '..', 'server', 'calendar'));
const KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
const S = JSON.parse(fs.readFileSync(path.join(DIR, 'summary.json'), 'utf8'));
const rows = fs.readFileSync(path.join(DIR, 'days.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
const V = rows.filter((r) => r.t === 'v'), D = rows.filter((r) => r.t === 'd');
const CATS = S.cats, FUN = S.funnelCols;

// 철 묶음
const seasonOf = (() => { const memo = new Map(); let idx = 0, prev = null; const lab = [];
  return (day) => { if (memo.has(day)) return memo.get(day); const nm = Cal.seasonOf(day); return nm; }; })();
function seasonGroups(days) {
  const sorted = [...new Set(days)].sort((a, b) => a - b), g = new Map(), cnt = {}; let prev = null, cur = null;
  for (const d of sorted) { const nm = Cal.seasonOf(d); if (nm !== prev) { cnt[nm] = (cnt[nm] || 0) + 1; cur = KO[nm] + cnt[nm]; prev = nm; } g.set(d, cur); }
  return g;
}
const allDays = V.map((r) => r.d), SG = seasonGroups(allDays);
const seasonKeys = [...new Set([...SG.values()])];
const pct = (a, b) => (b > 0 ? (100 * a / b).toFixed(1) + '%' : '-');
const f = (x, n = 2) => (x == null || !isFinite(x) ? '-' : (+x).toFixed(n));
const md = [];
const P = (s = '') => md.push(s);
const table = (head, body) => { P('| ' + head.join(' | ') + ' |'); P('|' + head.map(() => '---').join('|') + '|'); for (const r of body) P('| ' + r.join(' | ') + ' |'); P(); };

P(`# T1589 탐침 표 — ${path.basename(path.resolve(DIR))}`);
P(`마지막 날 ${S.lastDay} · 사냥꾼 몸날 ${S.bodyDays} · 탐침 벽시계 ${S.wallSec}s(가상 시계 아님) · 오류 ${S.err && S.err.n} · 시간 덮음(생활층이 센 몫) ${S.timeCoverageRaw}`);
P(`철 길이(첫 해): 봄 92 · 여름 92 · 가을 91 · 겨울 90 날 — \`server/calendar.js\` 기상청 달 기준(봄 3~5월 · 여름 6~8월 · 가을 9~11월 · 겨울 12~2월 · 0날 = 3월 1일). 관측한 철 묶음: ${seasonKeys.join(' · ')}`);
P();

// 1) 깔때기
P('## 1. 사냥꾼 몸날 깔때기(가장 멀리 간 단계 · 앞 단계를 품는다)');
P('나섬 = 경계 자리에서 300px 넘게 감 또는 닿음(일터가 집 300px 안인 몸 포함) · 닿음 = 사냥판이 몸을 쥠(900px) 또는 생활층 표식 · 봄 = 먹잇감 표적 쥠 · 쫓음 = 접근/잠행/추적 · 잡음 = 쓰러뜨린 마리>0 · 넣음 = 잡고 그날 몫이 열려 있어 곳간에 듦.');
P();
const label = { n: '사냥꾼 몸날', out: '나섬', at: '닿음', see: '봄', chase: '쫓음', kill: '잡음', put: '넣음' };
function funRow(name, fun) { return [name, ...fun.map((x, i) => i === 0 ? String(x) : `${x} (${pct(x, fun[0])})`)]; }
table(['', ...FUN.map((k) => label[k] || k)], [funRow('전체', S.funnel)]);
{
  const st = S.funnel, steps = [];
  for (let i = 1; i < st.length; i++) steps.push([`${label[FUN[i - 1]]} → ${label[FUN[i]]}`, pct(st[i], st[i - 1])]);
  P('단계 건너기(앞 단계 대비):'); P(); table(['단계', '비'], steps);
}
{ // 철 별
  const by = new Map();
  for (const r of V) { const k = SG.get(r.d); let a = by.get(k); if (!a) by.set(k, a = Array(FUN.length).fill(0)); r.fun.forEach((x, i) => { a[i] += x; }); }
  P('철 별:'); P(); table(['철', ...FUN.map((k) => label[k] || k)], seasonKeys.map((k) => funRow(k, by.get(k) || Array(FUN.length).fill(0))));
}
P('떨어진 까닭(그 몸날이 멈춘 단계):'); P();
{ const tot = Object.values(S.reasons).reduce((a, b) => a + b, 0); table(['까닭', '몸날', '비'], Object.entries(S.reasons).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, n, pct(n, tot)])); }
P(`일터가 집 300px 안이라 멀리 안 가고 닿은 몸날: ${S.atWithin300pxOfHome}`); P(); P(`깔때기 앞뒤 어긋남(뒤 단계가 켜졌는데 앞 단계가 꺼진 몸날): ${S.nonMonotone.total} ${JSON.stringify(S.nonMonotone.by)} · 잡은 마리(열린 몫) 합 ${S.killOpenSum} vs 곳간에 든 마리 합 ${S.putAnimalsSum} · 어긋난 마을날 ${S.killVsPutMismatchDays}`);
P();
{ // 마을별(몸날 많은 순 위 12)
  const pv = Object.entries(S.perVillage).sort((a, b) => b[1].fun[0] - a[1].fun[0]);
  P('마을별 깔때기(몸날 많은 12곳):'); P();
  table(['마을', ...FUN.map((k) => label[k] || k), '주된 까닭'], pv.slice(0, 12).map(([nm, o]) => { const top = Object.entries(o.reasons).sort((a, b) => b[1] - a[1])[0]; return [nm, ...funRow('', o.fun).slice(1), top ? `${top[0]} ${top[1]}` : '-']; }));
  const withKill = pv.filter(([, o]) => o.fun[5] > 0).length;
  P(`잡음이 한 번이라도 있는 마을 ${withKill} / ${pv.length}`); P();
}

// 2) 시간 쓰임
P('## 2. 사냥꾼 몸 시간 쓰임(몸날 평균 · 게임 시간/일)');
P('home = 집 근처(300px 안 · 잠 · 식사 · 쉼 포함) · to_ground = 나가서 아직 못 닿음 · search 수색 · stalk 접근+잠행 · chase 추적 · retrieve 회수 · butcher 수확(도살) · field_return 판 안 귀환 · ground_other 그 밖 판 안 · walk_home = 닿은 뒤 집 쪽 · rest 요양.');
P();
{
  const by = new Map(); const tot = Array(CATS.length).fill(0); let nb = 0;
  for (const r of V) { const k = SG.get(r.d); let a = by.get(k); if (!a) by.set(k, a = { t: Array(CATS.length).fill(0), n: 0 }); r.tu.forEach((x, i) => { a.t[i] += x; tot[i] += x; }); a.n += r.fun[0]; nb += r.fun[0]; }
  const row = (nm, t, n) => [nm, ...t.map((x) => f(n ? x / n : 0)), f(t.reduce((a, b) => a + b, 0) / (n || 1), 1)];
  table(['', ...CATS, '합'], [row('전체', tot, nb), ...seasonKeys.map((k) => { const a = by.get(k); return row(k, a.t, a.n); })]);
  const bm = S.brainMinutes || {}, bt = Object.values(bm).reduce((a, b) => a + b, 0);
  if (bt > 0) { P('두뇌 걸음이 센 판 안 분(대리가 쥔 몸 · 행동별):'); P(); table(['행동', '분', '비'], Object.entries(bm).sort((a, b) => b[1] - a[1]).map(([k, x]) => [k, f(x, 1), pct(x, bt)])); }
  const lab = S.labelCalls || {}, lt = Object.values(lab).reduce((a, b) => a + b, 0);
  if (lt > 0) { P('판 밖 몸의 생활층 라벨(호출 수):'); P(); table(['라벨', '호출', '비'], Object.entries(lab).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, x]) => [k, x, pct(x, lt)])); }
}

// 3) 짐승
P('## 3. 짐승 쪽 — 무리터(마을 서식지) 합계와 낱낱');
{
  const hc = S.habCols, ix = {}; hc.forEach((c, i) => { ix[c] = i; });
  const vday = new Map(); for (const r of V) { let a = vday.get(r.d); if (!a) vday.set(r.d, a = { hunE: 0, hunB: 0, pop: 0 }); a.hunE += r.hunE; a.hunB += r.hunB; a.pop += r.pop; }
  const dl = D.filter((r) => r.hab);
  const want = dl.filter((r, i) => r.d % 25 === 0 || i === dl.length - 1 || r.d <= 3 && i < 2);
  const sel = [...new Map(want.map((r) => [r.d, r])).values()];
  P('판 전체 합(누계 칸은 그날까지):'); P();
  table(['날', '짐승 몸', 'K 합', '사냥꾼 econ', '몸 사냥꾼', '짐승/사냥꾼(econ)', '태어남', '굶음', '사냥 죽음', '방심 죽음', '깨움', '쫓은 잡음', '인구'], sel.map((r) => {
    const h = r.hab, sum = (c) => h.reduce((a, x) => a + (x[ix[c]] || 0), 0), vd = vday.get(r.d) || { hunE: 0, hunB: 0, pop: 0 };
    return [r.d, sum('bodies'), f(sum('K'), 0), vd.hunE, vd.hunB, f(vd.hunE ? sum('bodies') / vd.hunE : 0, 1), sum('bornCum'), sum('starveCum'), sum('huntedCum'), sum('seenCum'), sum('wakesCum'), sum('killsCum'), vd.pop];
  }));
  const last = dl[dl.length - 1];
  if (last) {
    P(`마지막 표(날 ${last.d}) 무리터 — 짐승 몸 많은 순 12 · 사냥꾼 많은 순 포함:`); P();
    const hv = new Map(); for (const r of V.filter((x) => x.d === last.d)) hv.set(r.v, r);
    const hb = [...last.hab].sort((a, b) => b[ix.bodies] - a[ix.bodies]).slice(0, 12);
    table(['무리터', '짐승 몸', 'K', '칸', '태어남', '굶음', '사냥 죽음', '깨움', '잡음', '쥔 사냥꾼', 'econ 사냥꾼', '짐승/사냥꾼'], hb.map((x) => { const v = hv.get(x[0]); return [x[0], x[ix.bodies], x[ix.K], x[ix.cells], x[ix.bornCum], x[ix.starveCum], x[ix.huntedCum], x[ix.wakesCum], x[ix.killsCum], x[ix.ownedHunters], v ? v.hunE : '-', v && v.hunE ? f(x[ix.bodies] / v.hunE, 1) : '-']; }));
  }
  const st = S.t1393St; if (st) P(`사냥판 셈(끝): 깨움 ${st.wake} · 재움 ${st.sleep} · 사냥 죽음 ${st.hunt} · 방심 죽음 ${st.seen} · 상한 걸림(cap) ${st.cap} · 끊김(cut) ${st.cut} · 도살 ${st.butch} · 사냥꾼 판 분 ${f(st.huntMin, 0)}`); P();
}

// 4) 장부 대 몸
P('## 4. 장부(econ 수식 `_huntOutLast`) 대 몸(경계에서 곳간에 든 고기)');
P('D = 그날 수식이 내던 마을 몫(econ 고기 단위) · 몸 = 그 경계 정산 창에서 `huntToGranary(meat)` 가 돌려준 합 · 비 = 몸/D · 마리 = 곳간에 든 짐승 수 · 굶음 = 굶어 죽은 누계의 철 안 늘어난 몫.');
P();
{
  const by = new Map(), perV = new Map();
  const prevDead = new Map();
  for (const r of V.slice().sort((a, b) => a.d - b.d)) {
    const k = SG.get(r.d); let a = by.get(k); if (!a) by.set(k, a = { D: 0, g: 0, an: 0, hunE: 0, hunB: 0, pop: 0, n: 0, dead: 0 });
    const dd = r.dead - (prevDead.has(r.v) ? prevDead.get(r.v) : 0); prevDead.set(r.v, r.dead);
    a.D += r.D; a.g += r.putG; a.an += r.animals; a.hunE += r.hunE; a.hunB += r.hunB; a.pop += r.pop; a.n++; a.dead += Math.max(0, dd);
    let pv = perV.get(r.v); if (!pv) perV.set(r.v, pv = new Map()); let c = pv.get(k); if (!c) pv.set(k, c = { D: 0, g: 0 }); c.D += r.D; c.g += r.putG;
  }
  table(['철', '마을날', 'D 합', '몸 합', '비', '마리', '평균 인구/마을', '평균 econ 사냥꾼/마을', '평균 몸 사냥꾼/마을', '굶어 죽음'], [...seasonKeys.map((k) => { const a = by.get(k); return [k, a.n, f(a.D, 1), f(a.g, 1), pct(a.g, a.D), a.an, f(a.pop / a.n, 1), f(a.hunE / a.n, 2), f(a.hunB / a.n, 2), a.dead]; })]);
  P('마을 × 철 — 몸/D 비(D 합이 0 이면 -):'); P();
  const vn = [...perV.keys()].sort((a, b) => { const sa = [...perV.get(a).values()].reduce((x, y) => x + y.D, 0), sb = [...perV.get(b).values()].reduce((x, y) => x + y.D, 0); return sb - sa; });
  table(['마을', ...seasonKeys, '전체 D', '전체 몸'], vn.slice(0, 40).map((nm) => { const m = perV.get(nm); let D2 = 0, g2 = 0; const cells = seasonKeys.map((k) => { const c = m.get(k); if (!c) return '-'; D2 += c.D; g2 += c.g; return c.D > 0 ? f(c.g / c.D, 2) : '-'; }); return [nm, ...cells, f(D2, 1), f(g2, 1)]; }));
  if (vn.length > 40) P(`(D 큰 40곳만 · 전체 ${vn.length}곳)`); P();
}
const text = md.join('\n');
if (oi >= 0 && process.argv[oi + 1]) { fs.writeFileSync(process.argv[oi + 1], text + '\n'); console.log('쓴 곳: ' + process.argv[oi + 1]); } else console.log(text);
