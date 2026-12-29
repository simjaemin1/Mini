#!/usr/bin/env node
// T2455 ③ — node tab55.js <이름>=<run.json | 판 폴더>@<마을> … : 한 손님씩 한 줄(먹을 것 분 · 낚음 · kg · 열량 · 부탁 · 문 · 집 · 허기 · 창별 놓침)
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), K = require(path.join(ROOT, 'server/kcal.js')), src = fs.readFileSync(path.join(__dirname, '..', 'T2405_2026-12-26', 'tab05.js'), 'utf8');
const { kind, segs } = new Function(src.match(/const segs = .*\n/)[0] + src.match(/const KS = .*\n/)[0] + src.match(/function kind[\s\S]*?\n}\n/)[0] + 'return { kind, segs };')();
const M = (s) => s == null ? '없음' : (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |'), KO = require(path.join(ROOT, 'server/freshfish.js')).koOf;
row(['판', '먹을 것 분', '낚음 ÷ 던짐', '낚은 것', 'kg', 'kcal', '창 0.2초 밑 · 0.35초 · 그 위(낚음 ÷ 묾)', '채운 부탁', '가입', '집터', '움집', '낮은 허기(분)', '가운데 허기', '끝 허기', '허기 30 밑 분', '보인 때(문 뒤 ms 가운데)', '누름 − 보임 가운데']); row(Array(17).fill('---'));
for (const a of process.argv.slice(2)) {
  const [n, q] = a.split('='), [p, v] = q.split('@'); let r; const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? (fs.existsSync(p + '/run.json') ? p + '/run.json' : `${p}/part-${v}.json`) : p; const J = JSON.parse(fs.readFileSync(f)); r = J.guests ? J.guests.find((x) => x && x.vname === v) : J;
  const F = r.fish || { bites: [], casts: (r.casts || []).length }, w = (lo, hi) => { const b = F.bites.filter((x) => x.win >= lo && x.win < hi); return b.filter((x) => /^낚음/.test(x.res || '')).length + '/' + b.length; }, med = (z) => { z = z.filter(Number.isFinite).sort((x, y) => x - y); return z.length ? Math.round(z[z.length >> 1]) : '—'; };
  const c = {}; let kg = 0, kc = 0; for (const [, i, k] of r.catches || []) { c[i] = (c[i] || 0) + 1; kg += k; kc += K.kcalOf(i); }
  const hu = (r.sick || []).filter((x) => x[1] && typeof x[1].hu === 'number'), lo = hu.reduce((x, y) => !x || y[1].hu < x[1].hu ? y : x, null); let u30 = 0; for (let i = 1; i < hu.length; i++) if (hu[i - 1][1].hu < 30) u30 += Math.min(20, hu[i][0] - hu[i - 1][0]);
  const g = (r.notices || []).map((x) => [x[0], /^(\S+?)에 (.+?) (\d+)을\(를\) 바쳤습니다/.exec(x[1])]).filter((x) => x[1]).map(([t, m]) => `${M(t)} ${m[1]} ${m[2]} ${m[3]}`);
  row([n + ' ' + v, M(segs(r).filter((s) => kind(s) === 0).reduce((x, s) => x + s.dur, 0)), `${(r.catches || []).length}/${F.casts}`, Object.entries(c).map(([i, k]) => KO(i) + ' ' + k).join(' · '), kg.toFixed(1), Math.round(kc), [w(0, 200), w(200, 400), w(400, 1e4)].join(' · '), g.join(' / ') || '0', M(r.ms['가입']), M(r.ms['집터']), M(r.ms['움집']), lo ? `${Math.floor(lo[1].hu)}(${M(lo[0])})` : '—', med(hu.map((x) => x[1].hu)), (r.end || r.now || {}).hunger, M(u30), med(F.bites.map((b) => b.seen)), med(F.bites.map((b) => b.press - b.seen).filter((x) => x < 1000))]);
}
