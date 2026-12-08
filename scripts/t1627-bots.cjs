// (@regress 없음 — 러너 밖 · T1627 판 계측기 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1627-bots.cjs — 실제 시계 판(t1611-run · t1308 마디 판)의 존에 ws 사람 봇 N 을 붙이고 **봇이 받은 방송 사이 틈(ms)** 을 적는다 ==========
//   쓰는 법: T1611_REQ=$PWD/scripts/t1627-bots.cjs T1627_BOTS=20 T1627_LOG=<폴더> VC=0 RAW=<폴더> bash scripts/t1611-run.sh 1020 45   (t1627-run.sh 가 BOTS=20 이면 이렇게 부른다)
//   t1498-bots.cjs 의 봇 꼴(손님 `?username=&name=` · 마을 문 둘레로 `teleport_debug` · 4초 걷고 2초 서기 · 33 ms 마다 input)을 그대로 쓰되 둘이 다르다:
//     ① 받은 쪽지마다 도착 시각(Date.now)을 기억해 **틈 > 40 ms** 을 `<T1627_LOG>/bots-<존 pid>.log` 에 `gap <봇> <끝 시각 ms> <틈 ms>` 로 적는다(풀지는 않는다 — 힙).
//     ② 60초마다 `n <봇> <받은 수>` 한 줄. 존이 마디(10날)마다 다시 서므로 마디마다 파일이 따로이고 · 마디 사이 끊김은 틈에 안 센다(소켓이 새로 열린 뒤부터).
//   틈의 시각(Date.now)은 t1611-probe 긴 틱 줄의 `w`(시작 벽시계 ms)와 같은 시계 — 표는 `scripts/t1627-table.js` 가 겹치게 맞춘다.
'use strict';
const path = require('path');
if (process.argv[2] === '--bots') {
  const PORT = +process.argv[3], N = +process.argv[4], LOG = process.argv[5] || '';
  const fs = require('fs'), WS = require(path.join(__dirname, '..', 'node_modules', 'ws'));
  const log = (s) => { if (LOG) try { fs.appendFileSync(LOG, `${s}\n`); } catch (e) {} };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const cnt = new Array(N).fill(0), rn = new Array(N).fill(0);
  setInterval(() => { log(`n ${Date.now()} ${cnt.join(',')} req ${rn.join(',')}`); }, 60000);
  (async () => {
    let V = null;
    for (let i = 0; i < 300 && !V; i++) { try { const r = await fetch(`http://localhost:${PORT}/startinfo`, { signal: AbortSignal.timeout(5000) }); const j = await r.json(); if (j && j.villages && j.villages.length) V = j.villages; } catch (e) {} if (!V) await sleep(2000); }
    log(`villages ${V ? V.length : 0}`);
    if (!V) return;
    for (let i = 0; i < N; i++) {
      const v = V[(i * 5) % V.length], hx = v.cx * 32 + 16, hy = v.cy * 32 + 16;
      const ws = new WS(`ws://localhost:${PORT}/?username=&name=${encodeURIComponent('t1627b' + i)}&color=%23a0a0a0`);
      let seq = 0, walk = null, last = 0;
      const send = (m) => { try { ws.send(JSON.stringify(m)); } catch (e) {} };
      ws.on('error', () => {});
      ws.on('close', (c) => { log(`close ${i} ${Date.now()} ${c}`); clearInterval(walk); });
      let reqAt = 0;   // ★사람 요청(거래소 시세표 `village_trade`)을 4초마다 — 답이 올 때까지(`village_trade` 또는 `notice`) 걸린 ms 가 100 넘으면 `req` 줄(하루 경계에 마을 장부 줄 서기를 사람 쪽에서 본다)
      ws.on('message', (raw) => { const t = Date.now(); cnt[i]++; if (last && t - last > 40) log(`gap ${i} ${t} ${t - last}`); last = t;
        if (reqAt && raw.length < 20000) { const h = raw.toString('latin1', 0, 40); if (h.indexOf('village_trade') >= 0 || h.indexOf('"notice"') >= 0) { const d = t - reqAt; reqAt = 0; rn[i]++; if (d > 100) log(`req ${i} ${t} ${d}`); } } });
      ws.on('open', () => {
        log(`open ${i} ${Date.now()}`);
        setTimeout(() => {
          send({ type: 'teleport_debug', x: hx + 40, y: hy + 40 });
          const D = [[1, 0], [0, 1], [-1, 0], [0, -1]]; let k = i % 4, ph = 0;
          walk = setInterval(() => {
            ph = (ph + 1) % 180;
            if (ph === 0) k = (k + 1) % 4;
            const go = ph < 120;
            send({ type: 'input', seq: ++seq, vx: go ? D[k][0] : 0, vy: go ? D[k][1] : 0 });
          }, 33);
          setInterval(() => { if (reqAt && Date.now() - reqAt > 15000) { log(`req ${i} ${Date.now()} lost`); reqAt = 0; } if (!reqAt) { reqAt = Date.now(); send({ type: 'village_trade', vid: v.vid, numeraire: 'wheat' }); } }, 4000 + i * 37);
        }, 3000);
      });
      await sleep(400);
    }
  })();
  return;
}
//   ③ (T1627_STAT=<폴더>) 봇 없이도 존이 2분마다 · 끝날 때 `tickPerf().probe.t1503s`(마감 몫 켬일 때 — 다음 날이 마감 도중 옴 `forced` 수 · `forcedMs` · `forcedMax`)를 `<폴더>/stat-<존 pid>.jsonl` 에 적는다.
if (process.env.T1627_STAT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
  const fs = require('fs'), D = process.env.T1627_STAT;
  try { fs.mkdirSync(D, { recursive: true }); } catch (e) {}
  const snap = () => { try { const V = require(path.join(__dirname, '..', 'server', 'villages.js')); const tp = V.tickPerf ? V.tickPerf() : null; fs.appendFileSync(`${D}/stat-${process.pid}.jsonl`, JSON.stringify({ t: Date.now(), t1503s: tp && tp.probe && tp.probe.t1503s, day: tp && tp.last && tp.last.day }) + '\n'); } catch (e) {} };
  setInterval(snap, 120000).unref(); process.on('exit', snap);
}
if (!process.env.T1627_BOTS || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
{
  const N = Math.max(1, +process.env.T1627_BOTS || 20), PORT = +(process.env.PORT || 3020);
  const { spawn } = require('child_process');
  const fs = require('fs');
  const DIR = process.env.T1627_LOG || '/var/tmp/t1627/bots'; try { fs.mkdirSync(DIR, { recursive: true }); } catch (e) {}
  let kid = null;
  const go = async () => {
    for (let i = 0; i < 900; i++) { try { const r = await fetch(`http://localhost:${PORT}/health`, { signal: AbortSignal.timeout(3000) }); if (r.ok) break; } catch (e) {} await new Promise((r) => setTimeout(r, 1000)); }
    const env = Object.assign({}, process.env); delete env.NODE_OPTIONS; delete env.T1627_BOTS;
    kid = spawn(process.execPath, [__filename, '--bots', String(PORT), String(N), `${DIR}/bots-${process.pid}.log`], { stdio: 'ignore', env });
    console.log(`[T1627 봇] ${N} 봇 자식 ${kid.pid} · 존 포트 ${PORT}`);
  };
  setTimeout(() => { go().catch(() => {}); }, 3000).unref();
  const bye = () => { try { if (kid) kid.kill(); } catch (e) {} };
  process.on('exit', bye);
}
