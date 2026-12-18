const W = require('/home/user/Mini-fw/server/weather');
W.applyZoneClimate('hanbando');
let worst = null; const rows = [];
for (let d = 300; d < 300 + 400; d++) { let mn = null, ph = null; for (let k = 0; k < 96; k++) { const p = k / 96; const T = W.tempAtT(d + p, 0, p); if (mn == null || T < mn) { mn = T; ph = p; } } rows.push([d, +mn.toFixed(2), ph]); if (!worst || mn < worst[1]) worst = [d, +mn.toFixed(2), ph]; }
console.log(process.env.T2147_HANBANDO_NORMALS || '0', 'worst', JSON.stringify(worst), 'd320', JSON.stringify(rows.find(r => r[0] === 320)));
const s = rows.slice().sort((a, b) => a[1] - b[1]).slice(0, 5); console.log(JSON.stringify(s));
