#!/usr/bin/env node
// (@regress 없음 — 표 셈 · 판정 0 · 제품 무접촉)
// === scripts/t1873-table.js — T1873 표 ㉠(gated 마을-날 · 멈춘 까닭) · ㉡(어촌14 · 임업5 침상이 오른 날 앞 열흘) · ㉢(돌이 까닭인 마을-날) · 덧붙임(광산5 돌) ===
// 쓰임: node scripts/t1873-table.js <out 폴더> 바탕=<판 폴더> 팔2=<판 폴더>   (판 폴더: path22('k' 짓기 줄 · 'v' 직업) · probe(gated · hcap · born) · stone96(돌 곳간 · 목표 · 들여옴 · 나머지))
// 그날 멈춘 까닭(생활층 집 하루 · 'k' 줄 하나):
//   집터 없음 → 방아쇠가 섰는데 집터가 안 섬 = '터 없음' · 방아쇠 안 섬이고 econ 바람 > 0 = '방아쇠 안 섬' · 바람 0 = '바람 0'
//   집터 있음 → 크루 0 = '크루 없음' · 곳간이 비어 멈춤 = '통나무 모자람' · '돌 모자람' · '그 밖 자재' · 멈추지 않고 단계를 올림 = '올림' · 올림 0 = '짓는 중(걸음 · 시공 남음)'
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const OUTD = process.argv[2]; const ARGS = process.argv.slice(3).map((a) => a.split('='));
const R2 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 100) / 100;
const R3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const L = (p) => JSON.parse(zlib.gunzipSync(fs.readFileSync(p)));
const WHY = ['바람 0', '방아쇠 안 섬', '터 없음', '크루 없음', '통나무 모자람', '돌 모자람', '그 밖 자재', '짓는 중(올림 0)', '올림'];
const why = (e) => {
  if (!e[6]) return e[4] ? '터 없음' : (e[3] > 0 ? '방아쇠 안 섬' : '바람 0');
  if (!e[8]) return '크루 없음';
  if (e[12]) return e[13] === 'wood' ? '통나무 모자람' : e[13] === 'stone' ? '돌 모자람' : '그 밖 자재';
  return e[11] > 0 ? '올림' : '짓는 중(올림 0)';
};
const CUT = +(process.env.T1873_CUT || 400);   // 판을 끊은 날(두 판 같은 날까지만 센다)
const PER = [[1, 100], [101, 200], [201, CUT]];

