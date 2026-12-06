// T1728 표 — 새 판 0 · T1697 490날 원자료(계측/T1697_2026-12-06/r490)만. node tab28.js <판 폴더> [팔=h] > tab28-h.md
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const dir = process.argv[2], A = process.argv[3] || 'h';
const gz = (f) => { const p = path.join(dir, f); return fs.existsSync(p) ? fs.readFileSync(p) : zlib.gunzipSync(fs.readFileSync(p + '.gz')); };
const lines = (f) => gz(f).toString('utf8').trim().split('\n').map(JSON.parse);
const R = JSON.parse(gz(`t1655-${A}-1020.json`)), HJ = JSON.parse(gz(`${A}.d/${A}.json`));
const D79 = lines(`t1655-${A}-1020.days79.jsonl`), DL = lines(`t1655-${A}-1020.days.jsonl`);
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const med = (a) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN; };
const out = []; const P = (s) => out.push(s);
// 날 줄 [id, 인구, econ 농부, 곳간 fe, 죽음, 굶음 죽음, 늙음, 떠남, 출생, 밭 칸](누계)
const dl = new Map(); for (const l of DL) { const m = new Map(); for (const r of l.rows) m.set(r[0], r); dl.set(l.day, m); }
const last = DL[DL.length - 1].day;
const row = (d, v) => { const m = dl.get(d); return m ? m.get(v) : null; };
// days79: v 줄 [vid, N, R, Rkg, 몸 농부, 몸수확, 몸심음, 김, 물, 방제, 그 밖, 인구, 곳간 fe, dP, hunger, gated(집 문), 문들, 라벨, 밭 칸] · f {vid:{태그:클래스:[들어옴, 나감]}}
const d79 = new Map(); for (const d of D79) { const m = new Map(); for (const r of d.v) m.set(r[0], r); d79.set(d.day, { m, f: d.f || {} }); }
const V = [...dl.get(1).keys()].sort((a, b) => a - b);
const name = (v) => (HJ.names || [])[v - 1] || String(v);
// 날 · 마을 흐름(fe): 거둠(harvB) · 먹음(eat) · 실어 보냄/들여옴(trade) · 썩음(spoil) · 그 밖 들어옴(prod · hunt · forage · fish · untag)
function flow(d, v) { const o = { harv: 0, eat: 0, tin: 0, tout: 0, spoil: 0, oin: 0, oout: 0, tinG: 0 }; const x = d79.get(d); if (!x) return o; const F = x.f[v] || {};
  for (const k in F) { const [t, c] = k.split(':'), [i, u] = F[k];
    if (t === 'harvB') { o.harv += i; o.oout += u; } else if (t === 'eat') { o.eat += u; o.oin += i; } else if (t === 'trade') { o.tin += i; o.tout += u; if (c === 'g') o.tinG += i; } else if (t === 'spoil') { o.spoil += u; o.oin += i; } else { o.oin += i; o.oout += u; } }
  return o; }
