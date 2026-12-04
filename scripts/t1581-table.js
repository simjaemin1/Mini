#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1581 표 · 제품 무변)
// === scripts/t1581-table.js — T1581 어장 흐름 탐침(`flow-<팔>-<시드>.json`)을 한 표로 ===
//   node scripts/t1581-table.js <flow json> <표 .md> [<stock json(T1567 탐침) — 앞 판 0.26 견줌>]
const fs = require('fs');
const [F1, OUTF, F2] = process.argv.slice(2);
if (!F1 || !OUTF) { console.error('쓰는 법: t1581-table.js <flow.json> <out.md> [stock.json]'); process.exit(2); }
const J = JSON.parse(fs.readFileSync(F1, 'utf8'));
const days = J.days.filter((d) => !d.partial && d.day >= 1);
const R = 0.02;   // sustain.js L_FISHR (T1218_FISH_CANON 끔 · fishing.js fishR())
const f = (x, n = 3) => (x == null || !Number.isFinite(x) ? '-' : (+x).toFixed(n));
const sum = (a) => a.reduce((s, x) => s + x, 0), mean = (a) => (a.length ? sum(a) / a.length : null);
const pc = (a, b) => (b > 0 ? (100 * a / b).toFixed(1) + '%' : '-');
const IV = [[1, 25], [26, 50], [51, 100], [101, 200]];
const inIv = (iv) => days.filter((d) => d.day >= iv[0] && d.day <= iv[1]);
const tot = (ds, g) => sum(ds.map(g));
const vrows = (ds) => { const o = []; for (const d of ds) for (const [vid, r] of Object.entries(d.vil)) o.push({ d, vid, r }); return o; };
const out = [];
const P = (s = '') => out.push(s);
P(`# T1581 어장 흐름 표 — ${J.meta.arm} · 시드 ${J.meta.seed} · 날 ${days.length} (끝 부분날 제외)`);
P(`> 만든 것: scripts/t1581-table.js · 읽은 것: ${F1.split('/').slice(-1)[0]} · 탐침 오류: ${J.err || '없음'} · 탐침 닿음: ${JSON.stringify(J.dbg)} · 부른 수(전판): ${JSON.stringify(J.meta.cnt)}`);
P(`> 단위: "재고" = 셀 장부 stock(K=CELL_K=1/칸 · 던질 원판 29칸 = 최대 29). 일터 합집합 U = 어부 몸이 서 본 일터마다 반경 DRAW_R 원판의 합집합(날마다 지난 경계에 정한 것으로 잰다). 일괄 입고(batchIn)·곳간 입고(delivIn)는 econ 단위(재고 단위 아님).`);
// (가)
P('\n## (가) 200날 합 — 셀 장부에서 빠진 것');
const tg = {}; for (const t of ['body', 'batch', 'player', 'other']) tg[t] = tot(days, (d) => d.draw[t]);
const tn = {}; for (const t of ['body', 'batch', 'player', 'other']) tn[t] = tot(days, (d) => d.drawN[t]);
const T = sum(Object.values(tg));
P('| 꼬리표 | 뺀 양(재고) | 비율 | 부른 수 |\n|---|---:|---:|---:|');
for (const t of ['body', 'batch', 'player', 'other']) P(`| ${t} | ${f(tg[t], 2)} | ${pc(tg[t], T)} | ${tn[t]} |`);
P(`| 합 | ${f(T, 2)} | 100% | ${sum(Object.values(tn))} |`);
const bIn = tot(days, (d) => sum(Object.values(d.vil).map((r) => r.econ.batchIn))), dIn = tot(days, (d) => sum(Object.values(d.vil).map((r) => r.econ.delivIn)));
P(`\n- 일괄(\`_t1202FishBatch\`)이 곳간에 넣은 양(셀을 안 깎음) = **${f(bIn, 1)}** econ 단위 · 곳간 입고 합(\`_t312Deliv\` 몸+일괄) = ${f(dIn, 1)} → 몸이 넣은 양 = **${f(dIn - bIn, 1)}** econ 단위 (일괄 몫 ${pc(bIn, dIn)}) · 어부 몸 마을 ${J.dbg.bodyVillages}곳(값은 어부 몸이 닿은 마을만).`);
P(`- 셀 장부에서 batch 꼬리표 = ${f(tg.batch, 3)} (일괄이 셀을 안 깎는다는 읽기와 맞나: ${tg.batch === 0 ? '맞음' : '아님'}) · 버킷 장부(drawBucketFish) 부른 수 = ${J.meta.cnt.bucket}`);
P(`- 만들어진 기록(draw 가 새로 장부에 올림) 합 ${tot(days, (d) => d.created)} · 만땅 지움(prune) 어림 합 ${f(tot(days, (d) => d.pruned), 0)}`);
if (J.meta.otherSeen) P(`- other 표본(${J.meta.otherSeen}건 중 5): ${J.meta.otherSamples.join(' || ')}`); else P('- other 꼬리표 = 0건');
// (나)
P('\n## (나) 날 구간 — 몸 일터 원판(U)의 하루 수지 (마을·날 평균 · U 가 있는 마을만)');
P('| 구간 | 일터 원판 재고비 평균 | 마을별 최솟값의 평균 | 전체 최솟값 | U 칸수 평균 | 하루 뺀 양(U) | 하루 로지스틱 재생(U) | 하루 번짐 유입(잔차) | Δ재고(U) | 뺀 양 ≈ 재생+번짐? (뺀/(재생+번짐)) |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
const ivStats = [];
for (const iv of IV) {
  const rs = vrows(inIv(iv)).filter((x) => x.r.U);
  if (!rs.length) { P(`| ${iv[0]}–${iv[1]} | - |`); continue; }
  const m = (g) => mean(rs.map(g));
  const st = { iv, mean: m((x) => x.r.stockMean), min: m((x) => x.r.stockMin), gmin: Math.min(...rs.map((x) => x.r.stockMin)), nU: m((x) => x.r.nU), draw: m((x) => x.r.U.draw), regen: m((x) => x.r.U.regen1), inflow: m((x) => x.r.U.inflow), ds: m((x) => x.r.U.s1 - x.r.U.s0), n: rs.length };
  ivStats.push(st);
  P(`| ${iv[0]}–${iv[1]} | ${f(st.mean)} | ${f(st.min)} | ${f(st.gmin)} | ${f(st.nU, 1)} | ${f(st.draw, 4)} | ${f(st.regen, 4)} | ${f(st.inflow, 4)} | ${f(st.ds, 4)} | ${f(st.draw / (st.regen + Math.max(0, st.inflow)), 2)} |`);
}
P('\n_하루 뺀 양(U)은 U 안에 던진 자리가 든 draw 만(몸·플레이어·그 밖 합). 재생 = 칸마다 regen(s,1,K)−s 를 날 처음·끝 s 로 평균(해석식). 잔차 = Δ재고 + 뺀 양 − 재생. 날의 번짐 시계가 1 이 아니면(다) 재생·번짐은 그 배율로 읽어야 한다._');
// (다)
P('\n## (다) 시계');
P('| 구간 | 게임 하루당 벽시계 ms(Date.now 차분) | 실시간 ms(hrtime) | Fishing.DAY_MS | diffuse dtDays/날 | diffuse 호출/날 | moved/날 | diffuse 재생/날 | 게으른(deficitBy)+그 밖 재생/날 | 기록 수 끝 | 총 결손 끝 |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for (const iv of IV) {
  const ds = inIv(iv); if (!ds.length) continue;
  const w = ds.filter((d) => d.wallMs != null);
  P(`| ${iv[0]}–${iv[1]} | ${f(mean(w.map((d) => d.wallMs)), 1)} | ${f(mean(w.map((d) => d.realMs)), 1)} | ${ds[0].dayMsCfg} | ${f(mean(ds.map((d) => d.diff.dt)), 4)} | ${f(mean(ds.map((d) => d.diff.calls)), 2)} | ${f(mean(ds.map((d) => d.diff.moved)), 4)} | ${f(mean(ds.map((d) => d.diff.regen)), 4)} | ${f(mean(ds.map((d) => d.regen.defb + d.regen.lazy)), 4)} | ${ds[ds.length - 1].size} | ${f(ds[ds.length - 1].deficit, 2)} |`);
}
P(`\n- 전판: diffuse 부른 횟수 ${J.meta.cnt.diffuse} · dtDays 합 ${f(tot(days, (d) => d.diff.dt), 3)} (게임 ${days.length}날에 견주면 ${f(tot(days, (d) => d.diff.dt) / days.length, 4)} 날/날) · 번짐으로 새로 생긴 기록 ${tot(days, (d) => d.diff.newRecs)}`);
P(`- 재생 합(재고): diffuse ⓑ ${f(tot(days, (d) => d.regen.diff), 3)} · deficitBy 안 게으른 ${f(tot(days, (d) => d.regen.defb), 3)} · 그 밖 게으른 ${f(tot(days, (d) => d.regen.lazy), 3)} · 뺀 양 합 ${f(T, 3)}`);
// (라)
P('\n## (라) 일괄 몫이 재고를 보나 — 마을별 econ');
const first = days.filter((d) => d.day <= 5), steady = inIv([101, 200]).length ? inIv([101, 200]) : days.slice(-Math.max(1, Math.floor(days.length / 4)));
const eco = (ds) => { const rs = vrows(ds).filter((x) => x.r.econ); return { sus: mean(rs.filter((x) => x.r.econ.fishSustain != null && x.r.econ.fishBase).map((x) => x.r.econ.fishSustain / x.r.econ.fishBase)), out: mean(rs.map((x) => x.r.econ.fishOutLast).filter((x) => x != null)), per: mean(rs.filter((x) => x.r.econ.t312).map((x) => x.r.econ.t312.per)), batch: mean(rs.map((x) => x.r.econ.batchIn)), took: mean(rs.filter((x) => x.r.econ.t312).map((x) => x.r.econ.t312.took)), stock: mean(rs.map((x) => x.r.stockMean)) }; };
const e1 = eco(first), e2 = eco(steady);
P('| 구간 | 일터 재고비 | fishSustain/_fishBase | _fishOutLast | t312 per(셀당 몫) | t312 took(몸+일괄) | 일괄 입고/날 |\n|---|---:|---:|---:|---:|---:|---:|');
P(`| 첫 5날 | ${f(e1.stock)} | ${f(e1.sus, 4)} | ${f(e1.out, 3)} | ${f(e1.per, 4)} | ${f(e1.took, 3)} | ${f(e1.batch, 3)} |`);
P(`| ${steady[0] ? steady[0].day + '–' + steady[steady.length - 1].day : '-'} | ${f(e2.stock)} | ${f(e2.sus, 4)} | ${f(e2.out, 3)} | ${f(e2.per, 4)} | ${f(e2.took, 3)} | ${f(e2.batch, 3)} |`);
function pear(xs, ys) { const n = xs.length; if (n < 5) return null; const mx = mean(xs), my = mean(ys); let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (xs[i] - mx) * (ys[i] - my); b += (xs[i] - mx) ** 2; c += (ys[i] - my) ** 2; } return b > 0 && c > 0 ? a / Math.sqrt(b * c) : null; }
const byV = {}; for (const x of vrows(days)) (byV[x.vid] = byV[x.vid] || []).push(x);
const corr = (gx, gy) => { const cs = []; for (const rs of Object.values(byV)) { const r2 = rs.filter((x) => gx(x) != null && gy(x) != null); const c = pear(r2.map(gx), r2.map(gy)); if (c != null) cs.push(c); } return { n: cs.length, m: mean(cs) }; };
const cS = corr((x) => x.r.stockMean, (x) => x.r.econ.fishBase ? x.r.econ.fishSustain / x.r.econ.fishBase : null);
const cO = corr((x) => x.r.stockMean, (x) => x.r.econ.fishOutLast);
const cP = corr((x) => x.r.stockMean, (x) => x.r.econ.t312 ? x.r.econ.t312.per : null);
const cB = corr((x) => x.r.stockMean, (x) => x.r.econ.batchIn);
P(`\n- 상관(마을 안 날별 피어슨 · 마을 평균 · 일터 재고비 ↔ ...): fishSustain/_fishBase **${f(cS.m, 2)}** · _fishOutLast **${f(cO.m, 2)}** · t312 per **${f(cP.m, 2)}** · 일괄 입고 **${f(cB.m, 2)}** (마을 ${cS.n}/${cO.n}/${cP.n}/${cB.n}곳)`);
P(`- 읽는 법: 상관 + 이고 fishSustain 비가 첫 5날 ${f(e1.sus, 3)} → 끝 ${f(e2.sus, 3)} 로 내려가면 일괄 몫(\`_fishOutLast\`·per)이 재고(결손)를 따라 내려간다. 거의 0 이면 일괄은 재고를 안 본다.`);
// (마)
P('\n## (마) 0.26 에서 기대값 — 몸 하루 뺀 양 = U 칸 r·s(1−s) 합 + 번짐');
P(`r = L_FISHR = ${R}/날. 칸 균일 가정: D = nU·r·s(1−s) + 번짐. 한 칸 최대 지속 수확 r/4 = ${f(R / 4, 4)}/날 (s=0.5).`);
P('| 구간 | nU | 하루 뺀 양 D(U) | 측정 번짐 유입 | r·s(1−s)·nU 를 s=관측 재고비로 | 관측 s | D−번짐 ≤ nU·r/4 ? | s 를 푼 값(안정근 · 불안정근) | 관측 재생(해석식) |\n|---|---:|---:|---:|---:|---:|---|---|---:|');
for (const st of ivStats) {
  const infl = Math.max(0, st.inflow), net = st.draw - infl, cap = st.nU * R / 4, at = st.nU * R * st.mean * (1 - st.mean);
  let roots = '-'; if (net <= 0) roots = 'D≤번짐 · s→1'; else if (net > cap) roots = '근 없음(D−번짐 > MSY → 0 으로 간다)'; else { const q = Math.sqrt(1 - 4 * net / (st.nU * R)); roots = `${f((1 + q) / 2)} · ${f((1 - q) / 2)}`; }
  P(`| ${st.iv[0]}–${st.iv[1]} | ${f(st.nU, 1)} | ${f(st.draw, 4)} | ${f(infl, 4)} | ${f(at, 4)} | ${f(st.mean)} | ${net <= cap ? '예' : '아니오'} | ${roots} | ${f(st.regen, 4)} |`);
}
{
  const hs = days.filter((d) => d.hist);
  const pick = [0, Math.floor(hs.length / 4), Math.floor(hs.length / 2), hs.length - 1].filter((v, i, a) => hs[v] && a.indexOf(v) === i);
  P('\n칸마다 재고가 고르지 않다(로지스틱은 s=0 이 흡수상태 · s 가 작으면 r·s(1−s) 도 작다) — 장부 기록의 재고 분포(기록 = 한 번이라도 깎인 칸 · 기록 없는 칸은 만땅):');
  P('| 날 | 기록 수 | s=0 | 0<s<0.01 | 0.01≤s<0.1 | 0.1≤s<0.5 | s≥0.5 | 기록 평균 s | 기록 칸의 하루 로지스틱 재생(Σ r·s(1−s)) | 그날 뺀 양 |\n|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const i of pick) { const d = hs[i], h = d.hist; P(`| ${d.day} | ${d.size} | ${h.zero} | ${h.lt01} | ${h.lt1} | ${h.lt5} | ${h.lt_full} | ${f(1 - d.deficit / d.size, 3)} | ${f(R * (d.size - d.deficit) * (d.deficit / d.size), 3)}* | ${f(tot([d], (x) => x.draw.body + x.draw.player + x.draw.other + x.draw.batch), 3)} |`); }
  P('\n_* 평균 s 로 어림(Σ r·s(1−s) ≥ 이 값 아님 — 분포가 한쪽에 몰리면 이보다 작다). 실제 재생(deficitBy·그 밖 게으른)은 (다)의 칸 · 아래 U 영 칸 비율을 같이 읽는다._');
  const us = vrows(inIv([101, 200]).length ? inIv([101, 200]) : days.slice(-20)).filter((x) => x.r.U && x.r.U.zero != null);
  if (us.length) P(`- 101–200날 마을·날 평균: U ${f(mean(us.map((x) => x.r.nU)), 0)}칸 중 s=0 인 칸 ${f(mean(us.map((x) => x.r.U.zero)), 1)} · 만땅(기록 없음 포함) ${f(mean(us.map((x) => x.r.U.full)), 1)} · 나머지(중간) ${f(mean(us.map((x) => x.r.nU - x.r.U.zero - x.r.U.full)), 1)}`);
  P(`- 전판 채움 대 뺌: 재생 합 ${f(tot(days, (d) => d.regen.diff + d.regen.defb + d.regen.lazy), 2)} / 뺀 양 합 ${f(T, 2)} = ${pc(tot(days, (d) => d.regen.diff + d.regen.defb + d.regen.lazy), T)} · 번짐(diffuse) 호출 ${J.meta.cnt.diffuse}회`);
}
P('\n_D 가 MSY(nU·r/4)를 넘는 칸수 비율(마을·날): ' + (() => { const rs = vrows(days).filter((x) => x.r.U); const o = rs.filter((x) => x.r.U.draw > x.r.nU * R / 4).length; return `${o}/${rs.length} (${pc(o, rs.length)})`; })() + '_');
// (바)
P('\n## (바) 뭍 칸 기록');
const ls = days.filter((d) => d.recLand);
if (ls.length) {
  P('| 날 | 기록 수 | 뭍 | 물 | 못 잼 | 뭍 비율 |\n|---:|---:|---:|---:|---:|---:|');
  for (const d of ls.filter((d, i) => i % 2 === 1 || i === ls.length - 1)) P(`| ${d.day} | ${d.size} | ${d.recLand.land} | ${d.recLand.water} | ${d.recLand.unk} | ${pc(d.recLand.land, d.recLand.land + d.recLand.water + d.recLand.unk)} |`);
}
P(`\n- 번짐으로 새로 생긴 기록 ${tot(days, (d) => d.diff.newRecs)} 중 뭍 ${tot(days, (d) => d.diff.newLand)} · 못 잼 ${tot(days, (d) => d.diff.newUnk)} · 뭍 판정 함수 닿음: ${J.meta.waterFn ? '예(zone isWaterTileLocal)' : '아니오(못 잼)'}`);
// 앞 판 견줌
if (F2 && fs.existsSync(F2)) { try { const S = JSON.parse(fs.readFileSync(F2, 'utf8')); P(`\n## 앞 판(T1567 탐침 · 같은 자) 견줌\n- 마지막 표본 날 마을 평균 ${S.lastMean} · 판 전체 가장 낮은 값 ${S.gmin} (${JSON.stringify(S.gminAt)}) · 표본 ${S.samples}`); } catch (e) {} }
fs.writeFileSync(OUTF, out.join('\n') + '\n');
console.log('wrote', OUTF);
