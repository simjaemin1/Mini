// [T2477] 이동 입력 탐침 — 존에 손님 하나로 더 붙어 초에 다섯 번 `input` 을 보내고, `tick` 의 `ackSeq` 가 그 번호를 넘을 때까지의 ms 를 적는다(화면 없는 소켓 · 이름 없음 = 단계 안 걸림)
'use strict';
const fs = require('fs'), path = require('path'), WS = require(path.join(__dirname, '..', '..', 'node_modules', 'ws')), OUT = process.argv[2], T0 = Date.now(), L = [];
let ws = null, seq = 0, W = [], up = false; const now = () => Number(process.hrtime.bigint()) / 1e6;
const open = () => { ws = new WS('ws://localhost:3020'); ws.on('error', () => {}); ws.on('close', () => { up = false; W = []; setTimeout(open, 500); });
  ws.on('message', (d) => { const t = now(); let m; const s = String(d); if (!up && s.includes('"welcome"')) { up = true; return; } if (!s.includes('"ackSeq"')) return; try { m = JSON.parse(s); } catch (e) { return; } const a = m.ackSeq; if (a == null) return; while (W.length && W[0][0] <= a) { const [, t1] = W.shift(); L.push([Math.round((Date.now() - T0) / 1000), +(t - t1).toFixed(1)]); } }); };
open();
setInterval(() => { if (!up) return; seq++; const k = (seq >> 3) & 1 ? 1 : -1; W.push([seq, now()]); if (W.length > 500) W.shift(); try { ws.send(JSON.stringify({ type: 'input', seq, vx: k * 0.5, vy: 0 })); } catch (e) {} }, 200);
setInterval(() => { if (up) try { ws.send('{"type":"ping"}'); } catch (e) {} fs.writeFileSync(OUT, JSON.stringify(L)); }, 2000);
