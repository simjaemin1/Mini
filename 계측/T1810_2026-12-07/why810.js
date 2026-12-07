// T1810 — 식 고리 죽음의 임자: dP < 0 인 마을-날의 그날 죽음을 "로지스틱 음수가 있던 날" ↔ "로지스틱 ≥ 0(건강 · 행복 항이 dP 를 음수로)" 으로 가른다.
//   node why810.js a b <k-*.jsonl(.gz)>  — 열: [vid,N,fc,wood,slot,prod,fuel,K,logi,health,happy,dP,dead,acc,...]
const fs = require('fs'), zlib = require('zlib'); const [a, b, f] = [+process.argv[2], +process.argv[3], process.argv[4]];
const t = f.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(f)).toString() : fs.readFileSync(f, 'utf8');
const m = new Map(); for (const l of t.trim().split('\n')) { const j = JSON.parse(l); m.set(j.d, j.r); }
let dL = 0, dH = 0, dPos = 0, vdL = 0, vdH = 0, fcBad = 0; const hs = [];
for (const [d, r] of m) { if (d < a || d > b) continue; for (const x of r) { const [, , fc, , , , , , lo, he, , dP, dead] = x;
  if (dP < 0) { if (lo < 0) { dL += dead; vdL++; } else { dH += dead; vdH++; hs.push(he); if (fc != null && fc < 1) fcBad++; } } else dPos += dead; } }
hs.sort((x, y) => x - y);
console.log(`날 ${a}~${b} · 그날 죽음(늙음 · 빚 포함): dP<0 · 로지스틱 음수 날 ${dL}(${vdL} 마을-날) · dP<0 · 로지스틱 ≥ 0 날 ${dH}(${vdH} 마을-날 · 건강 가운데 ${hs[hs.length >> 1]} · 그중 땔감 모자란 날 ${fcBad}) · dP ≥ 0 날 ${dPos}`);
