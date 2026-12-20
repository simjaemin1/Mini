// T2248 — 마디마다 다시 쓰이는 관찰 파일(yield · t1547 · t1606 …)을 마디째 떠 둠: obs/*.json 의 lastDay 로 마디 번호(⌈lastDay/100⌉)를 잡아 obs/keep/<이름>.<마디>.json 로 복사(20초마다)
const fs = require('fs'), path = require('path'); const D = process.argv[2] || '/dev/shm/t2248/obs'; const K = path.join(D, 'keep'); fs.mkdirSync(K, { recursive: true });
const seen = {};
function tick() { for (const f of fs.readdirSync(D)) { if (!/\.json$/.test(f) || /^(vil|sw)/.test(f)) continue; const p = path.join(D, f); let st; try { st = fs.statSync(p); } catch (e) { continue; } if (seen[f] === st.mtimeMs) continue;
  let ld = null; try { const s = fs.readFileSync(p, 'utf8'); const m = s.match(/"lastDay":(\d+)/); if (m) ld = +m[1]; } catch (e) { continue; } if (ld == null) continue;
  seen[f] = st.mtimeMs; const seg = Math.max(1, Math.ceil(ld / 100)); try { fs.copyFileSync(p, path.join(K, f.replace(/\.json$/, '') + '.' + seg + '.json')); } catch (e) {} } }
setInterval(tick, 20000); tick();
