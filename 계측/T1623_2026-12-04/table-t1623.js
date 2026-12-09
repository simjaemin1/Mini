'use strict';
// T1623 표 — `node table-t1623.js > table.txt` · 입력 = runs/ (gz 든 아니든) · 같은 표본(몸 농부)에서 곱이 닫히는지
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const R = path.join(__dirname, 'runs');
function rd(name) {
  for (const f of [name, name + '.gz']) { const p = path.join(R, f); if (fs.existsSync(p)) { const b = fs.readFileSync(p); return JSON.parse(/\.gz$/.test(f) ? zlib.gunzipSync(b) : b); } }
  return null;
}
const sum = (a) => a.reduce((x, y) => x + y, 0), mean = (a) => a.length ? sum(a) / a.length : NaN;
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * p, l = Math.floor(i), h = Math.ceil(i); return s[l] + (s[h] - s[l]) * (i - l); };
const f = (x, d = 2) => (x == null || !isFinite(x)) ? '-' : (+x).toFixed(d);
const row = (name, a, d = 2) => `| ${name} | ${f(mean(a), d)} | ${f(q(a, .5), d)} | ${f(q(a, .1), d)} | ${f(q(a, .9), d)} | ${a.length} |`;
const HDR = '| 항목 | 평균 | 중앙 | p10 | p90 | n |\n|---|---:|---:|---:|---:|---:|';
const out = []; const P = (s = '') => out.push(s);
const YL = 365, MINFULL = +process.env.MINFULL || 300;

const o = rd('t1623-t1623-on-1020-1020.json'), y1 = rd('yield-t1623-on-1020-1020.json'), g1 = rd('t1606-t1623-on-1020-1020.json');
P('# T1623 — 농부 한 해 수확 곱을 같은 표본에서 닫는다 (시드 1020 · 400날 · 켬 팔)');
if (!o) { P('R1 관찰 파일 없음'); console.log(out.join('\n')); process.exit(0); }
P(`관찰기 오류: ${o.err || '없음'} · 첫 날 ${o.day0} · 끝 ${o.lastDay} · 해 = ${o.yearLen}일 · FIELD_CELL_M2 = ${o.FIELD_CELL_M2} · dayMs ${o.dayMsSeen} (= 게임분 ${(o.dayMsSeen / 1440).toFixed(1)} ms)`);
P(`훅 살아 있음: ${Object.keys(o.hooked).join(',')} · 몸 수확 ${o.tot.harvB} · 헤드리스 수확 ${o.tot.harvH} · 몸 파종 ${o.tot.sowB} · 헤드리스 파종 ${o.tot.sowH}`);

// ── 몸-해 행 ────────────────────────────────────────────────────────────
const bys = [];   // { pid, yr, ...q }
for (const pid in o.bodies) for (const yr in o.bodies[pid].y) bys.push(Object.assign({ pid, yr: +yr, vil: o.bodies[pid].vil }, o.bodies[pid].y[yr]));
const full = bys.filter((b) => b.yr === 0 && b.alive >= MINFULL && b.harvN > 0);
const allB = bys.filter((b) => b.alive > 0);
const bd = sum(allB.map((b) => b.alive));
P(`\n몸 농부 ${new Set(bys.map((b) => b.pid)).size}명 · 몸-날 ${bd} (하루 평균 ${(bd / (o.lastDay - o.day0 + 1)).toFixed(1)}명) · 해 0 에서 ${MINFULL}날 이상 산 몸 ${full.length}명이 「농부-해」 표본(아래 표 n) · 합산(pooled) = 전 몸-날 ÷ 365`);

// ── 합산(pooled) 해 값: T1606 표와 같은 방식 ──────────────────────────────
const pool = (k) => sum(allB.map((b) => b[k])) / bd * YL;
const ydm = y1 ? y1.mon : null; let ybd = 0, yhU = 0, yG = 0, yH = 0;
if (ydm) for (const m in ydm) { const r = ydm[m].farmer; if (!r) continue; ybd += r.bd; yhU += r.harvU; yG += r.delG; yH += r.harvN; }
P('\n## 0. 재현 — T1606 의 2,303 (시드 1020 켬 팔)');
P(`- 이 판 관찰기(몸 전부): 해 수확 낱개 ${f(pool('units'), 0)} · 식량등가 held ${f(pool('food'), 0)} · 곳간 도착 식량등가 ${f(pool('delGot'), 0)} · kg ${f(pool('kg'), 0)} · 수확 ${f(pool('harvN'), 1)}건`);
if (ydm) P(`- 이 판 T1539(yield json): 몸-날 ${ybd} → 해 harvU ${f(yhU / ybd * YL, 0)} · delG ${f(yG / ybd * YL, 0)} · 수확 ${f(yH / ybd * YL, 1)}건  (T1606 보고: 2,303)`);