// 씨(몸 수확 줄 ev[15] = 이 수확에서 떼어 둔 씨 kg · 곳간 fe 에 안 든다)
const seedKg = new Map(); for (const e of R.ev || []) { const k = e[1] + ':' + e[4]; seedKg.set(k, (seedKg.get(k) || 0) + (+e[15] || 0)); }
const harvDays = new Map(); for (const e of R.ev || []) { const a = harvDays.get(e[1]) || harvDays.set(e[1], []).get(e[1]); a.push(e[4]); }
const nextHarv2 = (v, d) => { const a = (harvDays.get(v) || []).filter((x) => x > Math.max(d, 360)).sort((x, y) => x - y); return a.length ? a[0] : null; };   // 둘째 해 첫 거둠(날 360 뒤)
const nextHarv = (v, d) => { const a = (harvDays.get(v) || []).filter((x) => x > d).sort((x, y) => x - y); return a.length ? a[0] : null; };
// 굶은 마을 = 날 361 ~ 450 에 굶어 죽음이 난 마을
const st = (v, a, b) => (row(b, v) ? row(b, v)[5] : 0) - (row(a - 1, v) ? row(a - 1, v)[5] : 0);
const STV = V.filter((v) => st(v, 361, 450) > 0), OKV = V.filter((v) => !STV.includes(v));
const popAt = (d, vs) => vs.reduce((s, v) => s + ((row(d, v) || [0, 0])[1]), 0);
P(`# T1728 표 — 원자료 ${dir} · 팔 ${A} · 날 1 ~ ${last} (새 판 0 · 제품 코드 0)`);
P(`\n굶은 마을(날 361 ~ 450 굶어 죽음 > 0) ${STV.length}곳 · 날 360 사람 ${fmt(popAt(360, STV))} · 그 마을 굶어 죽음 ${fmt(STV.reduce((s, v) => s + st(v, 361, 450), 0))} ↔ 안 굶은 마을 ${OKV.length}곳 · 사람 ${fmt(popAt(360, OKV))}`);
P(`굶은 마을: ${STV.map((v) => `${v}(${name(v)})`).join(' · ')}`);
P(`빈 마을(판 요약 emptyDay): ${V.filter((v) => HJ.emptyDay && HJ.emptyDay[v - 1] != null).map((v) => `${v}(${name(v)} · 날 ${HJ.emptyDay[v - 1]})`).join(' · ')}`);
{ let maxPer = 0; for (let d = 2; d <= last; d++) for (const v of V) { const a = row(d, v), b = row(d - 1, v); if (a && b) maxPer = Math.max(maxPer, a[5] - b[5]); } P(`(한 마을 하루 굶어 죽음 최대 ${maxPer} — 굶는 마을-날 = 굶어 죽은 날 줄)`); }
// ── 1. 곳간 장부 (날 181 ~ 450 · 10날 묶음) ─────
P('\n## 1. 굶은 마을 ↔ 안 굶은 마을 곳간 장부 (날 181 ~ 450 · 10날 묶음 · fe = 식량 환산)');
P('세금 · 마을 금고 칸: 원자료에 없음(장부 태그는 거둠 harvB · 먹음 eat · 교역 trade · 썩음 spoil · 그 밖 prod · hunt · untag). 씨 = 몸 수확 줄에서 떼어 둔 씨 kg(곳간 fe 밖).');
for (const [nm, vs] of [['굶은 마을', STV], ['안 굶은 마을', OKV]]) {
  P(`\n### ${nm} (${vs.length}곳)`);
  P('| 날 | 사람(끝) | 출생 | 굶어 죽음 | 거둠 fe | 먹음 fe | 1인 하루 먹음 | 들여옴 fe | 실어 보냄 fe | 썩음 fe | 그 밖 ± fe | 씨 kg | 끝 곳간 날치(합 ÷ 사람) | 날치 가운데 |'); P('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (let a = 181; a <= 450; a += 10) { const b = a + 9; const s = { harv: 0, eat: 0, tin: 0, tout: 0, spoil: 0, oth: 0, seed: 0, pd: 0 };
    for (let d = a; d <= b; d++) for (const v of vs) { const f = flow(d, v); s.harv += f.harv; s.eat += f.eat; s.tin += f.tin; s.tout += f.tout; s.spoil += f.spoil; s.oth += f.oin - f.oout; s.seed += seedKg.get(v + ':' + d) || 0; s.pd += (row(d, v) || [0, 0])[1]; }
    const pop = popAt(b, vs), fe = vs.reduce((x, v) => x + (row(b, v) || [0, 0, 0, 0])[3], 0);
    const born = vs.reduce((x, v) => x + (row(b, v) || [])[8] - (row(a - 1, v) || [])[8], 0), sd = vs.reduce((x, v) => x + st(v, a, b), 0);
    const gm = med(vs.map((v) => { const r = row(b, v); return r && r[1] > 0 ? r[3] / r[1] : null; }));
    P(`| ${a} ~ ${b} | ${fmt(pop)} | ${fmt(born)} | ${fmt(sd)} | ${fmt(s.harv)} | ${fmt(s.eat)} | ${(s.eat / s.pd).toFixed(2)} | ${fmt(s.tin)} | ${fmt(s.tout)} | ${fmt(s.spoil)} | ${fmt(s.oth)} | ${fmt(s.seed)} | ${(fe / pop).toFixed(1)} | ${fmt(gm, 1)} |`); }
}
// 꼭대기 → 0 (굶은 마을마다)
P('\n### 굶은 마을마다: 가을 거둠 뒤 곳간 꼭대기(날 181 ~ 360) → 0 까지');
P('바닥 = 곳간 날치 < 1 인 첫 날(없으면 날 450 의 값). 다음 거둠 = 날 360 뒤 첫 몸 수확 날(ev · 둘째 해 거둠 — 가을걷이 꼬리는 뺌 · 그 전에 빈 마을은 세계 가운데 날 455 로 셈). 까닭 몫은 꼭대기 → 바닥 사이 나간 fe 합(먹음 · 실어 보냄 · 썩음)을 100 으로:');
P('먹음은 꼭대기 날 사람 수로 먹었을 몫(먹음 × 꼭대기 사람 ÷ 그날 사람)과 늘어난 사람 몫으로 가른다. "처음부터 모자람" = 1 − 꼭대기 날치 ÷ 꼭대기에서 다음 거둠까지 날(꼭대기 사람 · 들고남 0 으로 쳐도 모자란 몫).');
P('| 마을 | 꼭대기 날 · 날치 · 사람 | 바닥 날 · 사람 | 다음 거둠 날(꼭대기에서 ○날) | 나간 fe | 먹음(꼭대기 사람) | 먹음(늘어난 사람) | 실어 보냄 | 썩음 | 들어옴(거둠 · 들여옴 · 그 밖) | 처음부터 모자람 | 꼭대기 → 바닥 출생 | 씨 kg |'); P('|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
const AGG = { botFe: 0, tinS: 0, out: 0, e0: 0, e1: 0, tout: 0, spoil: 0, inn: 0, shortW: 0, peakFe: 0, need: 0, born: 0, seed: 0 }; const PK = [];
for (const v of STV) { let pk = 181, pv = -1; for (let d = 181; d <= 360; d++) { const r = row(d, v); if (r && r[1] > 0 && r[3] / r[1] > pv) { pv = r[3] / r[1]; pk = d; } }
  const p0 = row(pk, v)[1]; let bt = null; for (let d = pk; d <= 450; d++) { const r = row(d, v); if (r && (r[1] === 0 || r[3] / r[1] < 1)) { bt = d; break; } } const be = bt || 450;
  const nh = nextHarv2(v, pk); const s = { e0: 0, e1: 0, tout: 0, spoil: 0, inn: 0, seed: 0 };
  for (let d = pk + 1; d <= be; d++) { const f = flow(d, v), r = row(d, v), pp = r ? r[1] : p0; const sh = pp > 0 ? Math.min(1, p0 / pp) : 1; s.e0 += f.eat * sh; s.e1 += f.eat * (1 - sh); s.tout += f.tout; s.spoil += f.spoil; s.inn += f.harv + f.tin + (f.oin - f.oout); s.tin = (s.tin || 0) + f.tin; s.seed += seedKg.get(v + ':' + d) || 0; }
  const tot = s.e0 + s.e1 + s.tout + s.spoil, gap = (nh || 455) - pk, short = gap ? Math.max(0, 1 - pv / gap) : null;
  const born = (row(be, v) || [])[8] - row(pk, v)[8];
  PK.push({ v, pk, pv, gap });
  AGG.out += tot; AGG.e0 += s.e0; AGG.e1 += s.e1; AGG.tout += s.tout; AGG.spoil += s.spoil; AGG.inn += s.inn; AGG.peakFe += pv * p0; AGG.need += gap ? gap * p0 : 0; AGG.born += born; AGG.seed += s.seed; AGG.tinS += s.tin; AGG.botFe += (row(be, v) || [0, 0, 0, 0])[3];
  const pc = (x) => tot > 0 ? (100 * x / tot).toFixed(0) + ' %' : '-';
  P(`| ${v} ${name(v)} | ${pk} · ${pv.toFixed(1)} · ${p0} | ${bt ? bt : '없음(450)'} · ${(row(be, v) || [])[1]} | ${nh ?? '없음(455 로 셈)'} (${gap}) | ${fmt(tot)} | ${pc(s.e0)} | ${pc(s.e1)} | ${pc(s.tout)} | ${pc(s.spoil)} | ${fmt(s.inn)} | ${short == null ? '-' : (100 * short).toFixed(0) + ' %'} | ${born} | ${fmt(s.seed)} |`); }
{ const pc = (x) => (100 * x / AGG.out).toFixed(1) + ' %';
  P(`\n**굶은 마을 합:** 나간 fe ${fmt(AGG.out)} = 먹음(꼭대기 사람) ${pc(AGG.e0)} · 먹음(늘어난 사람) ${pc(AGG.e1)} · 실어 보냄 ${pc(AGG.tout)} · 썩음 ${pc(AGG.spoil)} · 같은 사이 들어옴 ${fmt(AGG.inn)} fe · 꼭대기 곳간 합 ${fmt(AGG.peakFe)} fe ↔ 꼭대기 사람 × 다음 거둠까지 날 ${fmt(AGG.need)} fe → 처음부터 모자람 ${(100 * (1 - AGG.peakFe / AGG.need)).toFixed(1)} % · 꼭대기 → 바닥 출생 ${AGG.born} · 씨 ${fmt(AGG.seed)} kg`);
  const drop = AGG.peakFe - AGG.botFe, netT = AGG.tout - AGG.tinS, othIn = AGG.inn - AGG.tinS; const pd = (x) => (100 * x / drop).toFixed(1) + ' %';
  P(`**곳간이 줄어든 양(꼭대기 합 − 바닥 합) ${fmt(drop)} fe 의 까닭 몫(순):** 먹음(꼭대기 사람) ${pd(AGG.e0)} · 먹음(늘어난 사람) ${pd(AGG.e1)} · 순 실어 보냄(실어 보냄 ${fmt(AGG.tout)} − 들여옴 ${fmt(AGG.tinS)}) ${pd(netT)} · 썩음 ${pd(AGG.spoil)} · 거둠 · 그 밖 들어옴 −${pd(othIn)} (합 ${(100 * (AGG.e0 + AGG.e1 + netT + AGG.spoil - othIn) / drop).toFixed(1)} % — 나머지는 장부 태그 밖 · 분 반올림)`);
  P(`꼭대기 날치 가운데 ${med(PK.map((x) => x.pv)).toFixed(1)} ↔ 꼭대기에서 다음 거둠까지 가운데 ${med(PK.map((x) => x.gap))}날 · 꼭대기 날 가운데 ${med(PK.map((x) => x.pk))}`); }
// 안 굶은 마을의 같은 셈(견줌)
{ const pv = [], gp = []; for (const v of OKV) { let pk = 181, m = -1; for (let d = 181; d <= 360; d++) { const r = row(d, v); if (r && r[1] > 0 && r[3] / r[1] > m) { m = r[3] / r[1]; pk = d; } } if (m < 0) continue; pv.push(m); const nh = nextHarv2(v, pk); if (nh) gp.push(nh - pk); }
  P(`안 굶은 마을(견줌): 꼭대기 날치 가운데 ${med(pv).toFixed(1)} ↔ 다음 거둠까지 가운데 ${med(gp)}날`); }
// ── 2. 곡식이 왜 안 왔나 ─────
P('\n## 2. 날 331 ~ 450: 굶는 마을에 곡식이 왜 안 왔나');
const cen = new Map(); for (const k in R.cells) { const [v, xy] = k.split(':'), [x, y] = xy.split(',').map(Number), c = cen.get(+v) || cen.set(+v, [0, 0, 0]).get(+v); c[0] += x; c[1] += y; c[2]++; }
const dist = (a, b) => { const p = cen.get(a), q = cen.get(b); return p && q ? Math.hypot(p[0] / p[2] - q[0] / q[2], p[1] / p[2] - q[1] / q[2]) : NaN; };
{ let vd = 0, vdIn = 0, inFe = 0, inG = 0, rich = [], dN = [], dR = [], outFe = 0;
  for (let d = 331; d <= 450; d++) { const rv = V.filter((v) => { const r = row(d, v); return r && r[1] > 0 && r[3] / r[1] >= 60; });
    for (const v of V) { const r = row(d, v); if (!r || !(r[1] > 0) || r[3] / r[1] >= 1) continue; vd++; const f = flow(d, v); if (f.tin > 0) vdIn++; inFe += f.tin; inG += f.tinG; outFe += f.tout; rich.push(rv.length);
      const ds = rv.filter((u) => u !== v).map((u) => dist(u, v)).filter(isFinite).sort((x, y) => x - y); if (ds.length) dN.push(ds[0]); } }
  P(`- 곳간 날치 < 1 인 마을-날 ${fmt(vd)} · 그중 교역으로 먹을 것이 든 날 ${fmt(vdIn)}(${(100 * vdIn / vd).toFixed(1)} %) · 든 양 ${fmt(inFe)} fe(곡식 ${fmt(inG)}) = 마을-날당 ${(inFe / vd).toFixed(1)} fe · 같은 마을-날 실어 보냄 ${fmt(outFe)} fe`);
  P(`- 그날 곳간 60날치 넘는 마을 수 가운데 ${med(rich)}곳 · 가장 가까운 넉넉한 마을까지 가운데 ${fmt(med(dN))}칸(밭 칸 무게중심 · 세계 좌표 칸)`);
  P('- 짐(캐러밴) 수 · 떠날 때 값 · 남는 값: 원자료에 없음(이 판틀 관찰기는 마을 곳간 들고남만 태그로 남긴다 — 짐 한 대 줄 없음).');
  P('- 굶는 마을이 맞바꿀 것(먹을 것 아닌 곳간): 원자료에 없음(마을별 곳간 칸은 식량 환산 품목만 · 세계 합 `stor` 만 있다).'); }
// 굶은 마을의 교역 들고남(날 331 ~ 450)
P('\n| 굶은 마을 | 331 ~ 450 굶어 죽음 | 들여옴 fe | 실어 보냄 fe | 들여옴 > 0 인 날 | 가장 가까운 넉넉한(날 390 · 60날치) 마을 · 거리 |'); P('|---|---:|---:|---:|---:|---|');
for (const v of STV) { let ti = 0, to = 0, n = 0; for (let d = 331; d <= 450; d++) { const f = flow(d, v); ti += f.tin; to += f.tout; if (f.tin > 0) n++; }
  const rv = V.filter((u) => u !== v && row(390, u) && row(390, u)[1] > 0 && row(390, u)[3] / row(390, u)[1] >= 60).map((u) => [u, dist(u, v)]).sort((a, b) => a[1] - b[1]);
  P(`| ${v} ${name(v)} | ${st(v, 331, 450)} | ${fmt(ti)} | ${fmt(to)} | ${n} | ${rv.length ? `${rv[0][0]} ${name(rv[0][0])} · ${fmt(rv[0][1])}` : '없음'} |`); }
// ── 3. 가을 · 겨울 출생 ─────
P('\n## 3. 가을 · 겨울 출생(굶은 마을 · 날 213 ~ 360) ↔ 출생 문');
P(`켜진 출생 장치(관찰기 flags · 판 knobs): ${Object.entries((R.t79 && R.t79.flags) || {}).map(([k, x]) => `${k}=${x}`).join(' · ')}`);
{ const vs = STV; let born = 0, vd = 0, shut = 0, part = 0, need = [], gap = [], ratio = [], hgate = 0, bornDays = [];
  for (let d = 213; d <= 360; d++) for (const v of vs) { const x = d79.get(d), r = x && x.m.get(v); if (!r) continue; const a = row(d, v), b = row(d - 1, v); if (!a || !b || !(a[1] > 0)) continue; vd++;
    const g = (r[16] || []).find((q) => q[0] === '1297'); const nd = g ? g[1] : null; need.push(nd); const nh = nextHarv(v, d); if (nh) gap.push(nh - d); if (nd && nh) ratio.push(nd / (nh - d));
    const fe = a[3], thr = (a[1] + 1) * 1 * (nd || 30); const rt = Math.min(1, fe / thr); if (rt <= 0) shut++; else if (rt < 1) part++;
    if (r[15]) hgate++; const bb = a[8] - b[8]; born += bb; if (bb > 0) bornDays.push(fe / a[1]); }
  P(`- 굶은 마을 날 213 ~ 360: 출생 ${born} · 마을-날 ${vd} · 문(T1297 문턱 날 수) 가운데 ${med(need)}날 ↔ 그날부터 다음 몸 거둠까지 가운데 ${med(gap)}날 · 문 ÷ 다음 거둠까지 가운데 ${med(ratio).toFixed(2)}`);
  P(`- 단계 문(T1306) 몫 = 곳간 ÷ ((사람 + 1) × 하루치 × 문턱 날 수) — 하루치 = 1 fe 로 셈(아래 ④ 코드): 닫힘(0) ${(100 * shut / vd).toFixed(1)} % · 깎임(0 ~ 1) ${(100 * part / vd).toFixed(1)} % · 다 열림 ${(100 * (vd - shut - part) / vd).toFixed(1)} % · 집 문 닫힌 날(gated) ${(100 * hgate / vd).toFixed(1)} %`);
  P(`- 출생이 선 날의 곳간 날치 가운데 ${med(bornDays).toFixed(1)}`); }
P('\n| 30날 | 굶은 마을 출생 | 굶어 죽음 | 곳간 날치 가운데 | 문턱 날 수 가운데 | 다음 거둠까지 가운데 |'); P('|---|---:|---:|---:|---:|---:|');
for (let a = 181; a <= 480; a += 30) { const b = Math.min(a + 29, last); let born = 0; const g = [], nd = [], gp = [];
  for (const v of STV) { born += (row(b, v) || [])[8] - (row(a - 1, v) || [])[8]; for (let d = a; d <= b; d++) { const r = row(d, v); if (r && r[1] > 0) g.push(r[3] / r[1]); const x = d79.get(d), q = x && x.m.get(v); const gg = q && (q[16] || []).find((z) => z[0] === '1297'); if (gg) nd.push(gg[1]); const nh = nextHarv(v, d); if (nh) gp.push(nh - d); } }
  P(`| ${a} ~ ${b} | ${born} | ${STV.reduce((s, v) => s + st(v, a, b), 0)} | ${med(g).toFixed(1)} | ${med(nd)} | ${med(gp)} |`); }
// ── 4. 첫 30날 ─────
P('\n## 4. 첫 30날 출생 942 — 날마다(세계)');
P('| 날 | 사람 | 그날 출생 | 곳간 날치(합 ÷ 사람) | 단계 문 몫 가운데(곳간 ÷ (사람 + 1) × 30) | 집 문 닫힌 마을 | dP 합(관찰기 `_dpDebug`) |'); P('|---:|---:|---:|---:|---:|---:|---:|');
for (const d of [1, 2, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60]) { const m = dl.get(d), m0 = dl.get(d - 1); if (!m) continue; let pop = 0, fe = 0, born = 0; const rt = []; for (const [v, r] of m) { pop += r[1]; fe += r[3]; born += r[8] - (m0 && m0.get(v) ? m0.get(v)[8] : 0); rt.push(Math.min(1, r[3] / ((r[1] + 1) * 30))); }
  const x = d79.get(d); let hg = 0, dp = 0; if (x) for (const r of x.m.values()) { if (r[15]) hg++; dp += r[13] || 0; }
  P(`| ${d} | ${fmt(pop)} | ${fmt(born)} | ${(fe / pop).toFixed(1)} | ${med(rt).toFixed(2)} | ${hg} | ${dp.toFixed(1)} |`); }
P(`\n날 365 판 요약(diag365) K 가운데 ${med((HJ.diag365 || []).map((q) => q.K))} · 집 가운데 ${med((HJ.diag365 || []).map((q) => q.housing))} · 사람 가운데 ${med((HJ.diag365 || []).map((q) => q.n))}`);
console.log(out.join('\n'));
// ── 3 덧: 굶은 마을 날 331 ~ 450 출생이 선 날의 곳간 · 단계 문 몫 ─────
{ const b0 = [], b1 = []; let nb = 0, nz = 0; for (let d = 331; d <= 450; d++) for (const v of STV) { const a = row(d, v), b = row(d - 1, v); if (!a || !b) continue; const bb = a[8] - b[8]; if (bb <= 0) continue; nb += bb; const r = b[1] > 0 ? Math.min(1, b[3] / ((b[1] + 1) * 30)) : 0; b0.push(r); b1.push(b[1] > 0 ? b[3] / b[1] : 0); if (b[3] <= 0) nz += bb; }
  console.log(`\n(덧) 굶은 마을 날 331 ~ 450 출생 ${nb} — 그 전날 곳간 날치 가운데 ${med(b1).toFixed(2)} · 단계 문 몫 가운데 ${med(b0).toFixed(3)} · 곳간 0 인 날의 출생 ${nz} (출생 칸 = 관찰기 createNPC 훅의 그 마을 몫 — 출생 밖 몸 만들기가 섞이는지는 원자료로 못 가름)`); }
// ── 1 덧: 1인 하루 들어옴(날 331 ~ 450) 갈래 ─────
for (const [nm, vs] of [['굶은 마을', STV], ['안 굶은 마을', OKV]]) { let pd = 0, h = 0, t = 0, o = 0, e = 0; for (let d = 331; d <= 450; d++) for (const v of vs) { const f = flow(d, v); pd += (row(d, v) || [0, 0])[1]; h += f.harv; t += f.tin - f.tout; o += f.oin - f.oout; e += f.eat; }
  console.log(`(덧) ${nm} 날 331 ~ 450 1인 하루: 거둠 ${(h / pd).toFixed(2)} · 순 교역 ${(t / pd).toFixed(2)} · 그 밖(물고기 · 사냥 · 채집 · prod) ${(o / pd).toFixed(2)} · 먹음 ${(e / pd).toFixed(2)} fe`); }
