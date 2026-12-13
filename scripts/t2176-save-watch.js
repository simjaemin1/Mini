#!/usr/bin/env node
// ★[T2176] 띄운 게임의 저장 멈춤을 읽기만으로 본다 — 맥 등 로컬에서 게임을 띄운 채 한 번 돌린다(손잡이 0 · 쓰기 0 · 리셋 0).
//   node scripts/t2176-save-watch.js [분 상한 = 30] [존 포트 = 3020]
//   ① 존의 `/perf` 를 2초마다 읽어(안 문 — 같은 기계에서만 열린다) 최근 무거운 일 링(`tick` · `econ_frame` · `save`)의 새 줄을 모은다
//   ② 마을 DB 의 WAL 파일(`world-hanbando.db-wal`) 크기 · 고친 시각을 같이 적는다
//   ③ 1초 넘는 틱(원자 저장)을 하나 보면 30초 더 보고 끝낸다. 원자 저장은 날 마감(실제 24분마다) 뒤 2 ~ 3분과 하루 안 몇 번 — 보통 5 ~ 15분 안에 하나 온다.
//   찍는 것: 그 틱 ms · 그 틱 안 마을 시뮬 ms(econ_frame = 직렬화 + DB 쓰기) · 그 무렵 WAL 크기 · 같은 창의 다른 틱 가장 긴 것.
//   읽는 법: 클라우드 상자(T2176)에서 원자 저장 틱 1.4 ~ 2.0초(직렬화 약 1.2 ~ 1.4초 + DB 쓰기 약 0.2초)였고, 디스크가 늦는 판에서만 6 ~ 13초였다.
//     맥에서 1초 넘는 틱이 2초 언저리면 DB 쪽은 문제 없음 · 4초를 넘으면 맥 디스크 쪽도 들쭉날쭉.
const http = require('http'), fs = require('fs'), path = require('path');
const CAP_MIN = +(process.argv[2] || 30), PORT = +(process.argv[3] || 3020);
const WAL = path.join(__dirname, '..', 'world-hanbando.db-wal');
const get = () => new Promise((res) => { const r = http.get({ host: '127.0.0.1', port: PORT, path: '/perf', timeout: 20000 }, (s) => { let b = ''; s.on('data', (c) => b += c); s.on('end', () => { try { res(JSON.parse(b)); } catch (e) { res(null); } }); }); r.on('error', () => res(null)); r.on('timeout', () => { r.destroy(); res(null); }); });
const walOf = () => { try { const s = fs.statSync(WAL); return { mb: +(s.size / 1048576).toFixed(1), mtime: s.mtimeMs }; } catch (e) { return null; } };
const hhmmss = (t) => new Date(t).toTimeString().slice(0, 8);
(async () => {
  const t0 = Date.now(); let seen = 0, big = null, until = t0 + CAP_MIN * 60000; const rows = [];
  const first = await get(); if (!first) { console.log(`존 /perf 를 못 읽음(포트 ${PORT} · 게임을 띄운 같은 기계에서 돌릴 것)`); process.exit(1); }
  seen = Math.max(0, ...(first.events || []).map((e) => e.t));
  console.log(`보기 시작 ${hhmmss(t0)} · 상한 ${CAP_MIN}분 · WAL ${JSON.stringify(walOf())}`);
  while (Date.now() < until) {
    await new Promise((r) => setTimeout(r, 2000));
    const P = await get(); if (!P) continue;
    for (const e of (P.events || [])) { if (e.t <= seen) continue; seen = Math.max(seen, e.t);
      if (e.kind === 'tick' || e.kind === 'econ_frame' || e.kind === 'save') rows.push({ t: e.t, kind: e.kind, ms: e.ms });
      if (e.kind === 'tick' && e.ms >= 1000 && !big) { big = e; until = Math.min(until, Date.now() + 30000); console.log(`1초 넘는 틱 ${hhmmss(e.t)} ${e.ms} ms · WAL ${JSON.stringify(walOf())}`); } }
  }
  const ticks = rows.filter((r) => r.kind === 'tick').sort((a, b) => b.ms - a.ms);
  console.log(`\n본 시간 ${((Date.now() - t0) / 60000).toFixed(1)}분 · 33 ms 넘는 틱 ${ticks.length}개 · 100 ms 넘는 틱 ${ticks.filter((r) => r.ms > 100).length} · 1,000 ms 넘는 틱 ${ticks.filter((r) => r.ms > 1000).length}`);
  for (const r of ticks.slice(0, 5)) { const ef = rows.find((x) => x.kind === 'econ_frame' && Math.abs(x.t - r.t) < 50); console.log(`  ${hhmmss(r.t)} 틱 ${r.ms} ms${ef ? ' · 그 안 마을 시뮬 ' + ef.ms + ' ms' : ''}`); }
  if (!big) console.log('이 창엔 1초 넘는 틱(원자 저장)이 없었다 — 날 마감 뒤 2 ~ 3분에 다시 돌려 볼 것');
})();
