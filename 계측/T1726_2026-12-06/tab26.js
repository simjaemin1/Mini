// T1726 표 — 새 판 0 · T1697 490날 원자료(계측/T1697_2026-12-06/r490)만. node tab26.js <판 폴더> [팔=h] > tab26-h.md
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const dir = process.argv[2], A = process.argv[3] || 'h';
const gz = (f) => { const p = path.join(dir, f); return fs.existsSync(p) ? fs.readFileSync(p) : zlib.gunzipSync(fs.readFileSync(p + '.gz')); };
const lines = (f) => gz(f).toString('utf8').trim().split('\n').map(JSON.parse);
const R = JSON.parse(gz(`t1655-${A}-1020.json`));
const D79 = lines(`t1655-${A}-1020.days79.jsonl`), DL = lines(`t1655-${A}-1020.days.jsonl`), T90 = lines(`t1690-${A}-1020.days.jsonl`);
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const med = (a) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN; };
const q25 = (a) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 4)] : NaN; };
const out = [];
const last = DL[DL.length - 1].day;
out.push(`# T1726 표 — 원자료 ${dir} · 팔 ${A} · 날 1 ~ ${last} (새 판 0)`);
// 날 줄: 마을마다 [id, 인구, econ 농부, 곳간 fe, 죽음, 굶음 죽음, 늙음, 떠남, 출생, 밭 칸] (누계 칸은 판 누계)
const dl = new Map(); for (const l of DL) { const m = new Map(); for (const r of l.rows) m.set(r[0], r); dl.set(l.day, m); }
const at = (d) => dl.get(d) || null;
// ── 1. 부팅 ↔ 지난 해를 산 마을 ─────────────────────────
const firstH = new Map(); for (const e of R.ev || []) { const v = e[1], d = e[4]; if (!firstH.has(v) || d < firstH.get(v)) firstH.set(v, d); }
const d1 = at(1), d30 = at(30);
const V = [...d1.keys()];
const rows1 = V.map((v) => { const a = d1.get(v), b = d30.get(v); return { v, pop1: a[1], farm1: a[9], fe1: a[3], pop30: b[1], farm30: b[9], born30: b[8], fh: firstH.get(v) ?? null }; });
const S = (k) => rows1.reduce((s, r) => s + (r[k] || 0), 0);
out.push('\n## 1. 부팅 ↔ 지난 해를 산 마을');
out.push(`- 날 1: 사람 ${fmt(S('pop1'))}(마을마다 ${med(rows1.map((r) => r.pop1))}) · 밭 칸 ${fmt(S('farm1'))} · **사람당 ${(S('farm1') / S('pop1')).toFixed(1)}칸**(마을 가운데 ${med(rows1.map((r) => r.farm1 / r.pop1)).toFixed(1)}) · 곳간 ${(S('fe1') / S('pop1')).toFixed(1)}날치(가운데 ${med(rows1.map((r) => r.fe1 / r.pop1)).toFixed(1)})`);
out.push(`- 날 30: 사람 ${fmt(S('pop30'))}(날 30 까지 출생 ${fmt(S('born30'))}) · 밭 칸 ${fmt(S('farm30'))} · **사람당 ${(S('farm30') / S('pop30')).toFixed(1)}칸**(마을 가운데 ${med(rows1.map((r) => r.farm30 / r.pop30)).toFixed(1)})`);
out.push(`- 첫 몸 거둠 날(마을마다 · 칸 줄 ev): 가운데 ${med(rows1.map((r) => r.fh))} · 가장 이른 ${Math.min(...rows1.map((r) => r.fh ?? Infinity))} · 가장 늦은 ${Math.max(...rows1.map((r) => r.fh ?? -Infinity))}`);
const low = rows1.slice().sort((a, b) => a.farm30 / a.pop30 - b.farm30 / b.pop30).slice(0, 10);
out.push('\n가장 적은 열 마을(날 30 사람당 밭 칸)');
out.push('| 마을 | 날 1 사람 · 밭 칸 · 사람당 | 날 1 곳간 날치 | 날 30 사람 · 밭 칸 · 사람당 | 첫 거둠 날 |'); out.push('|---:|---|---:|---|---:|');
for (const r of low) out.push(`| ${r.v} | ${r.pop1} · ${r.farm1} · ${(r.farm1 / r.pop1).toFixed(1)} | ${(r.fe1 / r.pop1).toFixed(1)} | ${r.pop30} · ${r.farm30} · ${(r.farm30 / r.pop30).toFixed(1)} | ${r.fh ?? '-'} |`);
// ── 2. 해 1 ↔ 해 2 (30날 묶음) ─────────────────────────
const byDay79 = new Map(); for (const d of D79) { const m = new Map(); for (const r of d.v) m.set(r[0], r); byDay79.set(d.day, { m, f: d.f }); }
const INK = ['harvB', 'prod:g', 'prod:f', 'prod:m', 'prod:w', 'prod:x', 'forage', 'hunt', 'trade'];
function inflow(d0, d1) { let need = 0, inn = 0, hb = 0; for (let d = d0; d <= d1; d++) { const x = byDay79.get(d); if (!x) continue; for (const [v, r] of x.m) need += r[11]; for (const v in (x.f || {})) { const F = x.f[v]; for (const k in F) { const t = k.split(':')[0], c = k.split(':')[1], kk = t === 'prod' ? 'prod:' + c : t; if (INK.includes(kk)) inn += F[k][0]; if (kk === 'harvB') hb += F[k][0]; } } } return { need, inn, hb }; }
const t90 = new Map(); for (const l of T90) t90.set(l.day, l);
const hkAt = (d) => { let x = 0; for (const l of T90) if (l.day <= d) x = l.hk; return x; };
const psAt = (d) => { let x = null; for (const l of T90) if (l.day <= d && l.ps) x = l.ps; return x; };
out.push('\n## 2. 해 1 ↔ 해 2 (30날 묶음 · 사람 = econ 명부 · 날 줄 rows)');
out.push('| 날 | 사람(끝) | 출생 | 굶어 죽음 | 굶는 마을-날 | 곳간 날치 세계 · 아래 사분위(끝) | 몸 거둠 kg | 1인 하루 들어옴(fe) | 그중 몸 거둠 | 밭 칸(끝) | 늘어난 밭 칸 | 심긴 칸 |'); out.push('|---|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|');
const tot = (m, i) => { let s = 0; for (const r of m.values()) s += r[i]; return s; };
const Y = { 1: { st: 0, sd: 0, need: 0, inn: 0 }, 2: { st: 0, sd: 0, need: 0, inn: 0 } };
for (let a = 1; a <= last; a += 30) { const b = Math.min(a + 29, last), ma = at(a - 1) || at(1), mb = at(b); if (!mb) continue;
  let sd = 0; for (let d = a; d <= b; d++) { const m0 = at(d - 1), m1 = at(d); if (!m0 || !m1) continue; for (const [v, r] of m1) { const r0 = m0.get(v); if (r0 && r[5] > r0[5]) sd++; } }
  const st = tot(mb, 5) - (a === 1 ? 0 : tot(ma, 5)), born = tot(mb, 8) - (a === 1 ? 0 : tot(ma, 8));
  const g = [...mb.values()].filter((r) => r[1] > 0).map((r) => r[3] / r[1]);
  const fl = inflow(a, b), sown = T90.filter((l) => l.day >= a && l.day <= b).reduce((s, l) => s + (l.sown || []).length, 0);
  const pop = tot(mb, 1), farm = tot(mb, 9), farm0 = a === 1 ? tot(at(1), 9) : tot(ma, 9);
  out.push(`| ${a} ~ ${b} | ${fmt(pop)} | ${fmt(born)} | ${fmt(st)} | ${fmt(sd)} | ${(tot(mb, 3) / pop).toFixed(1)} · ${q25(g).toFixed(1)} | ${fmt(hkAt(b) - hkAt(a - 1))} | ${(fl.inn / fl.need).toFixed(3)} | ${(fl.hb / fl.need).toFixed(3)} | ${fmt(farm)} | ${fmt(farm - farm0)} | ${fmt(sown)} |`);
  const yy = a <= 364 ? 1 : 2; Y[yy].st += st; Y[yy].sd += sd; Y[yy].need += fl.need; Y[yy].inn += fl.inn; }
