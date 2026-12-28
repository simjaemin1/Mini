'use strict';
// T2431 — 앞 판에서 내려놓은 것을 다시 모으기 시작한 순간들을 새 칸 셈에 다시 물음(판 없이 몇 초): 그때 가방 · 내려놓은 자리들 · 칸이 말한 나무/바위 걸음을 그대로 놓는다
// 쓰는 법: node replay31.js 이름=run.json …      (칸 셈 틀 = scripts/test-t2431-tool-back.js 의 client)
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), HP = path.join(ROOT, 'scripts', 'test-t2431-tool-back.js');
const H = fs.readFileSync(HP, 'utf8'), head = H.slice(H.indexOf("const path = require('path')"), H.indexOf('\n// ① 한 바퀴'));
const { client, LSRC } = new Function('require', '__dirname', 'process', head + '\nreturn { client, LSRC };')((m) => require(m.startsWith('./') ? path.join(ROOT, 'scripts', m) : m), path.join(ROOT, 'scripts'), process);
const KO = { 돌: 'stone', 나무: 'wood', 잔가지: 'twig', 풀: 'fiber', 자갈: 'pebble' }, NEED = { wood: 3, stone: 5 }, f1 = (x) => (x / 60).toFixed(1);
console.log('| 판 · 손님 | 다시 모으기 시작(분) | 가방 나무 · 돌 | 10분 안에 놓은 것(걸음) | 나무 걸음 · 바위 걸음 | 앞 판이 곡괭이 재료를 다 채운 분 | 새 칸 | 더미까지 걷고 줍는 분 |\n|---|---|---|---|---|---|---|---|'); const N = { all: 0, back: 0, was: 0, now: 0 };
for (const a of process.argv.slice(2)) { const [nm, f] = a.split(/=(.*)/), R = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const g of R.guests) { const segs = g.segs.filter((s) => s.inv), drops = []; let last = -9, seen = -1;
    const at = (sec) => { let b = null; for (const p of g.pos || []) if (!b || Math.abs(p[0] - sec) < Math.abs(b[0] - sec)) b = p; if (b) return { x: b[1] * 32, y: b[2] * 32 }; let m = null; for (const s of segs) if (s.me && s.start <= sec) m = s.me; return m; };
    // 터 재료(T2421 이 따로 기억)와 T2430 이 이미 없앤 되풀이(만들기 칸에서 버림)는 뺌
    const madeLoop = (sec) => segs.some((q) => q.item === '곡괭이 만들기' && /재료가 다 있습니다/.test(q.guide) && q.start <= sec + 1 && q.end >= sec - 4);
    for (const ac of g.acts) { const b = ac.acts.map((x) => /^단추 (?:사라짐 )?(\S+) (\d+)개 내려놓기$/.exec(x)).find(Boolean); if (b && KO[b[1]] && ac.sec - last > 5) { const s = segs.find((q) => q.start <= ac.sec + 1 && q.end >= ac.sec - 3 && q.guide.includes(`${b[1]} ${b[2]}개`) && /내려놓|두고/.test(q.guide)); if (s && !/도로 주우면/.test(s.guide) && !madeLoop(ac.sec)) { drops.push({ sec: ac.sec, k: KO[b[1]], n: +b[2], at: at(ac.sec) }); last = ac.sec; } } }
    segs.forEach((s, i) => { if (!/곡괭이에 |곡괭이를 만들려면/.test(s.guide) || s.start < seen) return; const bag = { wood: Math.floor(s.inv.wood || 0), stone: Math.floor(s.inv.stone || 0) }, near = drops.filter((d) => d.sec < s.start && s.start - d.sec < 600 && bag[d.k] < NEED[d.k]); if (!near.length) return;
      let j = i; while (j < segs.length && !((segs[j].inv.wood || 0) >= 3 && (segs[j].inv.stone || 0) >= 5) && segs[j].start - s.start < 900) j++; seen = (segs[j] || segs[segs.length - 1]).start + 1;
      const look = (w) => { for (const q of segs.slice(i, i + 6)) { const m = new RegExp(`${w}[은는] [^.]*?(\\d+)걸음입니다`).exec(q.guide); if (m) return +m[1]; if (new RegExp(`${w}[이가] 바로 (앞|곁)`).test(q.guide)) return 1; } return null; }, tree = look('나무'), rock = look('바위');
      const C = client(LSRC), me = at(s.start), T0 = C.X.T; for (const d of near) { C.X.T = T0 + d.sec * 1000; C.me.x = d.at.x; C.me.y = d.at.y; C.O.bag[d.k] = d.n; C.press({ btn: 'drop', dropLot: { item: d.k, n: d.n } }); }
      C.X.T = T0 + s.start * 1000; C.me.x = me.x; C.me.y = me.y; C.O.bag = Object.assign({}, bag); C.O.pick = false; C.O.tree = tree == null ? null : { ok: true, steps: tree, dir: '북쪽' }; C.O.rock = rock == null ? null : { ok: true, steps: rock, dir: '북쪽' };
      let sec = 0, p = C.step(), got = []; for (let n = 0; n < 200 && p && p.toolBack; n++) { if (p.btn) { got.push(p.btnLabel); C.press(p); sec += 3; } else { const dx = p.target.x - C.me.x, dy = p.target.y - C.me.y, L = Math.hypot(dx, dy), v = Math.min(L, 160); C.me.x += dx / L * v; C.me.y += dy / L * v; sec += v / 32 / 2; } C.X.T += 1000; p = C.step(); }
      N.all++; if (got.length) { N.back++; N.now += sec; N.was += segs[Math.min(j, segs.length - 1)].start - s.start; }
      console.log(`| ${nm} ${g.vname} | ${f1(s.start)} | ${bag.wood} · ${bag.stone} | ${near.map((d) => `${d.k === 'wood' ? '나무' : '돌'} ${d.n}(${Math.round(Math.hypot(d.at.x - me.x, d.at.y - me.y) / 32)})`).join(' · ')} | ${tree ?? '모름'} · ${rock ?? '모름'} | ${f1(segs[Math.min(j, segs.length - 1)].start - s.start)}${j >= segs.length ? '(못 채움)' : ''} | ${got.length ? got.join(' → ') : '새로 구하기'}${p ? ` → ${p.item}` : ''} | ${got.length ? f1(sec) : '-'} |`);
    }); } }
console.log(`\n물은 순간 ${N.all} · 도로 줍게 함 ${N.back} · 그 순간들에서 앞 판이 재료를 채운 데 든 분 ${f1(N.was)} · 새 칸이 걷고 줍는 분 ${f1(N.now)}(모자란 나머지를 캐는 분은 빠짐)`);
