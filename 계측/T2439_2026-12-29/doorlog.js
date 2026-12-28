'use strict';
// T2439 계측(제품 무변) — 존에 얹어(`NODE_OPTIONS=--require`) 하루 장부가 끝날 때마다 마을마다 부탁 문의 칸을 한 줄씩 적는다(읽기만).
//   쓰는 법: T2439_LOG=<폴더> NODE_OPTIONS="--require <이 파일>" node scripts/server-baseline-check.js … → <폴더>/door-<시드>-<pid>.jsonl
//   줄 = { d: 장부 날, v: [ { id, n: 이름, p: 인구, i: { 품목: [하루 쓰는 양(30날 관성), 곳간, 꼬리표] }, q: [[품목, 개수, 삯, 장부 삯, 건 날, 꼴]] } ] }
//   꼬리표 = s 모자람 · g 남아돎 · c 채운 뒤 쉬는 중 · - 없음. 첫 줄 { del: 낼 수 있는 곳간 품목 }.
const Module = require('module'), fs = require('fs'), path = require('path'), DIR = process.env.T2439_LOG;
if (DIR) { const load = Module._load; let done = false;
  Module._load = function () { const x = load.apply(this, arguments);
    if (!done && x && typeof x.createLedger === 'function' && x.deliverToVillage) { done = true; const mk = x.createLedger;
      const f = path.join(DIR, `door-${process.env.T577_SEED || 'x'}-${process.pid}.jsonl`), R = (z) => +(+z || 0).toPrecision(5);
      x.createLedger = function () { const L = mk.apply(this, arguments), D = L.deliverable; if (!D) return L;
        fs.appendFileSync(f, JSON.stringify({ del: [...D.fromEcon] }) + '\n');
        const snap = (world, day, k) => { try { const out = [];
          for (const [idx, v] of (world.villages || []).entries()) { const id = arguments[0] && arguments[0].vidOf ? arguments[0].vidOf(v, idx) : idx; if (id == null) continue;
            const e = v._consEMA || {}, sto = v.storage || {}, i = {};
            for (const r of D.fromEcon) { const em = +e[r] || 0, st = +sto[r] || 0; if (!(em > 0) && !(st > 0)) continue; const d = L.detOf(id, r) || {};
              i[r] = [R(em), R(st), (d.short ? 's' : '') + (d.glut ? 'g' : '') + (d.reqClosedDay != null && day - d.reqClosedDay < L.cfg.REQ_COOLDOWN ? 'c' : '') || '-']; }
            out.push({ id, n: v.name, p: (v.npcs || []).length, i, q: L.board(id).map((r) => [r.item, r.qty, r.rewItem, r.rewQty, r.day, r.fit || '']) }); }
          fs.appendFileSync(f, JSON.stringify({ d: day | 0, k, v: out }) + '\n'); } catch (err) { fs.appendFileSync(f, JSON.stringify({ err: String(err && err.stack) }) + '\n'); } };
        const sd = L.scanDay, pr = L.prime;
        L.prime = function (w) { const r = pr.apply(this, arguments); snap(w, w.day, 'prime'); return r; };
        L.scanDay = function (w, day) { const r = sd.apply(this, arguments); snap(w, day, 'day'); return r; };
        return L; }; }
    return x; }; }
