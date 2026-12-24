// 새 세계를 띄워 쉼터 백필 날의 막힘을 잰다(판을 차례로 · 홀로): node block.js <판 수> [태그] — 손잡이는 env 그대로
'use strict';
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), N = +process.argv[2] || 3, TAG = process.argv[3] || 'r';
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
(async () => {
  for (let i = 0; i < N; i++) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 't2377-')), out = path.join(d, 'ear.json'), t = Date.now();
    await new Promise((ok) => {
      const p = spawn(process.execPath, ['--require', path.join(__dirname, 'ear.js'), path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, stdio: ['ignore', fs.openSync(path.join(d, 'log'), 'w'), 'inherit'],
        env: { ...process.env, ZONE_ID: 'hanbando', PORT: String(37910 + i), CENTRAL_URL: 'http://127.0.0.1:9', DB_PATH: path.join(d, 'z.db'), ENABLE_VILLAGES: '1', VILLAGE_DAY_MS: process.env.VILLAGE_DAY_MS || '15000', EAR_OUT: out } });
      const k = setTimeout(() => p.kill('SIGKILL'), 280000); p.on('exit', () => { clearTimeout(k); ok(); });
    });
    if (!fs.existsSync(out)) { console.log(TAG, i, '못 잼', fs.readFileSync(path.join(d, 'log'), 'utf8').split('\n').slice(-4).join('\n')); continue; }
    const R = JSON.parse(fs.readFileSync(out)), v = R.vil.map((x) => x[1]);
    console.log(TAG, i, JSON.stringify({ day: R.day, 마을: v.length, 마을합: +v.reduce((a, b) => a + b, 0).toFixed(0), 마을최대: R.vil.slice().sort((a, b) => b[1] - a[1]).slice(0, 3), 마을가운데: med(v), 조각: R.slice.length, 조각최대: Math.max(...R.slice), 틱: R.gaps.length, 막힘최대: Math.max(...R.gaps), 자리: require('crypto').createHash('sha1').update(JSON.stringify(R.cells)).digest('hex').slice(0, 10), 초: Math.round((Date.now() - t) / 1000) }));
    fs.copyFileSync(out, path.join(__dirname, `${TAG}-${i}.json`)); fs.rmSync(d, { recursive: true, force: true });
  }
})();
