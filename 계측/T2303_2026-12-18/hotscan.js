const W = require('/home/user/Mini/server/weather'); W.applyZoneClimate('hanbando'); const C = require('/home/user/Mini/server/calendar');
let best = null; for (let d = 300; d < 700; d++) { for (let k = 0; k < 96; k++) { const p = k / 96; const T = W.tempAtT(d + p, 0, p); if (!best || T > best[1]) best = [d, +T.toFixed(2), p, JSON.stringify(C.dateOf(d))]; } }
const d = best[0]; const hrs = []; for (let h = 10; h <= 17; h++) hrs.push(+W.tempAtT(d + h / 24, 0, h / 24).toFixed(2));
console.log(process.env.T2147_HANBANDO_NORMALS || 'unset', JSON.stringify(best), 'h10-17', JSON.stringify(hrs));
