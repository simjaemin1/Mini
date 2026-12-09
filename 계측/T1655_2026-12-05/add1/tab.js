// add1 표: node tab.js <t1655-ARM-1020.json[.gz]> [out.md]  — 읽기만. (a) 무너짐 가르기 표 (b) 농부 표는 table.js 가 낸다.
const fs = require('fs'), zlib = require('zlib');
const fn = process.argv[2];
let buf = fs.readFileSync(fn); if (/\.gz$/.test(fn)) buf = zlib.gunzipSync(buf);
const R = JSON.parse(buf.toString('utf8'));
const f = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toFixed(d);
const out = []; const P = (s) => out.push(s);
const WIN = 30, DAYFE = 1.0;   // DAILY_FOOD_CONSUMPTION = 1.0 (식량 환산 1 = 사람 하루)
const last = R.lastDay;
// ── 품목 갈래 ─────────────────────────────────────────────────────────────
const GR = /^(adlay|azuki|foxtail_millet|barnyard_millet|wheat|rice|barley|millet|soybean|sorghum|oat|rye|corn|maize|potato|sweet_potato|buckwheat|bean|pea|raw_grain|food|cooked_food|bread|flour)/;
const FI = /^(fish|salmon|shrimp|crab|oyster|seaweed|squid|clam|eel|dry_|pickle_fish|smoked_fish|trout|carp)/;
const ME = /^(meat|venison|game|smoke_meat|jerky|rabbit|boar|deer)/;
const FO = /^(vegetable|mulberry|herb|nut|acorn|berry|mushroom|fruit|honey|root|chestnut|walnut|forage|wild)/;
const clsOf = (k) => GR.test(k) ? '곡물' : FI.test(k) ? '물고기' : ME.test(k) ? '고기' : FO.test(k) ? '채집' : '기타';
// ── 라벨 갈래 (첫 칸 함수 이름) ────────────────────────────────────────────
function cat(st, lab, it, sign) {   // sign +1 늘음 · −1 줄음
  const f0 = lab.split('<')[0], fn0 = f0.split('@')[0];
  if (st === 'T') return sign > 0 ? (/addProduce/.test(fn0) ? '세금' : '금고들어옴') : '금고나감';
  if (/consumeFood/.test(fn0)) return '먹음';
  if (/tickSubsistence/.test(fn0)) return '먹음';
  if (/tickDecay|_rot\b|rotDay|decay/i.test(fn0)) return '썩음';
  if (/addProduce/.test(fn0)) { const c = clsOf(it); return c === '곡물' ? '거둠(econ)' : c === '물고기' ? '물고기' : c === '고기' ? '사냥' : c === '채집' ? '채집' : '생산기타'; }
  if (/harvestToGranary|_t368Credit|_farmGranary|_t368Deliver/.test(f0.split('<')[0]) || /harvestToGranary|_t368Credit/.test(lab)) return sign > 0 ? '거둠(몸·밭)' : '존나감';
  if (/villages/.test(f0)) { return sign > 0 ? '기타들어옴' : '존나감'; }   // 이주 · 도적 이동 때 몸이 지고 오가는 곳간(_t1080Pack/_t1080Arrive)
  if (/trib|war|Trib/i.test(fn0)) return sign > 0 ? '조공받음' : '조공';
  if (/Trade|trade|caravan|Caravan|market|Market|_homeDeposit|exchange|sell|buy/i.test(fn0)) return sign > 0 ? '산것' : '팔림';
  return sign > 0 ? '기타들어옴' : '기타나감';
}
// ── 마을 갈래 ─────────────────────────────────────────────────────────────
const vids = Object.keys(R.ser);
const endN = {}; for (const v of vids) { const a = R.ser[v], l = a[a.length - 1]; endN[v] = (l[0] >= last) ? l[1] : 0; }
const E = vids.filter((v) => endN[v] === 0), S = vids.filter((v) => endN[v] > 0);
P(`# add1 표 원자료 — ${fn.split('/').pop()} · 마지막 날 ${last} · 마을 ${vids.length} · 끝에 빈 ${E.length} · 남는 ${S.length} · err ${R.err}`);
P(`판 첫날 ${JSON.stringify(R.date0 && R.date0.label)} · 몸 상한 ${JSON.stringify(R.cap)}`);
P(`끝에 빈 마을 id: ${E.join(',')}`);
const W0 = 3, W1 = Math.floor((last - 1) / WIN);   // 날 91~120 부터
const wr = (w) => `${w * WIN + 1}~${Math.min(last, w * WIN + WIN)}`;
const serAt = (v, d) => { const a = R.ser[v]; if (!a) return null; let r = null; for (const x of a) { if (x[0] <= d) r = x; else break; } return r; };
const CATS_IN = ['거둠(몸·밭)', '거둠(econ)', '사냥', '채집', '물고기', '산것'], CATS_OUT = ['먹음', '썩음', '팔림', '세금', '조공', '존나감'];
const OTHER = ['생산기타', '조공받음', '금고들어옴', '기타들어옴', '기타나감', '금고나감'];
function agg(group) {
  const A = {};   // w -> cat -> fe
  const lab = {}; // cat|label|item -> fe signed (미분류 점검)
  for (const v of group) { const L = R.led[v]; if (!L) continue; for (const w in L) for (const k in L[w]) {
    const [st, lb, it] = k.split('|'); const r = L[w][k];
    for (const sign of [1, -1]) { const x = sign > 0 ? r[0] : r[1]; if (!(x > 0)) continue; const c = cat(st, lb, it, sign);
      ((A[w] = A[w] || {})[c] = (A[w][c] || 0) + x); const kk = c + '|' + lb + '|' + clsOf(it); lab[kk] = (lab[kk] || 0) + x; } } }
  return { A, lab };
}
function table(name, group) {
  const { A, lab } = agg(group);
  P(`\n## ${name} (${group.length}곳) — 30날 창 · 식량 환산(fe: 1 = 사람 하루 · 곳간 로트의 썩은 몫은 뺀 값)`);
  P(`| 날 | 거둠(몸·밭) | 거둠(econ) | 사냥 | 채집 | 물고기 | 산것 | 먹음 | 썩음 | 팔림 | 세금 | 조공 | 존나감 | 기타 순 | 곳간 끝 fe | 장부 잔차 | 인구 끝 | 굶음 | 떠남 | 출생 | econ 농부 평균 | 심음 | 거둠(칸) | 거둔 fe |`);
  P('|---|' + '---:|'.repeat(23));
  const rows = [];
  for (let w = W0; w <= W1; w++) {
    const d0 = w * WIN, d1 = Math.min(last, d0 + WIN); const a = A[w] || {};
    let st0 = 0, st1 = 0, pop = 0, dead = 0, nat = 0, emi = 0, born = 0, fsum = 0, fn = 0;
    for (const v of group) { const r0 = serAt(v, d0), r1 = serAt(v, d1); if (r1) { st1 += r1[3]; pop += (r1[0] >= d1 ? r1[1] : 0); } if (r0) { st0 += r0[3]; }
      const ra = r0 || [0, 0, 0, 0, 0, 0, 0, 0, 0]; const rb = r1 || ra; dead += rb[4] - ra[4]; nat += rb[6] - ra[6]; emi += rb[7] - ra[7]; born += rb[8] - ra[8];
      for (const x of R.ser[v]) if (x[0] > d0 && x[0] <= d1) { fsum += x[2]; fn++; } }
    const cw = [0, 0, 0, 0]; for (const v of group) { const c = R.cw[v] && R.cw[v][w]; if (c) { cw[0] += c[0]; cw[1] += c[1]; cw[3] += c[3]; } }
    const inn = CATS_IN.reduce((s, c) => s + (a[c] || 0), 0), outt = CATS_OUT.reduce((s, c) => s + (a[c] || 0), 0);
    const oth = (a['생산기타'] || 0) + (a['조공받음'] || 0) + (a['기타들어옴'] || 0) - (a['기타나감'] || 0);   // 금고 칸은 곳간 수지에 안 든다(세금은 처음부터 금고로 갔다)
    const resid = (st1 - st0) - (inn - outt + oth + (a['세금'] || 0) * 0);
    const rec1 = { w, d0, d1, a, st1, pop, starve: dead - nat, emi, born, farm: fn ? fsum / fn * 0 + fsum / (group.length * (d1 - d0)) : 0, cw };
    rows.push(rec1);
    P(`| ${wr(w)} | ${CATS_IN.map((c) => f(a[c])).join(' | ')} | ${CATS_OUT.map((c) => f(a[c])).join(' | ')} | ${f(oth)} | ${f(st1)} | ${f(resid)} | ${f(pop)} | ${f(dead - nat)} | ${f(emi)} | ${f(born)} | ${f(rec1.farm, 1)} | ${f(cw[0])} | ${f(cw[1])} | ${f(cw[3])} |`);
  }
  // 농부가 옮겨 간 직업
  P(`\n농부가 옮겨 간 직업(창별 \`farmer>○\` 건수 · 상위):`);
  for (let w = W0; w <= W1; w++) { const m = {}; for (const v of group) { const s = R.sw[v] && R.sw[v][w]; if (s) for (const k in s) if (/^farmer>/.test(k)) m[k.slice(7)] = (m[k.slice(7)] || 0) + s[k]; } const t = Object.entries(m).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, n]) => `${k} ${n}`).join(' · '); const tot = Object.values(m).reduce((s, x) => s + x, 0); P(`- ${wr(w)}: 농부→ 합 ${tot} · ${t || '-'}`); }
  P(`\n농부 쪽으로 들어온 전환(○>farmer) 합: ` + (() => { let n = 0; for (const v of group) for (const w in (R.sw[v] || {})) for (const k in R.sw[v][w]) if (/>farmer$/.test(k)) n += R.sw[v][w][k]; return n; })());
  // 겨울 앞 밭 센서스 (달마다)
  P(`\n밭 센서스(달 첫날 · 한해살이만 · 겨울작물 뺌) — 서 있는 칸 중 익은 채 못 거둔 칸 / 안 익은 칸:`);
  const days = new Set(); for (const v of group) for (const d in (R.winC[v] || {})) days.add(+d);
  for (const d of [...days].sort((x, y) => x - y)) { let rp = 0, un = 0, tt = 0, fs = 0; for (const v of group) { const c = R.winC[v] && R.winC[v][d]; if (c) { rp += c.ripe; un += c.unripe; tt += c.tot; fs += c.farmSet; } } P(`- 날 ${d}(${(R.winC[group[0]] && R.winC[group[0]][d] || {}).mo}월): 서 있는 칸 ${tt} · 익음 ${rp} · 안 익음 ${un} · 밭 칸 합 ${fs}`); }
  return { rows, A, lab, group };
}
const TE = table('끝에 비는 마을', E), TS = table('남는 마을', S);
// ── 미분류(기타) 점검 ─────────────────────────────────────────────────────
for (const [nm, T] of [['끝에 비는', TE], ['남는', TS]]) {
  P(`\n### ${nm} 마을 — 갈래별 큰 라벨(검증용 · 전 기간 fe)`);
  const e = Object.entries(T.lab).sort((x, y) => y[1] - x[1]).slice(0, 28); for (const [k, x] of e) P(`- ${k} : ${f(x)}`);
}
// ── 끝에 비는 마을: 한 해 거둠 ÷ 한 해 먹을 양 · 굶음 ↔ 떠남 ─────────────
P(`\n## 끝에 비는 ${E.length}곳 — 한 해 거둠 ÷ 한 해 먹을 양 · 굶음 ↔ 떠남`);
function yearly(group, d0, d1) {
  let har = 0, need = 0, eat = 0, starve = 0, emi = 0, born = 0, cells = 0, hv = 0;
  for (const v of group) { for (const x of R.ser[v]) if (x[0] >= d0 && x[0] <= d1) need += x[1] * DAYFE; const ra = serAt(v, d0 - 1) || [0, 0, 0, 0, 0, 0, 0, 0, 0], rb = serAt(v, d1) || ra; starve += (rb[4] - ra[4]) - (rb[6] - ra[6]); emi += rb[7] - ra[7]; born += rb[8] - ra[8];
    const L = R.led[v]; if (L) for (let w = Math.floor((d0 - 1) / WIN); w <= Math.floor((d1 - 1) / WIN); w++) for (const k in (L[w] || {})) { const [st, lb, it] = k.split('|'); const r = L[w][k]; const c = cat(st, lb, it, 1); if (c === '거둠(몸·밭)' || c === '거둠(econ)') har += r[0]; }
    for (let w = Math.floor((d0 - 1) / WIN); w <= Math.floor((d1 - 1) / WIN); w++) { const c = R.cw[v] && R.cw[v][w]; if (c) { cells += c[0]; hv += c[1]; } } }
  return { har, need, ratio: har / need, starve, emi, born, cells, hv };
}
const Y = yearly(E, 1, Math.min(365, last)); P(`- 첫 365날(날 1~${Math.min(365, last)}): 거둠 fe ${f(Y.har)} ÷ 먹을 양(인구×1) ${f(Y.need)} = **${f(Y.ratio, 3)}** · 심은 칸 ${Y.cells} · 거둔 칸 ${Y.hv}`);
for (const [a, b] of [[1, 100], [101, 200], [201, 300], [301, last]]) { const y = yearly(E, a, Math.min(b, last)); P(`- 날 ${a}~${Math.min(b, last)}: 거둠 ${f(y.har)} ÷ 먹을 양 ${f(y.need)} = ${f(y.ratio, 3)} · 굶어 죽음 ${y.starve} · 떠남 ${y.emi} · 출생 ${y.born}`); }
const YS = yearly(S, 1, Math.min(365, last)); P(`- (남는 ${S.length}곳 첫 365날: 거둠 ÷ 먹을 양 = ${f(YS.ratio, 3)})`);
const Z = yearly(E, 101, last); P(`- 끝에 비는 곳 날 101~${last} 합: 굶어 죽음 ${Z.starve} · 떠남 ${Z.emi} · 출생 ${Z.born}`);
const ZS = yearly(S, 101, last); P(`- 남는 곳 날 101~${last} 합: 굶어 죽음 ${ZS.starve} · 떠남 ${ZS.emi} · 출생 ${ZS.born}`);
// ── 넷으로 가르기 (끝에 비는 곳 · 날 101~끝 · 정의는 add1.md) ────────────────
function flows(g, d0, d1) { const o = {}; for (const v of g) { const L = R.led[v] || {}; for (let w = Math.floor((d0 - 1) / WIN); w <= Math.floor((d1 - 1) / WIN); w++) for (const k in (L[w] || {})) { const [st, lb, it] = k.split('|'), r = L[w][k]; for (const sg of [1, -1]) { const x = sg > 0 ? r[0] : r[1]; if (!(x > 0)) continue; const c = cat(st, lb, it, sg); o[c] = (o[c] || 0) + x; } } } return o; }
function cellsOf(g, d0, d1) { let sown = 0, hvc = 0, hvfe = 0; for (const v of g) for (let w = Math.floor((d0 - 1) / WIN); w <= Math.floor((d1 - 1) / WIN); w++) { const c = R.cw[v] && R.cw[v][w]; if (c) { sown += c[0]; hvc += c[1]; hvfe += c[3]; } } return { sown, hvc, hvfe }; }
function census(g, mos) { const o = {}; for (const v of g) for (const d in (R.winC[v] || {})) { const c = R.winC[v][d]; if (mos.includes(c.mo)) { const t = o[d] || (o[d] = { ripe: 0, unripe: 0, tot: 0 }); t.ripe += c.ripe; t.unripe += c.unripe; t.tot += c.tot; } } return o; }
for (const [nm, g] of [['끝에 비는', E], ['남는', S]]) {
  const d0 = 101, d1 = last, F = flows(g, d0, d1), Y2 = yearly(g, d0, d1), Cc = cellsOf(g, d0, d1);
  let need = 0; for (const v of g) for (const x of R.ser[v]) if (x[0] >= d0 && x[0] <= d1) need += x[1];
  const eaten = F['먹음'] || 0, own = (F['거둠(몸·밭)'] || 0) + (F['거둠(econ)'] || 0) + (F['사냥'] || 0) + (F['채집'] || 0) + (F['물고기'] || 0), harv = (F['거둠(몸·밭)'] || 0) + (F['거둠(econ)'] || 0);
  const short = Math.max(0, need - eaten), fpc = Cc.hvc > 0 ? Cc.hvfe / Cc.hvc : 0;
  const cs = census(g, [9, 10, 11, 12, 1]); let ripeLeft = 0; for (const d in cs) if (+d > 200) ripeLeft = Math.max(ripeLeft, cs[d].ripe);   // 9월 이후 센서스 중 익은 채 선 칸 최대(같은 칸이 달마다 겹치므로 합하지 않는다)
  const ripeLast = (() => { const ds = Object.keys(cs).map(Number).sort((a, b) => a - b); return ds.length ? cs[ds[ds.length - 1]].ripe : 0; })();
  const lostF = Math.min(short, ripeLeft * fpc), lostFhi = Math.min(short, Math.max(0, Cc.sown - Cc.hvc) * fpc);
  const waste = (F['썩음'] || 0) + (F['세금'] || 0) + Math.max(0, (F['팔림'] || 0) - (F['산것'] || 0)), lostW = Math.min(Math.max(0, short - lostF), waste), lostA = Math.max(0, short - lostF - lostW);
  const starveN = Y2.starve, emiN = Y2.emi, P0 = starveN + emiN, sh = (x) => short > 0 ? 100 * x / short : 0, fsv = P0 ? starveN / P0 : 0;
  P(`\n### 넷으로 가르기 — ${nm} ${g.length}곳 · 날 ${d0}~${d1}`);
  P(`- 먹을 양(인구×1) ${f(need)} · 먹음 ${f(eaten)} → 모자란 양 ${f(short)} (${f(100 * short / need, 1)} %)`);
  P(`- 스스로 낸 것: 거둠 ${f(harv)} (몸·밭 ${f(F['거둠(몸·밭)'])} + econ ${f(F['거둠(econ)'])}) · 사냥 ${f(F['사냥'])} · 채집 ${f(F['채집'])} · 물고기 ${f(F['물고기'])} → 합 ${f(own)} = 먹을 양의 ${f(100 * own / need, 1)} % (거둠만 ${f(100 * harv / need, 1)} %)`);
  P(`- 교역 산 ${f(F['산것'])} · 팔림 ${f(F['팔림'])} · 순수입 ${f((F['산것'] || 0) - (F['팔림'] || 0))} · 썩음 ${f(F['썩음'])} · 세금 ${f(F['세금'])} · 조공 ${f(F['조공'])} · 이주로 나감 ${f(F['존나감'])} · 이주로 들어옴 ${f(F['기타들어옴'])}`);
  P(`- 칸: 심음 ${Cc.sown} · 거둠 ${Cc.hvc} (칸당 ${f(fpc, 2)} fe) · 9월 이후 센서스에서 익은 채 서 있던 칸 최대 ${ripeLeft} (마지막 센서스 ${ripeLast}) · 심음−거둠 ${Cc.sown - Cc.hvc}`);
  P(`- ㉢ 못 거둔 칸 ${f(lostF)} fe (${f(sh(lostF), 1)} %) [상한: 심음−거둠 전부 못 거둔 것으로 치면 ${f(lostFhi)} fe (${f(sh(lostFhi), 1)} %)] · ㉡ 거뒀는데 썩거나 나감(썩음 + 세금 + 순팔림) ${f(lostW)} fe (${f(sh(lostW), 1)} %) · ㉠ 나머지(거둠이 모자람) ${f(lostA)} fe (${f(sh(lostA), 1)} %)`);
  P(`- ㉣ 사람: 굶어 죽음 ${starveN} ↔ 떠남 ${emiN} → 떠난 몫 ${f(P0 ? 100 * emiN / P0 : 0, 1)} %`);
  P(`- **네 몫(%)** ㉠ ${f(100 * fsv * sh(lostA) / 100, 1)} · ㉡ ${f(100 * fsv * sh(lostW) / 100, 1)} · ㉢ ${f(100 * fsv * sh(lostF) / 100, 1)} · ㉣ ${f(100 * (1 - fsv), 1)}`);
}
fs.writeFileSync(process.argv[3] || '/dev/stdout', out.join('\n') + '\n');
