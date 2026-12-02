// (@regress 없음 — 러너 밖 · T1498 판 계측기 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1498-bots.cjs — 자 판(t646 · us-line run)에 ws 봇 여덟을 붙인다(보는 사람이 있는 판 — 색인 · 밀기 · 방송이 사람 둘레에서 돈다) ==========
//   쓰는 법: us-line run … --arm <팔>=<커밋>:T646_PRELOAD=$PWD/scripts/t1498-bots.cjs,T1498_BOTS=8
//     프리로드는 central · 존 둘 다에 실린다 — 존 프로세스(`server/zone.js`)에서만 선다. 존이 `/health` 에 답하면 자식 하나(`--bots`)를 띄운다(존 CPU 밖 · 존이 죽으면 같이 끝).
//   봇(`?username=&name=` 손님 — 클라가 하는 말만): 소켓이 열리고 3초 뒤 마을 문 둘레(봇 i → 마을 i × 5 번째)로 `teleport_debug` · 그 뒤 4초 걷고 2초 서기를 되풀이
//     (걷는 쪽은 봇마다 정한 차례 — 동 · 남 · 서 · 북 · 문 둘레 맴돌기) · 33 ms 마다 입력(서 있을 때도 0 입력 — 끊김 방지) · 쪽지는 받기만(풀지 않음).
//   `T1498_BOTS_LOG=<파일>` 이면 봇 자식이 한 줄씩(들어옴 · 순간이동 · 끊김) 적는다.
'use strict';
const path = require('path');
if (process.argv[2] === '--bots') {
  const PORT = +process.argv[3], N = +process.argv[4], LOG = process.argv[5] || '';
  const fs = require('fs'), WS = require(path.join(__dirname, '..', 'node_modules', 'ws'));
  const log = (s) => { if (LOG) try { fs.appendFileSync(LOG, `${Date.now()} ${s}\n`); } catch (e) {} };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  (async () => {
    let V = null;
    for (let i = 0; i < 300 && !V; i++) { try { const r = await fetch(`http://localhost:${PORT}/startinfo`, { signal: AbortSignal.timeout(5000) }); const j = await r.json(); if (j && j.villages && j.villages.length) V = j.villages; } catch (e) {} if (!V) await sleep(2000); }
    log('villages ' + (V ? V.length : 0));
    if (!V) return;
    for (let i = 0; i < N; i++) {
      const v = V[(i * 5) % V.length], hx = v.cx * 32 + 16, hy = v.cy * 32 + 16;
      const ws = new WS(`ws://localhost:${PORT}/?username=&name=${encodeURIComponent('t1498b' + i)}&color=%23a0a0a0`);
      let seq = 0, walk = null;
      const send = (m) => { try { ws.send(JSON.stringify(m)); } catch (e) {} };
      ws.on('error', () => {});
      ws.on('close', (c) => { log(`close ${i} ${c}`); clearInterval(walk); });
      // 쪽지는 읽지 않는다(풀지 않는다) — 큰 welcome 여덟을 한꺼번에 풀면 자식 힙이 터진다(첫 판: 봇 다섯째에서 자식이 죽어 사람 0) · 존과 같은 상자 CPU 도 덜 먹는다
      ws.on('message', () => {});
      ws.on('open', () => {
        setTimeout(() => {   // 들어온 뒤 3초(welcome 이 지나간 뒤) — 문 둘레로 · 그 뒤 4초 걷고 2초 서기
          log(`go ${i} → ${v.name || v.vid} ${hx},${hy}`);
          send({ type: 'teleport_debug', x: hx + 40, y: hy + 40 });
          const D = [[1, 0], [0, 1], [-1, 0], [0, -1]]; let k = i % 4, ph = 0;   // 첫 판 결함: k = i 라 봇 다섯째(i = 4)에서 D[4] 없음 → 자식이 죽어 사람 0
          walk = setInterval(() => {   // 6초 한 바퀴 = 4초 걷기 + 2초 서기 · 33 ms 마다 입력(클라 꼴)
            ph = (ph + 1) % 180;
            if (ph === 0) k = (k + 1) % 4;
            const go = ph < 120, s = 1;   // 입력은 방향(클라 꼴 ±1)
            send({ type: 'input', seq: ++seq, vx: go ? D[k][0] * s : 0, vy: go ? D[k][1] * s : 0 });
          }, 33);
        }, 3000);
      });
      await sleep(400);
    }
  })();
  return;
}
if (!process.env.T1498_BOTS || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
{
  const N = Math.max(1, +process.env.T1498_BOTS || 8), PORT = +(process.env.PORT || 3020);
  const { spawn } = require('child_process');
  let kid = null;
  const go = async () => {
    for (let i = 0; i < 900; i++) { try { const r = await fetch(`http://localhost:${PORT}/health`, { signal: AbortSignal.timeout(3000) }); if (r.ok) break; } catch (e) {} await new Promise((r) => setTimeout(r, 1000)); }
    const env = Object.assign({}, process.env); delete env.NODE_OPTIONS; delete env.T1498_BOTS;
    kid = spawn(process.execPath, [__filename, '--bots', String(PORT), String(N), process.env.T1498_BOTS_LOG || ''], { stdio: 'ignore', env });
    console.log(`[T1498 봇] ${N} 봇 자식 ${kid.pid} · 존 포트 ${PORT}`);
  };
  setTimeout(() => { go().catch(() => {}); }, 3000).unref();
  const bye = () => { try { if (kid) kid.kill(); } catch (e) {} };
  process.on('exit', bye);   // 존의 종료 문(SIGTERM 종료 저장)은 건드리지 않는다 — 존이 끝나면 자식만 끈다
}
