// [T2355] 규칙표 — 제품 sick.js · weights.js 를 읽기만. 베리(0.5kg)를 한 번에 n개: 앓기 시작(게임 시간) / 앓는 동안 깎이는 체력 모두. 끔은 T2355_FRESH_NO_TOXIN=0 으로 따로 돌린다
const path = require('path'), S = path.join(__dirname, '..', '..', 'server'), K = require(S + '/sick'), kg = require(S + '/weights').kgOfOrDefault('berry');
const cell = (n, f) => { const c = K.course(K.doseOf(kg, n, f), 200, 0.05); return c.onsetH === null ? '안 앓음' : `${c.onsetH.toFixed(1)}시간 · −${c.hp.toFixed(1)}`; };
console.log(`\n${K.T2355_ON ? '뒤(켬 · 「신선」 독 0)' : '앞(끔 · 1 − f)'}\n\n| 신선도 | 2개 | 4개 | 8개 |\n|---|---|---|---|`);
for (const f of [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1]) console.log(`| ${f} | ${[2, 4, 8].map((n) => cell(n, f)).join(' | ')} |`);