// 해 1 (날 1 ~ 364 쪽 묶음) ↔ 해 2 (날 365 ~ 끝)
const st365 = tot(at(364), 5), stEnd = tot(at(last), 5);
let sdY = [0, 0]; for (let d = 2; d <= last; d++) { const m0 = at(d - 1), m1 = at(d); if (!m0 || !m1) continue; for (const [v, r] of m1) { const r0 = m0.get(v); if (r0 && r[5] > r0[5]) sdY[d <= 364 ? 0 : 1]++; } }
const f1 = inflow(1, 364), f2 = inflow(365, last), f1b = inflow(240, 364);
const g364 = [...at(364).values()].filter((r) => r[1] > 0).map((r) => r[3] / r[1]), gEnd = [...at(last).values()].filter((r) => r[1] > 0).map((r) => r[3] / r[1]);
out.push(`\n해 1(날 1 ~ 364) ↔ 해 2(날 365 ~ ${last} · ${last - 364}날): 굶어 죽음 ${fmt(st365)} ↔ ${fmt(stEnd - st365)} · 굶는 마을-날 ${fmt(sdY[0])} ↔ ${fmt(sdY[1])} · 곳간 아래 사분위(날 364 ↔ ${last}) ${q25(g364).toFixed(1)} ↔ ${q25(gEnd).toFixed(1)}날치 · 1인 하루 들어옴 ${(f1.inn / f1.need).toFixed(3)} ↔ ${(f2.inn / f2.need).toFixed(3)}(해 1 같은 철 날 240 ~ 364 ${(f1b.inn / f1b.need).toFixed(3)})`);
// 어림: 둘째 봄 심긴 칸 × 첫 해 칸당 거둠 fe ÷ 사람 한 해 몫
{ const ps = psAt(364), hbFe = inflow(1, 364).hb, perCell = ps && ps.reaped ? hbFe / ps.reaped : NaN;
  const s2 = T90.filter((l) => l.day >= 395 && l.day <= 485).reduce((s, l) => s + (l.sown || []).length, 0), pop = tot(at(Math.min(485, last)), 1);
  out.push(`어림(어림이다): 첫 해 몸 거둠 ${fmt(hbFe)} fe ÷ 거둔 칸 ${fmt(ps && ps.reaped)} = 칸당 ${perCell.toFixed(1)} fe · 둘째 봄 심긴 칸 ${fmt(s2)} × ${perCell.toFixed(1)} = ${fmt(s2 * perCell)} fe ÷ (사람 ${fmt(pop)} × 365) = **${(s2 * perCell / (pop * 365) * 100).toFixed(1)} %** (가을 심긴 칸 · 덤 곡식 · 생선 뺌)`); }
