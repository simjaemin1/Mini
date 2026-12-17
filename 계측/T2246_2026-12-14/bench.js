const path = require('path'), R = path.resolve(process.argv[2]); const T = require(path.join(R, 'server/trees.js'));
const ZC = require(path.join(R, 'server/zone-config.js')); const Z = ZC.ZONES.hanbando; const nx = Math.ceil(Z.zoneWidth / 32);
let s = 0; const run = (x0) => { const t = process.hrtime.bigint(); for (let r = 0; r < 20; r++) for (let cy = 1000; cy < 1064; cy++) for (let cx = x0; cx < x0 + 64; cx++) s += T.speciesAt('hanbando', cx, cy).length; return Number(process.hrtime.bigint() - t) / 1e6 / (20 * 4096) * 1000; };
run(500); console.log(JSON.stringify({ inner_us: +run(800).toFixed(3), edge_us: +run(nx - 64).toFixed(3), s }));
