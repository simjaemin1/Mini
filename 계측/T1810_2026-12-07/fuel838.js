// T1838 ⑤ — 땔감 모자란 마을-날(fc < 1)에 생긴 일. node fuel838.js a b <k-*.jsonl(.gz)>...(뒤가 같은 날을 덮음)
//   열 [vid,N,fc,wood,slot,prod,fuel,K,logi,health,happy,dP,dead,acc,fdTot,natTot,emigTot,war,capOut,(healthTerm,prestige,natExp)]
const fs = require('fs'), zlib = require('zlib'); const [a, b] = [+process.argv[2], +process.argv[3]];
const m = new Map(); for (const f of process.argv.slice(4)) { const t = f.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(f)).toString() : fs.readFileSync(f, 'utf8'); for (const l of t.trim().split('\n')) { const j = JSON.parse(l); m.set(j.d, j.r); } }
const prev = new Map(); let n = 0, neg = 0, form = 0, fd = 0, em = 0, dpPos = 0, hsum = 0;
for (const d of [...m.keys()].sort((x, y) => x - y)) { for (const x of m.get(d)) { const p = prev.get(x[0]); prev.set(x[0], x); if (d < a || d > b || !p) continue; if (!(x[2] != null && x[2] < 1)) continue;
  n++; const dF = x[14] - p[14], dN = x[15] - p[15]; form += Math.max(0, x[12] - dF - dN); fd += dF; em += x[16] - p[16]; if (x[11] < 0) neg++; if (x[11] > 0) dpPos++; hsum += x[19] != null ? x[19] : (x[9] - 0.5) * 0.4 * x[1] * 0.04; } }
console.log(`날 ${a}~${b} 땔감 모자란 마을-날 ${n} · dP<0 ${neg} · dP>0 ${dpPos} · 그날 식 죽음 ${form} · 굶어 ${fd} · 떠남 ${em} · 건강 항 합 ${hsum.toFixed(1)}`);