// ── 3. 일구기가 심는 시간을 먹는가 ─────────────────────
const LAB = ['경작:감', '경작:순찰', '출근', '개간', '휴식', '취침', '파종', '모내기', '김매기', '논매기', '수확', '방제', '물대기', '운반', '저장', '그 밖'];
const LI = (n) => LAB.indexOf(n);
out.push('\n## 3. 일구기가 심는 시간을 먹는가 (농부 몸-날 · 걸음 표본 600분 넘은 날 · 하루 1,440분 자)');
out.push('| 창 | 몸-날 | 심기(파종 · 모내기) | 일구기 | 김매기 | 거둠 | 걷기(맡은 칸으로 · 출근) | 순찰(일감 없음) | 잠 · 쉼 | 그 밖(방제 · 물대기 · 운반 · 저장 · 그 밖) | 늘어난 밭 칸 | 심을 칸이 남은 마을-날의 일구기 분 ÷ 창의 심기 분 |'); out.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for (const [nm, a, b] of [['첫 봄', 30, 120], ['둘째 봄', 395, 485]]) { const s = new Array(LAB.length).fill(0); let n = 0, clrLeft = 0, clrLeftN = 0, clrAll = 0;
  for (const l of T90) { if (l.day < a || l.day > b) continue; const left = new Map(); for (const r of l.vil) { const c = r[1]; if (c) left.set(r[0], c[5] - Math.min(r[3], c[5]) > 0); }
    for (const q of l.body) { if (q[7] < 600) continue; n++; for (let i = 0; i < LAB.length; i++) s[i] += q[8][i] || 0; const cl = q[8][LI('개간')] || 0; clrAll += cl; if (left.get(q[1])) { clrLeft += cl; clrLeftN += q[6]; } } }
  const p = (x) => (x / n).toFixed(0) + '분 (' + (100 * x / (n * 1440)).toFixed(1) + ' %)';
  const sow = s[LI('파종')] + s[LI('모내기')], other = s[LI('방제')] + s[LI('물대기')] + s[LI('운반')] + s[LI('저장')] + s[LI('그 밖')];
  const fa = at(a) ? tot(at(a), 9) : NaN, fb = at(Math.min(b, last)) ? tot(at(Math.min(b, last)), 9) : NaN;
  out.push(`| ${nm} ${a} ~ ${b} | ${fmt(n)} | ${p(sow)} | ${p(s[LI('개간')])} | ${p(s[LI('김매기')] + s[LI('논매기')])} | ${p(s[LI('수확')])} | ${p(s[LI('경작:감')] + s[LI('출근')])} | ${p(s[LI('경작:순찰')])} | ${p(s[LI('취침')] + s[LI('휴식')])} | ${p(other)} | ${fmt(fb - fa)} | **${(100 * clrLeft / sow).toFixed(1)} %** (일구기 라벨 ${fmt(clrLeft)}분 · 일 분 ${fmt(clrLeftN)}분 · 창 전체 일구기 ${fmt(clrAll)}분) |`); }
console.log(out.join('\n'));
