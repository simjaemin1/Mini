// node unshift.js <tag> → <tag>x : 존 시각(밀린)을 실제 시각으로 되돌린 사본(blocks · days · clock) — 나머지는 복사
const fs = require('fs'), path = require('path'); const T = process.argv[2], S = `/home/user/t2226rc/${T}`, D = S + 'x';
const bot = JSON.parse(fs.readFileSync(S + '/bot.json', 'utf8')); const sh = +JSON.parse(bot.env.LOC_ENV || '{}').E2E_NOW_SHIFT_MS || 0;
fs.rmSync(D, { recursive: true, force: true }); fs.cpSync(S, D, { recursive: true });
const fix = (o) => { for (const k of ['abs', 'listen']) if (typeof o[k] === 'number') o[k] -= sh; if (o.a && typeof o.a.d === 'number') o.a.d -= sh; return o; };
for (const f of ['blocks.jsonl', 'days.jsonl']) { const p = D + '/' + f; if (!fs.existsSync(p)) continue; fs.writeFileSync(p, fs.readFileSync(p, 'utf8').trim().split('\n').map((s) => JSON.stringify(fix(JSON.parse(s)))).join('\n') + '\n'); }
fs.writeFileSync(D + '/clock.json', JSON.stringify(fix(JSON.parse(fs.readFileSync(D + '/clock.json', 'utf8')))));
console.log(T, 'shift', sh);