// ── 1. 칸 ───────────────────────────────────────────────────────────────
const per = (b, k) => b[k];
P('\n## 1. 농부 한 해 — 일한 칸 / 거둔 칸 (서로 다른 칸 수, 해 0 · ' + MINFULL + '날 이상 산 몸)');
P(HDR);
const cw = full.map((b) => b.cw.length), ch = full.map((b) => b.ch.length);
P(row('일한 칸(갈기·뿌림·김·방제·물·수확 — 서로 다른)', cw, 1)); P(row('거둔 칸(서로 다른)', ch, 1));
P(row('몸-해 살아 있던 날', full.map((b) => b.alive), 0));

// ── 칸 쪽(마을 전체) 해 0 ────────────────────────────────────────────────
const cells = Object.entries(o.cells).map(([id, c]) => Object.assign({ id }, c));
const c0 = cells.filter((c) => (c.hv[0] || 0) > 0);
// 익음 = 같은 칸의 서로 다른 e0.p (관찰기 rp 는 심을 때 lastP 를 덮어 항상 0 — 사건 표에서 다시 센다)
const rpSet = {}; for (const e of o.ev) if (e[5] === 0) { const id = e[1] + ':' + e[2]; (rpSet[id] = rpSet[id] || new Set()).add(e[10]); }
for (const c of cells) c.rp = { 0: rpSet[c.id] ? rpSet[c.id].size : 0 };
const pk = c0.map((c) => c.hv[0]), rpn = c0.map((c) => c.rp[0] || 0), pln = c0.map((c) => c.pl[0] || 0);
const bodyC = cells.filter((c) => c.b > 0);
P('\n## 2. 칸 쪽 (해 0 · 그 해 한 번이라도 거둔 칸 · 마을 전체 = 몸 ∪ 헤드리스)');
P(HDR);
P(row('칸당 수확(집기) 건수', pk)); P(row('칸당 익음(서로 다른 심은 날 `p`)', rpn)); P(row('칸당 심음(파종)', pln));
P(row('익음당 수확 건수', c0.map((c, i) => (c.rp[0] || 0) > 0 ? c.hv[0] / c.rp[0] : NaN).filter(isFinite)));
const hvTot = sum(c0.map((c) => c.hv[0])), rpTot = sum(rpn);
P(`- 합: 칸 ${c0.length} · 수확 ${hvTot} · 익음 ${rpTot} · 수확/익음 ${f(hvTot / rpTot)} · 수확/칸 ${f(hvTot / c0.length)} · 심음/칸 ${f(sum(pln) / c0.length)}`);
const bc0 = bodyC.filter((c) => (c.hv[0] || 0) > 0);
P(`- 몸이 거둔 칸만(몸 수확 ≥ 1): 칸 ${bc0.length} · 칸당 수확 ${f(mean(bc0.map((c) => c.hv[0])))} · (몸 수확 ${sum(bc0.map((c) => c.b))} · 헤드리스 수확 ${sum(bc0.map((c) => c.h))} 같은 칸 위)`);
// 몸 표본 안: 수확당 낱개 기준 칸당 수확은 몸 표본으로 따로
const evs = o.ev.filter((e) => e[5] === 0);
const perCellB = {}; for (const e of evs) { const k = e[1] + ':' + e[2]; perCellB[k] = (perCellB[k] || 0) + 1; }
P(`- 몸 수확만 세면: 칸 ${Object.keys(perCellB).length} · 칸당 수확 ${f(mean(Object.values(perCellB)))} (몸 수확 건수 ÷ 몸이 거둔 서로 다른 칸)`);

