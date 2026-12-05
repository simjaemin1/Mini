// (@regress 없음 — 표 짜는 기계 · 판 JSON 만 읽는다 · 제품 무접촉) T1626 긴 판 표: node scripts/t1626-long-table.js <판 디렉터리> > 표-긴판.md
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const D = process.argv[2] || '/tmp/t1626long';
const load = (n) => { for (const f of [path.join(D, n + '.json'), path.join(D, n + '.json.gz')]) { try { const b = fs.readFileSync(f); return JSON.parse(f.endsWith('.gz') ? zlib.gunzipSync(b) : b); } catch (e) {} } return null; };
const LABS = [1020, 7, 42, 102, 12, 13, 14, 15, 16, 17], SRVS = [1020, 7, 42];
const med = (a) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2) : null; };
const mean = (a) => { a = a.filter((x) => x != null && isFinite(x)); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; };
const sd = (a) => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1)) : null; };
const f = (x, k = 1) => x == null ? '—' : (Math.abs(x) >= 1000 ? Math.round(x).toLocaleString('en') : (+x).toFixed(k).replace(/\.0+$/, ''));
const last = (r) => r.days[r.days.length - 1];
const tailAvg = (r, fn, n = 100) => mean(r.days.slice(-n).map(fn));
const sumKeys = (o, re) => { let s = 0; for (const k in (o || {})) if (re.test(k)) s += o[k]; return s; };
const keyv = (o, k) => (o && o[k]) || 0;
const jobTail = (r, j, n = 100) => mean(r.lx.jobs.slice(-n).map((o) => Array.isArray(j) ? j.reduce((s, k) => s + (o[k] || 0), 0) : (o[j] || 0)));
const walkDays = (r, a, b) => r.dist[a][b] / (r.meta.speed || 7200);
const out = [];
const P = (s = '') => out.push(s);
const R = {};
for (const kind of ['lab', 'srv']) for (const s of (kind === 'lab' ? LABS : SRVS)) for (const a of [0, 2]) { const r = load(`${kind}-a${a}-${s}`); if (r) R[`${kind}-${a}-${s}`] = r; }
const get = (kind, a, s) => R[`${kind}-${a}-${s}`];
const rows = (kind, seeds, title) => {
  P(`### ${title}`); P();
  P('| 시드 | 끝 인구 끔 | 끝 인구 켬 | 켬/끔 | 굶어 죽음 끔 → 켬 | 빈 마을(끝 · 가장 많았던 날) 끔 → 켬 | 청동 든 마을(끝) 끔 → 켬 | 청동 날 생산 합(꼬리100) 끔 → 켬 |'); P('|---|---|---|---|---|---|---|---|');
  const ratios = [], pairs = [];
  for (const s of seeds) { const a = get(kind, 0, s), b = get(kind, 2, s); if (!a || !b) { P(`| ${s} | ${a ? last(a).pop : '—'} | ${b ? last(b).pop : '—'} | — | | | | |`); continue; }
    const la = last(a), lb = last(b); const rr = lb.pop / la.pop; ratios.push(rr); pairs.push([la.pop, lb.pop]);
    const bz = (r) => Object.keys(r.lx.firstBronze).length;
    P(`| ${s} | ${f(la.pop)} | ${f(lb.pop)} | ${f(rr, 3)} | ${f(a.lx.fd[a.lx.fd.length - 1][0])} → ${f(b.lx.fd[b.lx.fd.length - 1][0])} | ${la.empty}(${Math.max(...a.days.map((x) => x.empty))}) → ${lb.empty}(${Math.max(...b.days.map((x) => x.empty))}) | ${bz(a)} → ${bz(b)} | ${f(tailAvg(a, (x) => keyv(x.prod, 'bronze')), 2)} → ${f(tailAvg(b, (x) => keyv(x.prod, 'bronze')), 2)} |`); }
  if (ratios.length) {
    const lower = pairs.filter((p) => p[1] < p[0]).length;
    P(); P(`- 켬 < 끔 인 시드 **${lower}/${pairs.length}** · 켬 > 끔 **${pairs.length - lower}/${pairs.length}** (같은 방향 = 많은 쪽 ${Math.max(lower, pairs.length - lower)}/${pairs.length}) · 켬/끔 가운데 ${f(med(ratios), 3)} · 평균 ${f(mean(ratios), 3)}`);
    const A = pairs.map((p) => p[0]), B = pairs.map((p) => p[1]);
    P(`- **흩어짐(시드 사이 인구 표준편차 · 변동계수)** 끔 ${f(sd(A), 0)} (${f(sd(A) / mean(A) * 100, 2)} %) · 켬 ${f(sd(B), 0)} (${f(sd(B) / mean(B) * 100, 2)} %) · 시드별 짝 차(켬 − 끔)의 평균 ${f(mean(pairs.map((p) => p[1] - p[0])), 0)} ± ${f(sd(pairs.map((p) => p[1] - p[0])), 0)}`);
  }
  P();
};
const agg = (kind, seeds, title) => {
  P(`### ${title} — 시드 평균(꼬리 100날 평균 · 끔 → 켬)`); P();
  const J = [['광부 miner', 'miner'], ['대장장이 smith', 'smith'], ['무기·갑옷 대장 weapon+armor', ['weaponsmith', 'armorsmith']], ['석공 mason', 'mason'], ['채집꾼 forager (약초꾼 직업은 없음 — 약재는 채집 산물)', 'forager']];
  P('| 항목 | 끔 | 켬 |'); P('|---|---|---|');
  const pr = (name, fa, fb) => P(`| ${name} | ${f(fa, 2)} | ${f(fb, 2)} |`);
  const S = seeds.filter((s) => get(kind, 0, s) && get(kind, 2, s)); if (!S.length) { P('| (판 없음) | | |'); P(); return; }
  const m = (a, fn) => mean(S.map((s) => fn(get(kind, a, s))));
  for (const [n, j] of J) pr(n, m(0, (r) => jobTail(r, j)), m(2, (r) => jobTail(r, j)));
  const keys = new Set(); for (const s of S) for (const a of [0, 2]) { for (const o of get(kind, a, s).lx.keySt.slice(-1)) for (const k in o) keys.add(k); for (const o of get(kind, a, s).lx.keyPr.slice(-100)) for (const k in o) keys.add(k); }
  for (const k of [...keys].sort()) { pr(`곳간 ${k}`, m(0, (r) => tailAvg(r, () => 0) + (mean(r.lx.keySt.slice(-100).map((o) => o[k] || 0)))), m(2, (r) => mean(r.lx.keySt.slice(-100).map((o) => o[k] || 0)))); }
  for (const k of [...keys].sort()) { const g = (r) => mean(r.lx.keyPr.slice(-100).map((o) => o[k] || 0)); if (m(0, g) || m(2, g)) pr(`생산(날) ${k}`, m(0, g), m(2, g)); }
  pr('청동(곳간 bronze 합 · 마지막날 `st`)', m(0, (r) => last(r).st.bronze), m(2, (r) => last(r).st.bronze));
  pr('청동 도구 곳간(`bt` 마지막날)', m(0, (r) => last(r).bt), m(2, (r) => last(r).bt));
  pr('청동 무기 낸 마을(`_bronzeWeaponMade>0` 마지막날)', m(0, (r) => last(r).bw != null ? last(r).bw : r.lx.fd[r.lx.fd.length - 1][1]), m(2, (r) => last(r).bw != null ? last(r).bw : r.lx.fd[r.lx.fd.length - 1][1]));
  pr('청동 든 마을(처음 든 적 있는 곳 수 · 끝)', m(0, (r) => Object.keys(r.lx.firstBronze).length), m(2, (r) => Object.keys(r.lx.firstBronze).length));
  pr('캐러밴 보낸 수(누적)', m(0, (r) => last(r).sent), m(2, (r) => last(r).sent));
  pr('실어 보낸 짐(누적 cargo)', m(0, (r) => last(r).cargo), m(2, (r) => last(r).cargo));
  pr('손절(빈손 귀환 bail 누적)', m(0, (r) => last(r).bail), m(2, (r) => last(r).bail));
  pr('재경로(reroute 누적)', m(0, (r) => last(r).reroute), m(2, (r) => last(r).reroute));
  pr('교역 장부 줄 수(tl 마지막)', m(0, (r) => last(r).tl), m(2, (r) => last(r).tl));
  P(); P('#### 낡은 소식 손해 (캐러밴이 떠날 때 본 도착 마을 값 `pTo_at_depart` ↔ 닿은 날 값 `sent.pAtTo` — 끔에서도 세계는 변해서 0 이 아니다 · 끔 ↔ 켬 차이가 켬이 보탠 몫)'); P();
  P('| 항목 | 끔 | 켬 |'); P('|---|---|---|');
  const st = (a, fn) => mean(S.map((s) => fn(get(kind, a, s).lx.stale)));
  const rowS = (n, fn, k = 1) => P(`| ${n} | ${f(st(0, fn), k)} | ${f(st(2, fn), k)} |`);
  rowS('짝지은 닿음(건)', (x) => x.n, 0); rowS('팔린 건', (x) => x.nSold, 0); rowS('빈손 귀환·재경로 건', (x) => x.nBail, 0);
  rowS('도착값이 떠날 때 본 값의 80 % 미만인 건("낡은 값 손해")', (x) => x.nStale, 0); rowS('  그 손해 크기(Σ 양 × (떠날 때 값 − 닿은 값))', (x) => x.size, 0);
  rowS('도착값이 출발 마을 값의 절반 미만인 건의 손실(Σ 양 × 차)', (x) => x.sunkLoss, 0); rowS('빈 마을로 간 캐러밴(떠난 날 기준)', (x) => x.nEmptyDest, 1);
  P();
};
const bands = (kind, seed) => {
  const a = get(kind, 0, seed), b = get(kind, 2, seed); if (!a || !b) { P(`(${kind} 시드 ${seed} 판 없음)`); return; }
  const ln = a.meta.landTin, mines = ln.map((x, i) => [x, i]).filter((p) => p[0] > 0.5 * Math.max(...ln)).map((p) => p[1]); const N = ln.length;
  const wd = Array.from({ length: N }, (_, i) => Math.min(...mines.map((m) => walkDays(a, i, m))));
  const ord = [...Array(N).keys()].sort((x, y) => wd[x] - wd[y]); const nb = 5, per = Math.ceil(N / nb);
  P(`#### ${kind} 시드 ${seed} — 광산(land.tin ≥ 최대의 절반 · ${mines.length}곳: ${mines.map((m) => a.names[m]).join(' ')})까지 걷는 날(거리 ÷ ${a.meta.speed} econ/일)`); P();
  P('| 띠 | 걷는 날 | 마을 | 청동이 처음 든 날(가운데 · 든 마을 수) 끔 → 켬 | 주석 값(끝 · 가운데) 끔 → 켬 | 광부 몫(꼬리 마지막 표본 · 광부/인구) 끔 → 켬 | 인구(마을 평균 · 끝) 끔 → 켬 |'); P('|---|---|---|---|---|---|---|');
  for (let q = 0; q < nb; q++) { const idx = ord.slice(q * per, (q + 1) * per); if (!idx.length) continue;
    const fb = (r) => { const v = idx.map((i) => r.lx.firstBronze[i]).filter((x) => x != null); return `${f(med(v), 0)} (${v.length}/${idx.length})`; };
    const tp = (r) => med(idx.map((i) => { for (let d = r.tinPx.length - 1; d >= 0; d--) if (r.tinPx[d][i] != null) return r.tinPx[d][i]; return null; }));
    const ms = (r) => { const v = r.lx.vill[r.lx.vill.length - 1][1], p = r.pops[r.pops.length - 1]; let m = 0, n = 0; for (const i of idx) { m += v[i]; n += p[i]; } return n ? m / n * 100 : 0; };
    const pp = (r) => mean(idx.map((i) => r.pops[r.pops.length - 1][i]));
    P(`| ${q + 1} | ${f(wd[idx[0]], 2)} ~ ${f(wd[idx[idx.length - 1]], 2)} | ${idx.length} | ${fb(a)} → ${fb(b)} | ${f(tp(a), 2)} → ${f(tp(b), 2)} | ${f(ms(a), 2)} % → ${f(ms(b), 2)} % | ${f(pp(a), 0)} → ${f(pp(b), 0)} |`); }
  P();
};
P('# T1626 할 일 1~5 — 긴 판 표 (켬 = `T1625_KNOWN_WORLD=2` ㉯ · 끔 = 안 켬)'); P();
P(`판: 랩 t17(\`scripts/t17-metrics.js\` 를 \`scripts/t1626-long-observe.cjs\` 로 감싼 것 · 800날 · 시드 ${LABS.join(' ')}) · 서버 \`scripts/t577-server-run.js\` 730날 가상 시계 시드 ${SRVS.join(' ')}. 판틀 \`계측/T1626_2026-12-05/판틀/긴판-lab.sh\` · \`긴판-srv.sh\`. 한 판이 안 끝났으면 그 칸은 —.`); P();
P('## 1. 끝 상태'); P();
rows('lab', LABS, '랩 800날 × 시드 열'); agg('lab', LABS, '랩 직업 · 광물 · 교역 · 낡은 소식');
rows('srv', SRVS, '서버 730날'); agg('srv', SRVS, '서버 직업 · 광물 · 교역 · 낡은 소식');
P('## 2. 광산에서의 거리별 5띠'); P(); for (const s of [1020, 7, 42]) bands('lab', s); for (const s of SRVS) bands('srv', s);
// 2b 청동 처음 든 날 곡선
P('## 2b. 청동이 든 마을 수의 날 곡선 (시드 1020 · 랩 · 끔 → 켬)'); P();
{ const a = get('lab', 0, 1020), b = get('lab', 2, 1020); if (a && b) { P('| 날 | 청동 든 마을 끔 | 켬 | 인구 끔 | 켬 | 빈 마을 끔 | 켬 |'); P('|---|---|---|---|---|---|---|');
  const cnt = (r, d) => Object.values(r.lx.firstBronze).filter((x) => x <= d).length;
  for (const d of [20, 50, 100, 200, 300, 400, 600, 800]) { const i = Math.min(d, a.days.length) - 1, j = Math.min(d, b.days.length) - 1; P(`| ${d} | ${cnt(a, d)} | ${cnt(b, d)} | ${f(a.days[i].pop)} | ${f(b.days[j].pop)} | ${a.days[i].empty} | ${b.days[j].empty} |`); } P(); } }
