// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1694 할 일 5) 거의 안 움직인 마을(t1674-recon 의 가 판 갈래)의 지은 침상이 날 140 ~ 240 에 멈춘 까닭 — 집터 · 크루 · 목재 · 주거 바람
// 쓰는 법: node scripts/t1694-beds.js <recon JSON> <가 판 폴더> <끔 판 폴더> <내보낼 md>
//   로그 날 = 그 줄 앞의 가장 최근 캐러밴 줄 "(econ dA→" 의 A(어림 · 하루 안팎) · 집터 = "생활층 신축 터 — 크루 시공 시작" · 완공 = "생활층 신축 움집 완공"
//   probe: 지은 침상(mapBeds) · 사람(N) · econ 주거(housing) · 곳간(fe) · curve: 곳간 목재 · 일(석수 · 나무꾼)
//   집터 방아쇠(서버 `houseSiteWant`): ceil(max(사람, 주거 + 그날 올리고 싶던 몫)/6) > 지은 칸 + 집터 — 주거 + 바람 ≤ 지은 침상이면 안 선다
'use strict';
const fs = require('fs'), zlib = require('zlib');
const [RF, GA, OFF, OUT] = process.argv.slice(2);
const R = JSON.parse(fs.readFileSync(RF, 'utf8'));
const NAMES = R.cls.ga['거의 안 움직임'].names, S = new Set(NAMES);
const gz = (f) => zlib.gunzipSync(fs.readFileSync(f));
function load(D) {
  const P = JSON.parse(gz(D + '/probe.json.gz')), ci = Object.fromEntries(P.cols.map((c, i) => [c, i]));
  const pr = new Map(); for (const r of P.rows) { const n = P.names[r[ci.v]]; if (S.has(n)) pr.set(n + '|' + r[ci.d], { N: r[ci.N], beds: r[ci.mapBeds], housing: r[ci.housing], fe: r[ci.fe], born: r[ci.born] }); }
  const C = JSON.parse(gz(D + '/curve.json.gz')), cu = new Map();
  for (const [d, row] of C.days) row.forEach((r, i) => { const n = C.names[i]; if (!S.has(n)) return; const jobs = String(r[11] || ''); const j = (k) => { const m = jobs.match(new RegExp(k + '(\\d+)')); return m ? +m[1] : 0; }; cu.set(n + '|' + d, { wood: r[2], mason: j('mason'), lumber: j('lumberjack') }); });
  const ev = {}; let day = 0;
  for (const ln of gz(D + '/run-1020.log.gz').toString('utf8').split('\n')) {
    const m = ln.match(/\(econ d(\d+)→/); if (m) { const a = +m[1]; if (a > day) day = a; continue; }
    const s = ln.match(/\[([^\]]+)\] 생활층 신축 (터|움집 완공)/); if (!s || !S.has(s[1])) continue;
    const e = ev[s[1]] || (ev[s[1]] = []); e.push([day, s[2] === '터' ? 'start' : 'done']);
  }
  return { pr, cu, ev };
}
const W = { ga: load(GA), off: load(OFF) };
const WIN = [[100, 139], [140, 179], [180, 219], [220, 259], [260, 299]];
const M = [];
M.push('## 5. 거의 안 움직인 ' + NAMES.length + ' 마을 — 지은 침상이 멈춘 때의 집터 · 크루 · 목재(가 · 끔)', '',
  '| 판 | 날 | 집터 시작 | 완공 | 창 끝에 열린 집터(마을) | 열린 채 20날 넘은 집터(마을) | 곳간 목재 0 인 마을-날 | 석수 · 나무꾼(평균 · 창 첫날) | 지은 침상 / 사람 / econ 주거(창 첫날 합) | 사람 ≥ 침상 − 1 인 마을-날 몫 | 출생 |', '|---|---|---|---|---|---|---|---|---|---|---|');
for (const [t, X] of Object.entries(W)) {
  for (const [a, b] of WIN) {
    let st = 0, dn = 0, open = 0, stale = 0, w0 = 0, vd = 0, full = 0, born = 0, ms = 0, lj = 0, B = 0, N = 0, Hh = 0;
    for (const n of NAMES) {
      const e = X.ev[n] || [];
      for (const [d, k] of e) if (d >= a && d <= b) { if (k === 'start') st++; else dn++; }
      // 창 끝에 열린 집터: 마지막 시작이 마지막 완공 뒤
      let ls = -1, ld = -1; for (const [d, k] of e) if (d <= b) { if (k === 'start') ls = d; else ld = d; }
      if (ls > ld) { open++; if (b - ls > 20) stale++; }
      for (let d = a; d <= b; d++) { const p = X.pr.get(n + '|' + d), c = X.cu.get(n + '|' + d); if (!p) continue; vd++; born += p.born || 0; if (c && !(c.wood > 0.5)) w0++; if (p.beds != null && p.N >= p.beds - 1) full++; }
      const p0 = X.pr.get(n + '|' + a), c0 = X.cu.get(n + '|' + a);
      if (p0) { B += p0.beds || 0; N += p0.N || 0; Hh += p0.housing || 0; }
      if (c0) { ms += c0.mason; lj += c0.lumber; }
    }
    M.push(`| ${t} | ${a} ~ ${b} | ${st} | ${dn} | ${open} | ${stale} | ${w0} / ${vd} | ${(ms / NAMES.length).toFixed(1)} · ${(lj / NAMES.length).toFixed(1)} | ${Math.round(B)} / ${N} / ${Math.round(Hh)} | ${(full / Math.max(1, vd)).toFixed(2)} | ${born} |`);
  }
}
// 마을 다섯(가 판 날 140 사람이 많은 차례)의 날 표
const top = NAMES.slice().sort((x, y) => ((W.ga.pr.get(y + '|140') || {}).N || 0) - ((W.ga.pr.get(x + '|140') || {}).N || 0)).slice(0, 5);
for (const n of top) {
  M.push('', `### ${n}(가 판) — 10날마다`, '', '| 날 | 사람 | 지은 침상 | econ 주거 | 곳간 식량 fe | fe ÷ (25 × 사람) | 곳간 목재 | 석수 · 나무꾼 | 그 창의 집터 시작 · 완공 | 열린 집터(시작 날) | 출생(창) |', '|---|---|---|---|---|---|---|---|---|---|---|');
  const e = W.ga.ev[n] || [];
  for (let d = 130; d <= 260; d += 10) {
    const p = W.ga.pr.get(n + '|' + d), c = W.ga.cu.get(n + '|' + d); if (!p) continue;
    let st = 0, dn = 0, ls = -1, ld = -1, born = 0; for (const [x, k] of e) { if (x > d - 10 && x <= d) { if (k === 'start') st++; else dn++; } if (x <= d) { if (k === 'start') ls = x; else ld = x; } }
    for (let x = d - 9; x <= d; x++) { const q = W.ga.pr.get(n + '|' + x); if (q) born += q.born || 0; }
    M.push(`| ${d} | ${p.N} | ${p.beds} | ${Math.round(p.housing)} | ${Math.round(p.fe)} | ${(p.fe / (25 * p.N)).toFixed(2)} | ${c ? c.wood : '—'} | ${c ? c.mason + ' · ' + c.lumber : '—'} | ${st} · ${dn} | ${ls > ld ? ls : '—'} | ${born} |`);
  }
}
fs.writeFileSync(OUT, M.join('\n') + '\n');
console.log(M.slice(0, 14).join('\n'));