// ── 3. 낱개 · kg ────────────────────────────────────────────────────────
P('\n## 3. 수확 한 번 / 익음 한 번 (몸 수확 사건, 해 0)');
P(HDR);
const upk = evs.map((e) => e[6]), kgp = evs.map((e) => e[7]);
P(row('수확당 낱개(held, 씨 떼고)', upk)); P(row('수확당 kg (낱개 × kgOf)', kgp));
P(row('칸 정본 kg `cellKgAt` (참고)', evs.map((e) => e[8]).filter((x) => x != null)));
const byRip = {}; for (const e of evs) { const k = e[1] + ':' + e[2] + ':' + e[11]; const r = byRip[k] || (byRip[k] = [0, 0, 0]); r[0] += e[6]; r[1] += e[7]; r[2]++; }
const rv = Object.values(byRip);
P(row('익음당 낱개', rv.map((r) => r[0]))); P(row('익음당 kg', rv.map((r) => r[1])));
P(`- 같은 익음(같은 칸 · 같은 \`p\`)을 두 번 이상 거둔 비율: ${f(rv.filter((r) => r[2] > 1).length / rv.length * 100, 2)} % · 통째 거둠(칸이 비었다) ${f(evs.filter((e) => e[9] === 1).length / evs.length * 100, 1)} % · 다년생 부분 거둠 ${f(evs.filter((e) => e[9] === 0).length / evs.length * 100, 1)} %`);
const crops = {}; for (const e of evs) { const c = crops[e[3]] || (crops[e[3]] = [0, 0]); c[0]++; c[1] += e[6]; }
P('- 작물별 수확/낱개: ' + Object.entries(crops).sort((a, b) => b[1][0] - a[1][0]).slice(0, 8).map(([c, v]) => `${c} ${v[0]}건·${f(v[1] / v[0], 1)}개`).join(' · '));

// ── 4. 도착 ─────────────────────────────────────────────────────────────
P('\n## 4. 도착률');
P(HDR);
P(row('도착 식량등가 ÷ held 식량등가', full.map((b) => b.food > 0 ? b.delGot / b.food : NaN).filter(isFinite), 3));
P(row('도착 낱개 ÷ held 낱개 (귀환 때 min(장부,손))', full.map((b) => b.units > 0 ? b.delRaw / b.units : NaN).filter(isFinite), 3));
P(`- 합산: 식량등가 ${f(sum(allB.map((b) => b.delGot)) / sum(allB.map((b) => b.food)), 4)} · 낱개 ${f(sum(allB.map((b) => b.delRaw)) / sum(allB.map((b) => b.units)), 4)}  (해 경계에 걸친 손에 든 몫 = 두 합이 어긋나는 까닭)`);

// ── 5. 곱 ───────────────────────────────────────────────────────────────
P('\n## 5. 곱 닫힘 — 칸 × 칸당 수확 × 수확당 식량등가 × 도착률 = 해 도착 (식량등가) · 같은 몸-해 표본(해 0)');
const fo = full.filter((b) => b.food > 0 && b.harvN > 0 && b.ch.length > 0);
const sc = (b) => YL / b.alive;   // 살아 있던 날로 해를 맞춘다(수확·도착은 비례 · 칸 수는 안 맞춘다)
const mC = mean(fo.map((b) => b.ch.length)), mPk = mean(fo.map((b) => b.harvN * sc(b) / b.ch.length)), mUn = mean(fo.map((b) => b.food / b.harvN)), mDr = mean(fo.map((b) => b.delGot / b.food));
const prodMeans = mC * mPk * mUn * mDr, actual = mean(fo.map((b) => b.delGot * sc(b)));
const perFarmerProd = mean(fo.map((b) => b.ch.length * (b.harvN * sc(b) / b.ch.length) * (b.food / b.harvN) * (b.delGot / b.food)));
P(`- 평균들의 곱: ${f(mC, 2)} × ${f(mPk, 2)} × ${f(mUn, 2)} × ${f(mDr, 3)} = ${f(prodMeans, 1)}`);
P(`- 농부별 곱의 평균: ${f(perFarmerProd, 1)} · 실제 농부 해 도착(관찰기 delGot, 해로 맞춤) 평균: ${f(actual, 1)}`);
P(`- 틈(평균들의 곱 vs 실제): ${f((prodMeans / actual - 1) * 100, 2)} % · (농부별 곱 vs 실제): ${f((perFarmerProd / actual - 1) * 100, 2)} %  ${Math.abs(prodMeans / actual - 1) > .01 ? '← 1 % 넘음: 곱의 항들이 서로 상관(젠센) — 아래 칸 수 · 수확/칸 상관' : ''}`);
const cc = (() => { const x = fo.map((b) => b.ch.length), y = fo.map((b) => b.harvN * sc(b) / b.ch.length), mx = mean(x), my = mean(y); return sum(x.map((v, i) => (v - mx) * (y[i] - my))) / Math.sqrt(sum(x.map((v) => (v - mx) ** 2)) * sum(y.map((v) => (v - my) ** 2))); })();
P(`- 칸 수 ↔ 칸당 수확 상관 r = ${f(cc, 2)} · 독립 표본 위 T1539 delG(몸-날 합산 ×365): ${ydm ? f(yG / ybd * YL, 0) : '-'} vs 관찰기 합산 ${f(pool('delGot'), 0)}  (두 계측기 일치도)`);
P(`- 농부-해 ${fo.length}명 · 칸 중앙 ${f(q(fo.map((b) => b.ch.length), .5), 1)} · 해 도착 중앙 ${f(q(fo.map((b) => b.delGot * sc(b)), .5), 0)}`);

