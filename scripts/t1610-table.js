#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1610 표 · 제품 무변)
// === scripts/t1610-table.js — T1610 판(끔 · ⓐ T1596 · ⓑ +재생 한 번 · ⓒ +일괄 깎기 · ⓓ +FishBase 빠르기)을 한 표로 ===
//   node scripts/t1610-table.js <runs 폴더> <done.txt> <표 .md> [--arms off,a,b,c,d] [--theta 0.5] [--bin 100]
//   읽는 것: p10-<팔>-1020.json(T1610 탐침) · funnel- · share- · <팔>.json(인구) · done.txt(판 걸린 초 — `<태그> <rc> <초>`)
//   "물고기로 사는 마을" = 끔 판에서 (마을의 곳간 물고기 누계 ÷ 그 마을 인구-날 합) ≥ θ — econ 물고기 1 = NPC 하루치 열량이므로 이 비는 "그 마을 하루 식량 중 물고기가 댄 몫"이다.
const fs = require('fs'), path = require('path');
const a0 = process.argv.slice(2);
const opt = (n, d) => { const i = a0.indexOf('--' + n); return i >= 0 ? a0[i + 1] : d; };
const files = a0.filter((x, i) => !x.startsWith('--') && !(i > 0 && a0[i - 1].startsWith('--')));
const [DIR, DONE, OUTF] = files;
if (!DIR || !DONE || !OUTF) { console.error('쓰는 법: t1610-table.js <runs> <done.txt> <out.md> [--arms off,a,b,c,d] [--theta 0.5] [--bin 100]'); process.exit(2); }
const ARMS = opt('arms', 'off,a,b,c,d').split(','), THETA = +opt('theta', '0.5'), BIN = +opt('bin', '100'), SEED = '1020';
const LAB = { off: '끔(T1596 없음)', a: 'ⓐ T1596', b: 'ⓑ +재생 한 번', c: 'ⓒ +일괄 깎기', d: 'ⓓ +FishBase', d400: 'ⓓ 400날' };
const load = (f) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { return null; } };
const sum = (a) => a.reduce((s, x) => s + x, 0), mean = (a) => (a.length ? sum(a) / a.length : null);
const med = (a) => { const b = a.filter((x) => x != null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const f = (x, n = 1) => (x == null || !Number.isFinite(x) ? '—' : (+x).toFixed(n));
const pc = (a, b) => (b > 0 ? (100 * a / b).toFixed(1) : '—');
const secs = {}; try { for (const l of fs.readFileSync(DONE, 'utf8').split('\n')) { const m = /^(\S+) (-?\d+) (\d+)$/.exec(l.trim()); if (m) secs[m[1]] = +m[3]; } } catch (e) {}
const R = {};
for (const a of ARMS) {
  const p = load(`p10-${a}-${SEED}.json`), fun = load(`funnel-${a}-${SEED}.json`), share = load(`share-${a}-${SEED}.json`), run = load(`${a}.json`);
  if (!p) { R[a] = null; continue; }
  const e = run && run.byseed && run.byseed[SEED] && run.byseed[SEED].eight;
  R[a] = { p, e, fr: fun && fun.rows && fun.rows.fisher, sh: share && share.acc && share.acc.fisher, secs: secs[a], nDays: p.days.length };
}
const have = ARMS.filter((a) => R[a]);
const base = R[have[0]];
// ── 물고기로 사는 마을(끔 판의 정의) ──
const live = {}, ratio = {};
{
  const P = base.p.pv; const last = base.p.days.length ? base.p.days[base.p.days.length - 1].day : 0;
  for (const [vid, v] of Object.entries(P)) {
    const days = v.pop.map((x, d) => (x != null ? d : -1)).filter((d) => d > 0); if (!days.length) continue;
    const popDays = sum(days.map((d) => v.pop[d])), fishEnd = v.fish[last] != null ? v.fish[last] : v.fish[days[days.length - 1]];
    ratio[vid] = { name: v.name, share: popDays > 0 ? fishEnd / popDays : 0, fish: fishEnd, popDays };
    if (popDays > 0 && fishEnd / popDays >= THETA) live[vid] = true;
  }
}
const liveIds = Object.keys(live);
const popAt = (r, vid, day) => { const v = r.p.pv[vid]; if (!v) return null; for (let d = Math.min(day, v.pop.length - 1); d >= 1; d--) if (v.pop[d] != null) return v.pop[d]; return null; };
const lastDay = (r) => (r.p.days.length ? r.p.days[r.p.days.length - 1].day : 0);
const starveOf = (r, vid, day) => { const v = r.p.pv[vid]; if (!v) return 0; for (let d = Math.min(day, v.starve.length - 1); d >= 1; d--) if (v.starve[d] != null) return (v.starve[d] || 0) + (v.fd[d] || 0) * 0; return 0; };
const fdOf = (r, vid, day) => { const v = r.p.pv[vid]; if (!v) return 0; for (let d = Math.min(day, v.fd.length - 1); d >= 1; d--) if (v.fd[d] != null) return v.fd[d] || 0; return 0; };
const stat = (r) => {
  const vs = Object.values(r.p.vs), L = lastDay(r);
  const endMean = vs.map((v) => { for (let d = v.mean.length - 1; d >= 1; d--) if (v.mean[d] != null) return v.mean[d]; return null; });
  const lowMean = vs.map((v) => { let m = Infinity, at = 0; v.mean.forEach((x, d) => { if (x != null && x < m) { m = x; at = d; } }); return m === Infinity ? null : { m, at }; });
  const lowMin = vs.map((v) => { let m = Infinity; v.min.forEach((x) => { if (x != null && x < m) m = x; }); return m === Infinity ? null : m; });
  return { n: vs.length, endMean, lowMean, lowMin, L };
};
const L = ['# T1610 판 표 (스크립트 `scripts/t1610-table.js` 가 쓴 파일)', '', `판 폴더 \`${DIR}\` · 시드 ${SEED} · 팔 ${have.join(' · ')} · 날 ${have.map((a) => R[a].nDays).join(' / ')} · 물고기로 사는 마을 = 끔 판에서 곳간 물고기 ÷ 인구-날 ≥ ${THETA} → ${liveIds.length}곳`, ''];
L.push('## ① 한 줄 비교', '');
L.push('| 항목 | ' + have.map((a) => LAB[a] || a).join(' | ') + ' |', '|' + '---|'.repeat(have.length + 1));
const row = (name, g) => L.push(`| ${name} | ` + have.map((a) => { try { return g(R[a], a); } catch (er) { return '—'; } }).join(' | ') + ' |');
row('판 시간(분 · 벽시계)', (r) => (r.secs != null ? f(r.secs / 60, 1) : '—'));
row('어부 일함 %(몸-날 · T1502 자)', (r) => (r.fr ? pc(r.fr.work, r.fr.bd) : '—'));
row('곳간 물고기 — 몸 (econ 단위)', (r) => (r.sh ? f(r.sh.body, 1) : '—'));
row('곳간 물고기 — 일괄', (r) => (r.sh ? f(r.sh.batch, 1) : '—'));
row('곳간 물고기 — 합', (r) => (r.sh ? f(r.sh.body + r.sh.batch, 1) : '—'));
row('어촌 일터 물 재고 — 끝(마을 중간값)', (r) => f(med(stat(r).endMean), 3));
row('어촌 일터 물 재고 — 가장 낮은 날(마을 중간값)', (r) => f(med(stat(r).lowMean.map((x) => x && x.m)), 3));
row('어촌 일터 물 재고 — 가장 낮은 날이 든 날(중간값)', (r) => f(med(stat(r).lowMean.map((x) => x && x.at)), 0));
row('재고가 0.1 밑으로 간 마을 수(일터 원판 평균 · 가장 낮은 날)', (r) => { const s = stat(r), v = s.lowMean.filter((x) => x); return `${v.filter((x) => x.m < 0.1).length}/${v.length}`; });
row('재고가 0.1 밑으로 간 마을 수(일터 한 곳이라도 · T1567 자)', (r) => { const s = stat(r), v = s.lowMin.filter((x) => x != null); return `${v.filter((x) => x < 0.1).length}/${v.length}`; });
row(`물고기로 사는 ${liveIds.length}곳 — 인구 끝`, (r) => String(sum(liveIds.map((v) => popAt(r, v, lastDay(r)) || 0))));
row(`물고기로 사는 ${liveIds.length}곳 — 인구 끔비(÷ ${LAB[have[0]]})`, (r) => f(sum(liveIds.map((v) => popAt(r, v, lastDay(r)) || 0)) / Math.max(1, sum(liveIds.map((v) => popAt(base, v, lastDay(base)) || 0))), 4));
row(`물고기로 사는 ${liveIds.length}곳 — 굶어 죽음(몸 · 식량 빚)`, (r) => `${sum(liveIds.map((v) => starveOf(r, v, lastDay(r))))} · ${sum(liveIds.map((v) => fdOf(r, v, lastDay(r))))}`);
row('전 마을 굶어 죽음(몸 · 식량 빚)', (r) => `${sum(Object.keys(r.p.pv).map((v) => starveOf(r, v, lastDay(r))))} · ${sum(Object.keys(r.p.pv).map((v) => fdOf(r, v, lastDay(r))))}`);
row('인구 끝(전체)', (r) => (r.e ? String(r.e.pop) : '—'));
row(`인구 끔비(÷ ${LAB[have[0]]})`, (r) => (r.e && base.e ? f(r.e.pop / base.e.pop, 4) : '—'));
row('소멸 마을', (r) => (r.e ? `${r.e.dead}/${r.e.ever}` : '—'));
row('일괄 `t1610Stat` — 던짐 · 모자람 · 빈 물', (r) => (r.p.t1610 && r.p.t1610.casts ? `${r.p.t1610.casts} · ${r.p.t1610.short} · ${r.p.t1610.empty}` : '— (끔)'));
row('일괄 `t1610Stat` — 곳간 kg · 뺀 재고 · 재고×kps', (r) => { const t = r.p.t1610; return t && t.casts ? `${f(t.wantKg, 1)} · ${f(t.tookStock, 2)} · ${f(t.drawStock, 2)}` : '—'; });
row('장부 칸 수(끝 · 가장 큰)', (r) => `${r.p.days[r.p.days.length - 1].size} · ${Math.max(...r.p.days.map((d) => d.size))}`);
row('번짐 호출 수 · CPU 초(탐침 · 번짐만)', (r) => `${r.p.diffuse.calls} · ${f(r.p.diffuse.ms / 1000, 1)}`);
row('번짐이 저장한 칸 수(켬 재생 한 번만)', (r) => (r.p.meta.t1610f && r.p.meta.t1610f.once ? String(r.p.meta.t1610f.saved) : '—'));
row('재생률 r(날) · 번짐 틱 수', (r) => `${r.p.meta.fishR != null ? f(r.p.meta.fishR, 5) : '—'} · ${r.p.meta.t1596 && r.p.meta.t1596.on ? r.p.meta.t1596.ticks : '—'}`);
// ── ② 해마다(구간별)
L.push('', `## ② 구간별(${BIN}날) — 일터 물 재고(마을 중간값) · 빈 칸 · 원판 물 칸 수 · 장부 칸 수`, '');
L.push('| 팔 | 구간 | 일터 물 재고 | 가장 낮은 마을 | 0 인 칸(마을·날 평균) | 만땅 칸 | 원판 물 칸 수 | 장부 칸 수(구간 끝) | 굶어 죽음 누계(구간 끝 · 몸) |', '|' + '---|'.repeat(9));
for (const a of have) {
  const r = R[a], vs = Object.values(r.p.vs), Lm = lastDay(r);
  for (let lo = 1; lo <= Lm; lo += BIN) {
    const hi = Math.min(Lm, lo + BIN - 1), at = (v, k) => { const o = []; for (let d = lo; d <= hi; d++) if (v[k][d] != null) o.push(v[k][d]); return o; };
    const perVil = vs.map((v) => mean(at(v, 'mean'))).filter((x) => x != null);
    const lowV = vs.map((v) => { const o = at(v, 'mean'); return o.length ? Math.min(...o) : null; }).filter((x) => x != null);
    const z = vs.map((v) => mean(at(v, 'zero'))).filter((x) => x != null), fl = vs.map((v) => mean(at(v, 'full'))).filter((x) => x != null);
    const nw = vs.filter((v) => v.nW).map((v) => v.nW);
    const ds = r.p.days.filter((d) => d.day === hi)[0];
    L.push(`| ${LAB[a] || a} | ${lo}–${hi} | ${f(med(perVil), 3)} | ${f(lowV.length ? Math.min(...lowV) : null, 3)} | ${f(mean(z), 1)} | ${f(mean(fl), 1)} | ${f(mean(nw), 1)} | ${ds ? ds.size : '—'} | ${sum(Object.keys(r.p.pv).map((v) => starveOf(r, v, hi)))} |`);
  }
}
// ── ③ 어촌 목록(끔 판 기준)
L.push('', `## ③ 물고기로 사는 마을(θ = ${THETA}) · 끔 판 물고기 몫 상위`, '', '| 마을 | 물고기 ÷ 인구-날(끔) | 곳간 물고기 누계(끔) | 인구 끝: ' + have.join(' · ') + ' |', '|---|---|---|---|');
for (const [vid, x] of Object.entries(ratio).sort((p, q) => q[1].share - p[1].share).slice(0, 14)) L.push(`| ${x.name}${live[vid] ? ' ★' : ''} | ${f(x.share, 3)} | ${f(x.fish, 1)} | ${have.map((a) => popAt(R[a], vid, lastDay(R[a]))).join(' · ')} |`);
L.push('', `분포: 끔 판 물고기 몫 ≥ 0.5 ${Object.values(ratio).filter((x) => x.share >= 0.5).length}곳 · ≥ 0.25 ${Object.values(ratio).filter((x) => x.share >= 0.25).length}곳 · ≥ 0.1 ${Object.values(ratio).filter((x) => x.share >= 0.1).length}곳 · 전체 ${Object.keys(ratio).length}곳`);
L.push('', '_정의: 일터 원판 = 어부 몸이 서 본 일터마다 반경 DRAW_R 원판의 **물 칸만**(끔 팔도 같은 자 · 칸 값 = `rec` 이 지금 낼 값 = 칸의 s 를 칸의 t 부터 지금까지 재생 · 읽기만) · 재고비 = 마을의 일터 원판 물 칸 평균 s ÷ K · "가장 낮은 날" = 판 내내 그 마을 값의 최솟값._');
fs.writeFileSync(OUTF, L.join('\n') + '\n'); console.log('wrote', OUTF);
