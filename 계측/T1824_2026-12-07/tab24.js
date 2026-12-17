// T1824 표: node tab24.js  (ⓐ ⓑ ⓒ pick.json · war.json · 장부 · fd)
const fs = require('fs'); const J = (f) => JSON.parse(fs.readFileSync(f)); const R = '/home/user/t1824';
const A = ['a', 'b', 'c'], NM = { a: 'ⓐ 끔', b: 'ⓑ 전사 최소', c: 'ⓒ + 불 한 번' };
const P = {}, W = {}, L = {}, FD = {}; for (const a of A) { P[a] = J(`${R}/${a}/pick.json`); W[a] = J(`${R}/${a}/war.json`); L[a] = J(`${R}/${a}/run/seg-100.t1696obs`).ledger; try { FD[a] = J(`${R}/${a}/run/${a}-1020.fd-deaths.json`); } catch (e) { FD[a] = null; } }
const days = (a) => Object.keys(P[a].dx).map(Number).sort((x, y) => x - y);
const fp = (a) => Object.entries(W[a]).filter(([d, w]) => w && w.fpBefore).map(([d, w]) => d + ' ' + w.fpBefore.slice(0, 12)).join(' · ');
console.log('지문(편성 훅 세계 지문): ' + A.map((a) => NM[a] + ' ' + fp(a)).join(' / ') + '\n');
// 표 가 — 대장장이 열흘 덩이
console.log('### 표 가 — 대장장이(열흘 덩이 · 날 평균)\n');
console.log('| 날 | ' + A.map((a) => `${NM[a]} 대장장이 · 야금공`).join(' | ') + ' | ⓐ 대장장이 줄 부름(→ 일) | ⓑ 대장장이 줄 부름 | ⓑ 전사 줄 부름 |'); console.log('|---|---|---|---|---|---|---|');
const smLine = (a) => { const o = P[a]; const r = o.pickRange; return null; };
for (let b = 101; b <= 241; b += 10) { const cells = A.map((a) => { let s = 0, m = 0, n = 0; for (const d of days(a)) if (d >= b && d < b + 10) { n++; for (const x of Object.values(P[a].dx[d])) { s += x[4]; m += x[3]; } } return n ? `${(s / n).toFixed(1)} · ${(m / n).toFixed(1)}` : '-'; });
  const cnt = (a, re) => { const m = (P[a].all || {})[b] || {}; let c = 0; for (const [k, v] of Object.entries(m)) if (re.test(k)) c += v; return c; };
  console.log(`| ${b} ~ ${b + 9} | ${cells.join(' | ')} | ${cnt('a', /:smith$/)} | ${cnt('b', /:smith$/)} | ${cnt('b', /:warrior$/)} |`); }
// 모든 부름 줄 합(ⓐ ↔ ⓑ)
const tot = (a) => { const m = {}; for (const blk of Object.values(P[a].all || {})) for (const [k, v] of Object.entries(blk)) { const [c, l, j] = k.split(':'); const kk = `${c}:${l} ${j}`; m[kk] = (m[kk] || 0) + v; } return m; };
const ta = tot('a'), tb = tot('b'); const keys = [...new Set([...Object.keys(ta), ...Object.keys(tb)])].sort((x, y) => (tb[y] || 0) + (ta[y] || 0) - (tb[x] || 0) - (ta[x] || 0));
console.log('\n모든 부름이 돌아간 줄(날 101 ~ 250 합 · ⓐ ↔ ⓑ): ' + keys.slice(0, 14).map((k) => `${k} ${ta[k] || 0} ↔ ${tb[k] || 0}`).join(' · '));
// 대장장이 들고 남
for (const a of ['a', 'b']) { const ev = P[a].smev || []; const by = (f) => { const m = {}; for (const e of ev) { const k = f(e); m[k] = (m[k] || 0) + 1; } return Object.entries(m).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + v).join(' · '); };
  console.log(`\n${NM[a]} 대장장이 들어옴 ${ev.filter((e) => e.dir === 'in').length}(${by((e) => e.dir === 'in' ? e.site + ' ← ' + e.from : '-').replace(/- \d+( · )?/, '')}) · 빠짐 ${ev.filter((e) => e.dir === 'out').length}(${by((e) => e.dir === 'out' ? e.site + ' → ' + e.to : '-').replace(/- \d+( · )?/, '')})`);
  const wi = P[a].ev.filter((e) => e.dir === 'in'); const fj = {}; for (const e of wi) fj[e.from] = (fj[e.from] || 0) + 1; console.log(`  전사가 된 사람(전환) ${wi.length}: ${Object.entries(fj).map(([k, v]) => k + ' ' + v).join(' · ')}`); }
