#!/usr/bin/env node
// T2427 — node tab27.js <철>=<앞 판 폴더>,<뒤 판 폴더> … : 이웃 마을 오가기 앞뒤 표(T2425 tab25.js 의 셈 그대로 · 폴더마다 run.json + lot.jsonl)
'use strict';
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '..', 'T2405_2026-12-26', 'tab05.js'), 'utf8');
const { segs } = new Function(src.match(/const segs = .*\n/)[0] + 'return { segs };')(), VID = { 임업1: 10, 어촌1: 5, 광산4: 4 };
const M = (s) => (s == null ? '없음' : (s / 60).toFixed(1)), row = (a) => console.log('| ' + a.join(' | ') + ' |');
function sum(d, v) {
  const r = JSON.parse(fs.readFileSync(d + '/run.json')).guests.find((q) => q.vname === v); if (!r) return null;
  const S = segs(r), k = r.sick || [], lots = fs.readFileSync(d + '/lot.jsonl', 'utf8').trim().split('\n').map((x) => JSON.parse(x)).filter((x) => x.v === VID[v]), t0 = lots.length ? lots[0].t : 0, op = lots.find((x) => x.l);
  const o = { go: 0, back: 0, slow: 0, wait: 0 };
  for (const s of S) { if (/광맥 찾기/.test(s.item)) o.wait += s.dur; const g = /마을로 가기/.test(s.item), b = /마을로 돌아가기/.test(s.item); if (!g && !b) continue; o[g ? 'go' : 'back'] += s.dur; }
  for (let i = 1; i < k.length; i++) if (k[i - 1][1].mv != null && k[i - 1][1].mv < 0.6) o.slow += Math.min(k[i][0] - k[i - 1][0], 20);
  o.fill = (r.notices || []).map((x) => [x[0], /^(\S+?)에 (.+?) (\d+)을\(를\) 바쳤습니다/.exec(x[1]), x[1]]).filter((x) => x[1]).map(([t, m, w]) => `${M(t)} ${m[1] === v ? '제 마을' : m[1]} ${m[2]} ${m[3]}(${(/삯으로 (\S+ \d+)/.exec(w) || [0, '삯 0'])[1]})`);
  o.nbr = o.fill.filter((x) => !/제 마을/.test(x)).length; o.open = op ? (op.t - t0) / 1000 : null; o.c = lots.length ? lots[lots.length - 1].c : 0; o.lot = r.ms['집터']; o.hut = r.ms['움집'];
  const L = k.filter((q) => q[1] && typeof q[1].hu === 'number').reduce((a, q) => (!a || q[1].hu < a[1].hu ? q : a), null); o.lo = L ? `${Math.floor(L[1].hu)}(${M(L[0])}분)` : '—'; o.down = (r.downs || []).length; o.kg = (r.carryMax || {}).kg; o.end = S.length ? S[S.length - 1].start + S[S.length - 1].dur : 0;
  return o;
}
const cols = [['채운 이웃 부탁', (o) => o.nbr], ['가기 분', (o) => M(o.go)], ['돌아오기 분', (o) => M(o.back)], ['문 열린 분', (o) => M(o.open)], ['받아들임', (o) => o.c], ['집터', (o) => M(o.lot)], ['움집', (o) => M(o.hut)], ['걸음 0.6배 밑 분', (o) => M(o.slow)], ['「광맥 찾기」 초', (o) => Math.round(o.wait)], ['낮은 허기', (o) => o.lo], ['쓰러짐', (o) => o.down], ['가장 무거운 짐 kg', (o) => o.kg]];
row(['철 · 마을', ...cols.map((c) => c[0])]); row(['---', ...cols.map(() => '---')]); const F = [];
for (const a of process.argv.slice(2)) { const [n, p] = a.split('='), [A, B] = p.split(','); for (const v of Object.keys(VID)) { const x = sum(A, v), y = sum(B, v); if (!x || !y) continue; row([`${n} ${v}`, ...cols.map((c) => `${c[1](x)} → ${c[1](y)}`)]); F.push([`${n} ${v}`, x, y]); } }
console.log(''); for (const [n, x, y] of F) console.log(`${n}\n  앞: ${x.fill.join(' / ') || '0'}\n  뒤: ${y.fill.join(' / ') || '0'}`);