// ── 6. 시간 ─────────────────────────────────────────────────────────────
P('\n## 6. 한 해 일 시간 (h/해 · 살아 있던 날로 해 맞춤 · 해 0 · ' + MINFULL + '날 이상)');
P('정본 = 코드가 낸 일 분(`_t1212Note` 의 게임 분): 갈이/뿌림(`파종`·`모내기` 한 건을 300:80 로 가름) · 김(`논매기`·`김매기`) · 수확 · 개간(`개간`) · 방제 · 물대기 · 그 밖.');
P(HDR);
const cats = ['till', 'sow', 'weed', 'harvest', 'clear', 'pest', 'water', 'other'];
for (const c of cats) P(row(c, full.map((b) => (b.min[c] || 0) / 60 * sc(b))));
P(row('일(위 합)', full.map((b) => sum(cats.map((c) => b.min[c] || 0)) / 60 * sc(b))));
P('표본 걸음(라벨 × 움직임) 분 → h/해: `경작`·`출근` 이면서 움직임 = 걷기 · 안 움직임 = 기다림 · `운반`·`저장` = 곳간 짐 · `휴식`·`식사`·`요양`·`취침` = 쉼 · 일 라벨(`수확`…) = 머무름');
const grp = (key) => { const [l, mv] = key.split('|'); if (l === '경작' || l === '출근') return mv === 'go' ? 'walk' : 'wait'; if (l === '운반' || l === '저장') return 'haul'; if (['휴식', '식사', '요양', '취침'].includes(l)) return 'rest'; if (l === '개간') return 'clear-site'; if (['수확', '모내기', '파종', '논매기', '김매기', '방제', '물대기'].includes(l)) return 'task-stay'; return 'other'; };
const G = {}; const labSeen = {};
for (const b of full) { const t = {}; for (const k in b.lab) { const g = grp(k); t[g] = (t[g] || 0) + b.lab[k]; labSeen[k.split('|')[0]] = (labSeen[k.split('|')[0]] || 0) + b.lab[k]; } for (const g of ['walk', 'wait', 'haul', 'rest', 'clear-site', 'task-stay', 'other']) (G[g] = G[g] || []).push((t[g] || 0) / 60 * sc(b)); G.sum = G.sum || []; G.sum.push(sum(Object.values(t)) / 60 * sc(b)); }
P(HDR); for (const g of Object.keys(G)) P(row('표본 ' + g, G[g], 1));
P(`- 표본 합이 8760 h(=24h×365)에서 얼마나 모자란가: 평균 ${f(mean(G.sum), 0)} h (걸음 사이가 ${120}초 넘는 간격은 버림)`);
P('- 라벨별 표본 분(전 농부-해 합, h): ' + Object.entries(labSeen).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([l, m]) => `${l} ${f(m / 60, 0)}`).join(' · '));
P('- 일 분에 매긴 라벨 → 범주(맵핑): ' + Object.entries(o.noteLab).map(([l, v]) => `${l}→${v.cat} (${v.n}건 · ${f(v.min / v.n, 1)}분/건)`).join(' · '));
P('- 칸 일 라벨(사건 판정): ' + Object.entries(o.labels).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([l, n]) => `${l}:${n}`).join(' · '));