// 마을별 대장장이(붓는 마을)
console.log('\n붓는 마을 대장장이(날 150 · 200 · 250 · ⓐ / ⓑ / ⓒ) · 부은 청동 누계:');
for (const n of ['광산1', '어촌1', '임업2', '광산4', '광산5']) console.log(`- ${n}: ` + [150, 200, 250].map((d) => A.map((a) => { const x = P[a].dx[d] && P[a].dx[d][n]; return x ? `${x[3]}(${x[5].toFixed(1)})` : '-'; }).join(' / ')).join(' · '));
// 표 나 — 값 (날 200 · 250)
console.log('\n### 표 나 — 값\n');
const row = (a, D) => { const day = P[a].day; let T = 0, Wn = 0, N = 0; for (const r of Object.values(day[D])) { T += r[3]; Wn += r[1]; N += r[0]; }
  let ss = 0, tc = 0, fs0 = 0, tr = [], bz = 0, smC = 0, smW = 0, cw = 0; for (const d of days(a)) if (d > 100 && d <= D) for (const x of Object.values(P[a].dx[d])) { ss += x[0]; tc += x[1]; if (x[9] != null && x[9] < 0.999) fs0++; cw += x[8]; }
  for (const x of Object.values(P[a].dx[D])) { if (x[2] != null) tr.push(x[2]); bz += x[5]; smC += x[6]; smW += x[7]; }
  tr.sort((p, q) => p - q); const ww = W[a][String(D)]; let def = 0, sw = 0, ch = 0, left = 0, bzl = 0;
  if (ww) for (const r of ww.rows) { if (!r.def) continue; const c = r.def.comp; def += r.def.total; ch += c.champion; sw += c.champion + c.dagger; const s = Math.floor((r.weapon || 0) * (r.swordFrac ?? 0.5)); const b2 = Math.min(s, Math.round(s * Math.max(0, Math.min(1, r.q1344 || 0)))); left += Math.max(0, s - c.champion - c.dagger); bzl += Math.max(0, b2 - c.champion); }
  const fdv = FD[a] ? (FD[a].rows.find((x) => x[0] === D) || [])[1] : null;
  const woodDay = Object.entries(W[a].wood || {}).filter(([d]) => +d > 100 && +d <= D).reduce((s, [, v]) => s + v, 0);
  return `| ${NM[a]} 날 ${D} | ${(Wn / T).toFixed(2)} | ${N} | ${fdv} | ${ss} | ${tc} | ${tr[Math.floor(tr.length / 2)]} | ${bz.toFixed(1)} | ${smC.toFixed(1)} · ${smW.toFixed(1)} | ${woodDay.toFixed(0)} · ${cw.toFixed(0)} | ${fs0} | ${sw}(${ch}) · ${left}(${bzl}) |`; };
console.log('| 팔 · 날 | 전사 ÷ 목표 | 사람 | 굶어 죽음 누계 | 돌 모자란 마을-날(101 ~) | 도구 바닥 마을-날 | 도구 ÷ 바람(마을 가운데) | 부은 청동 누계 | 제련 숯 · 통나무 누계 | 곳간 통나무 쓴 양(101 ~ · 세계 · 편성 훅 ↔ 날 줄) | 땔감 모자란 마을-날 | 방어 검 든(청동) · 남은 검(청동) |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const D of [200, 250]) for (const a of A) console.log(row(a, D));
// 세계 전사 ÷ 목표 열흘
console.log('\n세계 전사 ÷ 목표(열흘 덩이): ' + [101, 151, 201, 241].map((b) => `${b} ~ ${b + 9}: ` + A.map((a) => { let t = 0, w = 0; for (let d = b; d < b + 10; d++) { const day = P[a].day[d]; if (!day) continue; for (const r of Object.values(day)) { t += r[3]; w += r[1]; } } return (w / t).toFixed(2); }).join(' / ')).join(' · '));