P('## 3. 값 번짐 (광맥이 새로 열린 날 → 바뀐 값이 닿은 마을 수)'); P();
for (const kind of ['lab']) { const a = load(`${kind}-vein-a0`), b = load(`${kind}-vein-a2`);
  if (!a || !b) { P('(광맥 판 없음)'); continue; }
  const v0 = a.meta.vein && a.meta.vein.day, v2 = b.meta.vein && b.meta.vein.day; P(`광맥: 날 ${v0} · ${a.meta.vein && a.meta.vein.name} \`land.tin\` ${a.meta.vein && a.meta.vein.before} → 설정값. 끔 = 값표 지문이 바뀐 마을 수(값 번짐 · 지문은 광맥 말고 날씨 따위로도 바뀌어 하한이 아니다) · 켬 = 그 마을의 바뀐 스냅을 아는 마을 수(\`kw.vk\`).`); P();
  const sp = (r, d0, kw) => { const o = {}; for (let t = 1; t <= 60; t++) { const di = r.days.findIndex((x) => x.d === d0 + t); if (di < 0) break; if (kw) o[t] = r.days[di].kw ? r.days[di].kw.vk : null; else { const base = r.px[di - 1]; o[t] = r.px[di].filter((h, i) => h !== base[i]).length; } } return o; };
  const A = sp(a, v0, false), B = sp(b, v2, true);
  P('| 열린 뒤 날 | 끔(값표가 바뀐 마을) | 켬(바뀐 소식을 아는 마을) |'); P('|---|---|---|');
  for (const t of [1, 2, 3, 5, 8, 11, 15, 20, 30, 40, 60]) P(`| ${t} | ${A[t] != null ? A[t] : '—'} | ${B[t] != null ? B[t] : '—'} |`);
  const first = (o, n) => { for (const t in o) if (o[t] >= n) return +t; return null; };
  P(); P(`- 10곳 · 25곳 · 50곳에 닿은 날(끔 → 켬): ${first(A, 10)} · ${first(A, 25)} · ${first(A, 50)} → ${first(B, 10)} · ${first(B, 25)} · ${first(B, 50)}`); P(); }
P('## 4. 걷는 거리 · 시계'); P();
P('| 판 | 날 | 날마다 econ 틱 ms(마지막 100날 평균 · `tick`) | 날마다 CPU ms(`cpu`) | rss MB(마지막 · 가장 큰) | heap MB(마지막) |'); P('|---|---|---|---|---|---|');
for (const kind of ['lab', 'srv']) for (const s of (kind === 'lab' ? [1020, 7, 42] : SRVS)) for (const a of [0, 2]) { const r = get(kind, a, s); if (!r) continue; P(`| ${kind} ${a ? '켬' : '끔'} ${s} | ${last(r).d} | ${f(tailAvg(r, (x) => x.tick), 0)} | ${f(tailAvg(r, (x) => x.cpu), 0)} | ${last(r).rss} · ${Math.max(...r.days.map((x) => x.rss))} | ${last(r).heap} |`); }
P();
fs.writeSync(1, out.join('\n') + '\n');