// ── 7. 분모 ─────────────────────────────────────────────────────────────
P('\n## 7. 칸 분모 — 마을 `_farmSet` ÷ econ 농부(예전) vs 몸 농부가 실제 다룬 칸');
P('| 날 | Σ farmSet | Σ econ 농부 | 예전 분모 | 몸 있는 마을 Σ farmSet | 그 마을 Σ 몸 농부 | farmSet÷몸 | 몸이 365일 안에 건드린 칸 ÷ 몸 | 누구든 건드린 칸 ÷ farmSet | 익어서 기다리는 칸 ÷ farmSet |\n|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for (const d of Object.keys(o.vsnap).sort((a, b) => a - b)) {
  const rs = o.vsnap[d], S = (i, g = () => true) => sum(rs.filter(g).map((r) => r[i]));
  const hasB = (r) => r[3] > 0;
  P(`| ${d} | ${S(1)} | ${S(2)} | ${f(S(1) / S(2), 2)} | ${S(1, hasB)} | ${S(3)} | ${f(S(1, hasB) / S(3), 2)} | ${f(S(4, hasB) / S(3), 2)} | ${f(S(5) / S(1), 3)} | ${f(S(6) / S(1), 3)} |`);
}
P('- 열 설명: 「몸이 365일 안에 건드린 칸」= 그 마을들의 몸 농부가 지난 365일 안에 한 번이라도 일한 칸(관찰기 `lastB`) 수 ÷ 몸 농부 수 — 마을 안에서 몸끼리 겹친 칸은 한 번만 셈(몸 수로 나눠 몸당 칸으로 읽는다).');

