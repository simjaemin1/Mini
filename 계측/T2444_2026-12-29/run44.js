#!/usr/bin/env node
// T2444 — T2442 run42.js + 어촌11 · node run44.js 이름=<판 폴더> … : 문이 열린 분 · 어느 길 · 집터 · 움집 · 낮은 허기 · 쓰러짐(문 = lot.jsonl 온보딩 장부 `l`)
'use strict';
const fs = require('fs'), M = (s) => s == null ? '없음' : (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |'), VID = { 임업1: 10, 광산4: 4, 어촌11: 29 };
row(['판', '문 열린 분', '어느 길', '채운 부탁(분)', '집터', '움집', '낮은 허기(분)', '끝 허기', '쓰러짐', '낚음/던짐']); row(Array(10).fill('---'));
for (const a of process.argv.slice(2)) {
  const [n, d] = a.split('='), f = `${d}/run.json`, r = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)).guests[0] : JSON.parse(fs.readFileSync(`${d}/` + fs.readdirSync(d).find((x) => /^part-/.test(x))));
  const L = fs.readFileSync(`${d}/lot.jsonl`, 'utf8').trim().split('\n').filter(Boolean).map((x) => JSON.parse(x)).filter((x) => x.v === VID[r.vname]), i = L.findIndex((x) => x.l), at = i < 0 ? null : (L[i].t - L[0].t) / 1000;
  const N = r.notices || [], give = N.filter((x) => /바쳤습니다/.test(x[1])), site = N.filter((x) => /집터|재료/.test(x[1]) && /보탰|보태었/.test(x[1])), op = N.find((x) => /빈터를 쓰게|내 터를 잡을 수 있습니다/.test(x[1]));
  const last = at == null ? null : [...give, ...site].filter((x) => x[0] <= at + 20).sort((p, q) => p[0] - q[0]).pop();
  const k = (r.sick || []).filter((q) => q[1] && typeof q[1].hu === 'number'), lo = k.reduce((x, q) => !x || q[1].hu < x[1].hu ? q : x, null);
  row([n, M(at), last ? last[1].slice(0, 60) : '—', give.map((x) => `${M(x[0])} ${x[1].split('바쳤')[0].trim()}`).join(' / ') || '0', M((r.ms || {})['집터']), M((r.ms || {})['움집']), lo ? `${Math.floor(lo[1].hu)}(${M(lo[0])})` : '—', (r.end || r.now || {}).hunger, r.downs, `${((r.fish || {}).bites || []).filter((q) => String(q.res || '').startsWith('낚음')).length}/${(r.fish || {}).casts || 0}`]);
  if (process.env.V) console.log(`  장부 ${L.map((x) => M((x.t - L[0].t) / 1000) + ' c' + x.c + (x.l ? ' 열림' : '')).join(' / ')} · 말 ${op ? M(op[0]) + ' ' + op[1] : '없음'}`);
}
