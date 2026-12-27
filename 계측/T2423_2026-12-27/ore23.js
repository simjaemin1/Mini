#!/usr/bin/env node
// T2423 — 광석 갈래 표: node ore23.js 이름=run.json|part-*.json …  (첫 광맥 닿음 = 캐는 칸 「여기가 … 광맥입니다」가 처음 뜬 분 · 덩이 = 알림 줄)
'use strict';
const fs = require('fs'), M = (s) => (s == null ? '없음' : (s / 60).toFixed(1)), V = process.argv.includes('-v');
for (const a of process.argv.slice(2).filter((x) => x !== '-v')) {
  const i = a.indexOf('='), j = JSON.parse(fs.readFileSync(a.slice(i + 1)));
  for (const r of j.guests || [j]) {
    const S = (r.segs || []).map((s, k, L) => Object.assign({}, s, { end: (L[k + 1] || {}).start || s.start + (s.dur || 0) })), ore = S.filter((s) => /광맥/.test(s.guide || '')), at = S.find((s) => /여기가 .*광맥/.test(s.guide || ''));
    const N = r.notices || [], txt = N.map((n) => n[1]), chunks = N.filter((n) => /돌덩이|원석/.test(n[1]) && /캤|얻|\+/.test(n[1]));
    console.log(`${a.slice(0, i)} | 첫 광맥 닿음 ${M(at && at.start)} | 광맥 위 ${M(S.filter((s) => /여기가 .*광맥/.test(s.guide || '')).reduce((t, s) => t + s.end - s.start, 0))}분 | 덩이 알림 ${chunks.length} | 이정표 ${Object.entries(r.ms || {}).map(([k, v]) => k + ' ' + M(v)).join(' · ')} | 쓰러짐 ${(r.downs || []).length || 0} | 끝 가방 ${JSON.stringify(((r.end || r.now || {}).inv) || {})}`);
    if (V) { let last = ''; for (const s of ore) { const t = (/걸어서 닿는 [^.]*광맥[^.]*\.|여기가 [^.]*\.|[^.]*찾는 중[^.]*\./.exec(s.guide) || [''])[0], k = `${s.item} ${t}`; if (k !== last) console.log(`   ${M(s.start)}~${M(s.end)} ${k}`); last = k; } const c = {}; for (const t of txt) if (/광|돌덩이|가려|납품|부탁|곡괭이/.test(t)) c[t] = (c[t] || 0) + 1; console.log(Object.entries(c).slice(0, 40).map(([k, n]) => `   ×${n} ${k}`).join('\n')); }
  }
}