function one(dir) {
  const P = L(path.join(dir, 'path22.json.gz')), Q = L(path.join(dir, 'probe.json.gz')), S = L(path.join(dir, 'stone96.json.gz'));
  // 'k' 줄의 날: W.day(첫 원정 앞은 -1) — 생활층 날과의 차로 메운다
  let off = null; for (const e of P.ev) if (e[0] === 'k' && e[1] >= 0 && e[19] != null) { off = e[19] - e[1]; break; }
  const K = new Map(); for (const e of P.ev) if (e[0] === 'k') { const d = e[1] >= 0 ? e[1] : (off != null && e[19] != null ? e[19] - off : -1); K.set(e[2] + '|' + d, Object.assign(e.slice(), { 1: d })); }
  const ci = Object.fromEntries(Q.cols.map((c, i) => [c, i]));
  const PR = new Map(); for (const r of Q.rows) PR.set(Q.names[r[ci.v]] + '|' + r[ci.d], r);
  const ST = new Map(); for (const r of S.rows) ST.set(r.v + '|' + r.d, r);
  const VJ = new Map(); for (const e of P.ev) if (e[0] === 'v') VJ.set(e[2] + '|' + e[1], e);
  // ㉠
  const ga = PER.map(([a, b]) => {
    let n = 0, g = 0, j = 0; const w = Object.fromEntries(WHY.map((k) => [k, 0]));
    for (const [key, r] of PR) { const d = r[ci.d]; if (d < a || d > b || d > CUT) continue; n++; if (!r[ci.gated]) continue; g++; const e = K.get(key); if (e) { j++; w[why(e)]++; } }
    return { n, g, gs: R3(g / n), j, w: Object.fromEntries(Object.entries(w).map(([k, x]) => [k, R3(x / Math.max(1, j))])) };
  });
  // 온 마을-날 까닭(gated 아님 포함)
  const all = Object.fromEntries(WHY.map((k) => [k, 0])); let nk = 0; for (const e of K.values()) if (e[1] >= 101 && e[1] <= CUT) { all[why(e)]++; nk++; }
  for (const k in all) all[k] = R3(all[k] / nk);
  // ㉡ 어촌14 · 임업5 침상이 오른 날
  const nb = {};
  for (const v of ['어촌14', '임업5']) {
    const rows = []; let prev = null;
    for (let d = 1; d <= CUT; d++) {
      const e = K.get(v + '|' + d); if (!e) continue; const beds = e[17];
      if (prev != null && beds != null && beds > prev) {
        const w = {}; for (let x = d - 10; x < d; x++) { const f = K.get(v + '|' + x); if (f) { const y = why(f); w[y] = (w[y] || 0) + 1; } }
        const e10 = K.get(v + '|' + (d - 10)) || e;
        rows.push({ d, from: prev, to: beds, w: Object.entries(w).sort((p, q) => q[1] - p[1]).map(([k, n]) => k + ' ' + n).join(' · '), stone10: R2(e10[14]), stone: R2(e[14]), wood10: R2(e10[15]), wood: R2(e[15]), N: e[18] });
      }
      if (beds != null) prev = beds;
    }
    nb[v] = rows;
  }
  // ㉢ 돌이 까닭인 마을-날
  const sr = [], wr = [];
  for (const [key, e] of K) {
    const y = why(e); if (y !== '돌 모자람' && y !== '통나무 모자람') continue;
    const [v, ds] = key.split('|'), d = +ds, s = ST.get(key); if (d > CUT) continue; let imp = 0; for (let x = d - 9; x <= d; x++) { const t = ST.get(v + '|' + x); if (t) imp += (t.inOwn || 0) + (t.inVis || 0); }
    const vj = VJ.get(key); const o = { cov: s && s.t && s.t[5] > 0 ? s.s / s.t[5] : null, imp, mason: vj ? (vj[4].mason || 0) : null, wood: e[15], stone: e[14] };
    (y === '돌 모자람' ? sr : wr).push(o);
  }
  const sm = (a) => ({ n: a.length, cov: R2(med(a.map((o) => o.cov))), imp: R2(med(a.map((o) => o.imp))), impZero: R3(a.filter((o) => !(o.imp > 0)).length / Math.max(1, a.length)), mason: med(a.map((o) => o.mason)), stone: R2(med(a.map((o) => o.stone))), wood: R2(med(a.map((o) => o.wood))) });
  // 덧붙임: 광산5 날 201 ~ 280
  const m5 = { mined: 0, crewStone: 0, build: 0, maint: 0, make: 0, subs: 0, out: 0, inn: 0, s0: null, s1: null };
  for (let d = 201; d <= 280; d++) {
    const s = ST.get('광산5|' + d), e = K.get('광산5|' + d); const cs = e ? (e[20] || 0) : 0; m5.crewStone += cs;
    if (s) { m5.mined += (s.rest || 0) + cs; m5.build += s.build || 0; m5.maint += s.maint || 0; m5.make += s.make || 0; m5.subs += s.subs || 0; m5.out += (s.outOwn || 0) + (s.outSell || 0); m5.inn += (s.inOwn || 0) + (s.inVis || 0); if (d === 201) { const p = ST.get('광산5|200'); m5.s0 = p ? p.s : null; } if (d === 280) m5.s1 = s.s; }
  }
  for (const k in m5) m5[k] = R2(m5[k]);
  return { ga, all, nb, sr: sm(sr), wr: sm(wr), m5 };
}
const res = {}; for (const [t, d] of ARGS) res[t] = one(d);
const tags = Object.keys(res);
const M = ['# T1873 표(시드 1020 · Ⓑ 판틀 · ' + tags.join(' ↔ ') + ' · 날 1 ~ ' + CUT + ')', ''];
M.push('## ㉠ 세계 — gated 마을-날 · 멈춘 까닭', '', '| 날 | ' + tags.map((t) => `${t} gated 몫(마을-날)`).join(' | ') + ' |', '|---|' + tags.map(() => '---|').join(''));
PER.forEach(([a, b], i) => M.push(`| ${a}–${b} | ` + tags.map((t) => `${res[t].ga[i].gs}(${res[t].ga[i].g} / ${res[t].ga[i].n})`).join(' | ') + ' |'));
M.push('', 'gated 마을-날을 그날 멈춘 까닭으로 가른 몫(생활층 집 하루 줄과 이은 마을-날):', '', '| 까닭 | ' + tags.flatMap((t) => PER.map(([a, b]) => `${t} ${a}–${b}`)).join(' | ') + ' | ' + tags.map((t) => `${t} 온 마을-날(101–${CUT})`).join(' | ') + ' |', '|---|' + tags.flatMap(() => PER.map(() => '---|')).join('') + tags.map(() => '---|').join(''));
for (const k of WHY) M.push(`| ${k} | ` + tags.flatMap((t) => res[t].ga.map((g) => g.w[k])).join(' | ') + ' | ' + tags.map((t) => res[t].all[k]).join(' | ') + ' |');
for (const v of ['어촌14', '임업5']) for (const t of tags) {
  M.push('', `## ㉡ ${v} · ${t} — 침상이 오른 날 · 그 앞 열흘 멈춘 까닭`, '', '| 날 | 침상 | 사람 | 앞 열흘 까닭 | 돌 곳간 열흘 앞 → 그날 | 통나무 곳간 열흘 앞 → 그날 |', '|---|---|---|---|---|---|');
  const rows = res[t].nb[v]; const show = rows.length > 14 ? rows.slice(0, 14) : rows;
  for (const r of show) M.push(`| ${r.d} | ${r.from} → ${r.to} | ${r.N} | ${r.w} | ${r.stone10} → ${r.stone} | ${r.wood10} → ${r.wood} |`);
  if (rows.length > show.length) M.push(`| … | (그 뒤 ${rows.length - show.length} 번 더) | | | | |`);
}
M.push('', '## ㉢ 자재가 까닭인 마을-날(날 1 ~ ' + CUT + ')', '', '| 칸 | ' + tags.flatMap((t) => [`${t} 돌 모자람`, `${t} 통나무 모자람`]).join(' | ') + ' |', '|---|' + tags.flatMap(() => ['---|', '---|']).join(''));
const C = (name, f) => M.push(`| ${name} | ` + tags.flatMap((t) => [f(res[t].sr), f(res[t].wr)]).join(' | ') + ' |');
C('마을-날', (x) => x.n); C('돌 곳간 ÷ 돌 목표(가운데)', (x) => x.cov); C('그 열흘 돌 들여옴(가운데) · 0 인 몫', (x) => `${x.imp} · ${x.impZero}`); C('석공(가운데)', (x) => x.mason); C('돌 곳간 · 통나무 곳간(가운데 · 크루 뒤)', (x) => `${x.stone} · ${x.wood}`);
M.push('', '## 덧붙임 — 광산5 돌(날 201 ~ 280)', '', '| 칸 | ' + tags.join(' | ') + ' |', '|---|' + tags.map(() => '---|').join(''));
const D = (name, k) => M.push(`| ${name} | ` + tags.map((t) => res[t].m5[k]).join(' | ') + ' |');
D('캔 양(나머지 + 크루가 꺼낸 돌)', 'mined'); D('제 집 짓기 — 크루가 꺼낸 돌', 'crewStone'); D('제 집 짓기 — econ 짓기(v1)', 'build'); D('유지 · 석기 재료 · 살림', 'maint'); D('석기 재료', 'make'); D('살림 몫', 'subs'); D('내보낸 양(실어 냄 + 사 감)', 'out'); D('들여옴', 'inn'); D('곳간 날 200 → 280', 's0'); D('(날 280 곳간)', 's1');
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'tables.md'), M.join('\n') + '\n');
fs.writeFileSync(path.join(OUTD, 'tables.json'), JSON.stringify(res, null, 1));
console.log(M.join('\n'));
