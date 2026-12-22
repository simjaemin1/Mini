// === scripts/lib-shot.js — 그림과 생물 자리를 한 틱에 읽는다 (T2335 · 뿌리는 T2332) ==========================
//
// 스샷(`page.screenshot`)과 자리(`__entBoxes`)를 따로 읽으면, 다른 판과 나란히 돌아 한 장이 0.5 ~ 2.5초로 늘 때
// 그 사이 달린 몸이 가림 상자(±80px)를 벗어난다 — 찍힌 순간의 몸이 앞 자리에도 뒤 자리에도 없다.
// 그리기는 한 번에 끝나므로 `evaluate` 한 번 안에서 캔버스와 자리를 같이 읽으면 그 자리가 곧 그 그림의 자리다.
// ★캔버스만 읽는다 — 그 위에 뜬 HTML 칸은 그림에 없다. HTML 을 재는 하네스는 쓰지 않는다.
'use strict';
const fs = require('fs'), path = require('path');
const { PNG } = require(path.join(__dirname, '..', 'node_modules', 'pngjs'));

// `T2335_LAG=<ms>` — 짐 판 흉내: 그림 앞 · 뒤로 그만큼씩 늘어진다(짐 판의 한 장 0.5 ~ 2.5초 · 옛 꼴 · 지금 꼴 똑같이).
const LAG = +process.env.T2335_LAG || 0, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ENTS = () => (window.__entBoxes ? window.__entBoxes() : []);

// page → 그림(PNG) · 그림에 `_ents`(몸 자리 [종류, 화면 x, y]) 를 단다. `file` 이 있으면 그 그림을 쓴다.
async function grab(page, file) {
  if (LAG) await wait(LAG);
  const r = await page.evaluate(() => ({ e: window.__entBoxes ? window.__entBoxes() : [], w: window.innerWidth, h: window.innerHeight,
    u: document.querySelector('canvas').toDataURL('image/png') }));
  const buf = Buffer.from(r.u.slice(r.u.indexOf(',') + 1), 'base64');
  if (file) fs.writeFileSync(file, buf);
  const img = PNG.sync.read(buf);
  if (img.width !== r.w || img.height !== r.h) throw new Error(`[lib-shot] 캔버스 ${img.width}×${img.height} ≠ 화면 ${r.w}×${r.h} — 자리와 화소가 어긋난다`);
  img._ents = r.e; if (LAG) await wait(LAG);
  return img;
}

// 종전 꼴(앞 자리 → 스샷 → 뒤 자리) — 흉내 판에서 옛 하네스가 빨강이 되는지 볼 때만(`T2335_OLD=1`).
async function grabOld(page, file) {
  const e0 = await page.evaluate(ENTS).catch(() => []); if (LAG) await wait(LAG);
  const buf = await page.screenshot(file ? { path: file } : {});
  if (LAG) await wait(LAG);
  const e1 = await page.evaluate(ENTS).catch(() => []);
  const img = PNG.sync.read(buf); img._ents = [...e0, ...e1]; return img;
}

// ★흉내 — 받은 클라 글자에 한 줄을 끼워 `window.__t2335 = {x, y, r}`(세계 px · 없으면 내 둘레 r) 를 `mps` m/s 로 도는 사슴 하나를 세운다.
//   파일 무변 · 이 판 브라우저만. 짐 판에서 짐승이 지나가는 순간을 기다리지 않고 세우는 길(e2e-nature `T2332_RUNNER` 와 같은 자리).
async function runner(ctx, mps, r0) {
  if (!(mps > 0)) return;
  await ctx.route('**/client/34-m-renderloop.js*', async (route) => {
    const r = await route.fetch(); let t = await r.text(); const at = 'for (const m of c.mobs.values()) {', n = t.split(at).length - 1;
    if (n !== 1) throw new Error('[lib-shot 흉내] 짐승 고리 자리 ' + n + '곳');
    t = t.replace(at, `{ const _q = window.__t2335 || { x: worldCx, y: worldCy, r: ${r0 || 200} }, _w = ${mps} * 32 / _q.r, _th = _w * performance.now() / 1000, _x = _q.x - ox + _q.r * Math.cos(_th), _y = _q.y - oy + _q.r * Math.sin(_th), _vx = -_q.r * _w * Math.sin(_th), _vy = _q.r * _w * Math.cos(_th);
        c.mobs.set('t2335', { mid: 't2335', x: _x, y: _y, z: 0, floor: 0, vx: _vx, vy: _vy, _fvx: _vx, _fvy: _vy, hp: 10, maxHp: 10, type: 'deer', buf: [], lastX: _x, lastY: _y, lastT: 0 }); }
      ` + at);
    const h = Object.assign({}, r.headers(), { 'content-length': String(Buffer.byteLength(t)) }); delete h['content-encoding'];
    await route.fulfill({ status: 200, headers: h, body: t });
  });
}

module.exports = { grab, grabOld, runner, RUNNER: +process.env.T2335_RUNNER || 0, OLD: process.env.T2335_OLD === '1' };
