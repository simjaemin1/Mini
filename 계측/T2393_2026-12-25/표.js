#!/usr/bin/env node
// (@regress 없음 — 계측 · T2393) miss-probe 의 줄(jsonl)을 엔진 · 화면 수 · 손마다 묶어 표로: node 표.js <파일…> (올린 원자료는 gz — gunzip -k 먼저)
//   칸 = 겨눈 그 사람이 잡힌 수 / 딴 사람 · 나머지는 땅
const fs = require('fs');
for (const f of process.argv.slice(2)) {
  console.log('# ' + f.split('/').pop()); const G = {};
  for (const l of fs.readFileSync(f, 'utf8').trim().split('\n')) { const r = JSON.parse(l); (G[[r.eng, r.pages, r.mode].join(' ')] = G[[r.eng, r.pages, r.mode].join(' ')] || []).push(r); }
  for (const [k, h] of Object.entries(G)) {
    const c = (g) => { const v = h.map(g); return `${v.filter((x) => x === 'hit').length}/${v.filter((x) => x === 'other').length}`; }, q = (g, p) => { const v = h.map(g).filter((x) => x != null).sort((a, b) => a - b); return Math.round(v[Math.min(v.length - 1, Math.floor(v.length * p))]); };
    const S = ['now', 'press', 'sw100', 'sw200', 'sw300'], t = (g) => S.map((s) => c((r) => g(r) && g(r)[s])).join(' ');
    // 겹침 = 겨눈 그림에서도 딴 사람이 위 · 처리 = 누른 때 그림으론 맞는데 처리된 때 그림으론 빗나감 · 겨눔 = 겨눈 때 그림으론 맞는데 누른 때 그림으론 빗나감
    const w = { 겹침: 0, 처리: 0, 겨눔: 0 }; for (const r of h) if (r.now !== 'hit') w[r.aim !== 'hit' ? '겹침' : r.press === 'hit' ? '처리' : '겨눔']++;
    console.log(`${k} n=${h.length} 제품 ${c((r) => r.prod)} | 규칙 ${S.join(' ')}: ${t((r) => r)} | v0 ${t((r) => r.v0)} | v1 ${t((r) => r.v1)} | 뒤땅 ${t((r) => r.bg)} (n ${h.filter((r) => r.bg).length}) | 종전 빗나감 ${JSON.stringify(w)} | 겨눔→누름 ms ${q((r) => r.aimToPress, .5)}/${q((r) => r.aimToPress, 1)} px ${q((r) => r.dAimPress, 1)} | 누름→처리 ms ${q((r) => r.pressToHandled, .5)}/${q((r) => r.pressToHandled, .9)}/${q((r) => r.pressToHandled, 1)} px ${q((r) => r.dPressHandled, .9)}/${q((r) => r.dPressHandled, 1)} 장 ${q((r) => r.frPress, 1)} | 긴 그리기 ${q((r) => r.longest, 1)}`);
  }
}
