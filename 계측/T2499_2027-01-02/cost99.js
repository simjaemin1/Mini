// [T2499] 칸 한 번 셈하는 ms — node cost99.js 앞=<70-lobby.js> 뒤=<70-lobby.js>: 나무 4,500그루 · 덤불 60개 숲과 강에서 손님이 말대로 걷는 동안(풀 모으기 600번)
const H = require('../../scripts/test-t2499-hold-aim.js'), fs = require('fs'), F = Math.floor;
for (const a of process.argv.slice(2)) { const [n, f] = a.split('='), src = fs.readFileSync(f, 'utf8'); let z = 5; const rnd = () => (z = (z * 1103515245 + 12345) % 2147483648) / 2147483648;
  const res = []; for (let i = 0; i < 4500; i++) res.push(['tree', F(rnd() * 128 - 64), F(rnd() * 128 - 64)]); for (let i = 0; i < 60; i++) res.push(['berry_bush', F(rnd() * 400 - 200), F(rnd() * 400 - 200)]);
  const wet = (x, y) => Math.abs(y - F(12 * Math.sin(x / 9))) < 2 && x % 61 !== 7, K = H.guest(src, { from: [0, 8], res, wall: () => false, wet }), T = []; K.say('fiber');
  for (let i = 0; i < 600; i++) { const me = K.X.myAbsPredicted; if (i % 3 === 0) { K.go(['해 뜨는 쪽', '남쪽', '해 지는 쪽', '북쪽'][F(i / 90) % 4], 1); } const t = process.hrtime.bigint(); if (K.run('typeof onbResSweep') === 'function') K.run('onbResSweep(__c)'); K.say('fiber'); T.push(Number(process.hrtime.bigint() - t) / 1e6); }
  T.sort((a, b) => a - b); console.log(n, '가운데', T[300].toFixed(2), '99 %', T[594].toFixed(2), '가장', T[599].toFixed(2), 'ms'); }