// ── 8. 윤작 ─────────────────────────────────────────────────────────────
P('\n## 8. 한 칸 안의 작물 바뀜 (마을 전체 · 칸 기록의 처음 60 사건)');
const seqs = {}; let nSeq = 0, nMulti = 0, nMultiYr = 0, nCellYr = 0;
for (const c of cells) {
  const hv = c.seq.filter((s) => s[3] === 'h'); if (!hv.length) continue;
  nSeq++; const cs = [...new Set(hv.map((s) => s[1]))]; if (cs.length >= 2) nMulti++;
  const byYr = {}; for (const s of hv) (byYr[Math.floor((s[0] - o.day0) / YL)] = byYr[Math.floor((s[0] - o.day0) / YL)] || new Set()).add(s[1]);
  for (const yr in byYr) { nCellYr++; if (byYr[yr].size >= 2) nMultiYr++; }
  const k = hv.slice(0, 6).map((s) => s[1]).join('>'); seqs[k] = (seqs[k] || 0) + 1;
}
P(`- 한 번이라도 거둔 칸 ${nSeq} · 전 기간 동안 서로 다른 작물 2 이상: ${f(nMulti / nSeq * 100, 1)} % · 칸-해 ${nCellYr} 중 한 해 안에 2 이상: ${f(nMultiYr / nCellYr * 100, 1)} %`);
P('- 상위 수확 열(처음 6 수확): ' + Object.entries(seqs).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${k} (${n})`).join(' · '));
const tp = c0.length ? c0 : [];
P(`- 심음 ≥ 2 인 칸-해 0: ${f(tp.filter((c) => (c.pl[0] || 0) >= 2).length / Math.max(1, tp.length) * 100, 1)} % · 수확 ≥ 2: ${f(tp.filter((c) => c.hv[0] >= 2).length / Math.max(1, tp.length) * 100, 1)} % · 수확 ≥ 5: ${f(tp.filter((c) => c.hv[0] >= 5).length / Math.max(1, tp.length) * 100, 1)} %`);
P('- 칸당 수확 분포(해 0, 칸 수): ' + [1, 2, 3, 4, 5, 6, 8, 10, 12].map((n, i, a) => { const lo = n, hi = a[i + 1] || 1e9; return `${lo}${hi < 1e9 ? '~' + (hi - 1) : '+'}: ${tp.filter((c) => c.hv[0] >= lo && c.hv[0] < hi).length}`; }).join(' · '));

// ── 9. R2 vs R3 ─────────────────────────────────────────────────────────
P('\n## 9. 200날 — 곳간 식량 읽기(T1260_FOOD_READS) 켬 / 끔 · 개간 문 `_t1606Gain`');
const RS = [['켬(food)', 't1623-food-1020'], ['끔(nofood)', 't1623-nofood-1020']];
const dat = RS.map(([n, t]) => ({ n, t, o: rd('t1623-' + t + '-1020.json'), y: rd('yield-' + t + '-1020.json') }));
const season = (m) => (m === 12 || m <= 2) ? '겨울' : m <= 5 ? '봄' : m <= 8 ? '여름' : '가을';
P('| 항목 | ' + dat.map((d) => d.n).join(' | ') + ' |\n|---|' + dat.map(() => '---:').join('|') + '|');
const cell = (fn) => '| ' + dat.map((d) => { try { return d.o && d.y ? fn(d) : '-'; } catch (e) { return 'err'; } }).join(' | ') + ' |';
const cd = (d) => { const a = { n: 0, g0: 0, gMid: 0, gSum: 0, cleared: 0, nGate: 0 }; for (const m in d.o.clearDec) for (const k in a) a[k] += d.o.clearDec[m][k]; return a; };
P('| 개간 고름 부름 수(몸) ' + cell((d) => cd(d).n));
P('| 문 값 < 1 비율 ' + cell((d) => { const a = cd(d); return f((a.g0 + a.gMid) / a.nGate * 100, 1) + ' %'; }));
P('| 문 값 = 0 비율 ' + cell((d) => { const a = cd(d); return f(a.g0 / a.nGate * 100, 1) + ' %'; }));
P('| 문 값 평균 ' + cell((d) => { const a = cd(d); return f(a.gSum / a.nGate, 3); }));
P('| 개간 고름이 참(개간 결정) ' + cell((d) => cd(d).cleared));
for (const s of ['봄', '여름', '가을', '겨울']) P(`| 개간 결정 · ${s} ` + cell((d) => { let n = 0; for (const m in d.o.clearDec) if (season(+m) === s) n += d.o.clearDec[m].cleared; return n; }));
const last = (d) => d.y.days[d.y.days.length - 1];
P('| 끝 날 ' + cell((d) => last(d).d));
P('| 끝 마을 곳간 식량등가 합(`fe`) ' + cell((d) => f(last(d).fe, 0)));
P('| 끝 곳간 `storage.food` 합(관찰기 snap) ' + cell((d) => { const k = Math.max(...Object.keys(d.o.vsnap).map(Number)); return f(sum(d.o.vsnap[k].map((r) => r[7])), 0); }));
P('| 끝 `fe` 합(관찰기 snap · totalFoodEquivalent) ' + cell((d) => { const k = Math.max(...Object.keys(d.o.vsnap).map(Number)); return f(sum(d.o.vsnap[k].map((r) => r[8])), 0); }));
P('| 끝 인구 ' + cell((d) => last(d).pop));
P('| 빈 마을 ' + cell((d) => last(d).empty));
P('| 굶주림 최대(`hungry`) ' + cell((d) => Math.max(...d.y.days.map((x) => x.hungry))));
P('| 끝 농부(econ) ' + cell((d) => last(d).jobs.farmer));
P('| 끝 밭 칸 합 ' + cell((d) => last(d).cells));
P('| 농부 몸 수확(해 합산 ×365/몸-날) 낱개 ' + cell((d) => { let hb = 0, hu = 0; for (const pid in d.o.bodies) for (const yr in d.o.bodies[pid].y) { hb += d.o.bodies[pid].y[yr].alive; hu += d.o.bodies[pid].y[yr].units; } return f(hu / hb * YL, 0); }));
P('| 농부 몸 수확(식량등가 도착, 해) ' + cell((d) => { let hb = 0, hu = 0; for (const pid in d.o.bodies) for (const yr in d.o.bodies[pid].y) { hb += d.o.bodies[pid].y[yr].alive; hu += d.o.bodies[pid].y[yr].delGot; } return f(hu / hb * YL, 0); }));
P('| 농부 몸 수확(T1539 delG, 해) ' + cell((d) => { let b = 0, g = 0; for (const m in d.y.mon) { const r = d.y.mon[m].farmer; if (r) { b += r.bd; g += r.delG; } } return f(g / b * YL, 0); }));
P('| 개간 결정 달별(달:부름/참/문0/문<1) ' + cell((d) => Object.keys(d.o.clearDec).map(Number).sort((a, b) => a - b).map((m) => { const r = d.o.clearDec[m]; return `${m}:${r.n}/${r.cleared}/${r.g0}/${r.gMid}`; }).join(' ')));
P('\n끝 곳간 저장 칸 상위(관찰기 `stor`) — 마지막 스냅 날:');
for (const d of dat) { if (!d.o) continue; const k = Math.max(...Object.keys(d.o.stor).map(Number)); P(`- ${d.n}  날 ${k}: ` + d.o.stor[k].top.slice(0, 12).map(([a, b]) => `${a} ${f(b, 0)}`).join(' · ') + ` · 합 ${d.o.stor[k].total}`); }
P('\n`t1260FoodOf` 가 읽는 칸 (sim/economy-sim.js:1391): 끔 = `v.storage.food` 한 칸(곡물 · 가공 칸은 안 셈) · 켬 = `totalFoodEquivalent(v)` → (`T1243_FARM_ON`) `storageFoodEquivalent(v)` — 곳간의 먹을 수 있는 모든 품목의 식량등가 합. 위 두 행(`storage.food` 합 vs `fe` 합)이 그 차이다.');
console.log(out.join('\n'));
