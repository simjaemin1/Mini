// (러너 밖 · T1535 만진 하네스 빨강 가름) test-moment-lot ⑨①② 의 글자 검사를 주어진 villages.js 들에 댄다 — 쓰는 법: node 계측/T1535_2026-11-30/도구/moment-lot-base-check.js <villages.js…>
const fs = require('fs'), path = require('path');
const T = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'scripts', 'test-moment-lot.js'), 'utf8');
const end = T.indexOf("'⑨①② 곳간 입구 줄은 글자 그대로");
const start = T.lastIndexOf('  ok(', end);
const cond = T.slice(start + 5, end).replace(/,\s*$/, '');
const f = new Function('VS', 'return (' + cond.replace(/\/\/[^\n]*\n/g, '\n') + ');');
// 줄마다 따로(세 갈래)
const parts = cond.replace(/\/\/[^\n]*\n/g, '\n').split(/\n\s*&&\s*/);
for (const file of process.argv.slice(2)) {
  const VS = fs.readFileSync(file, 'utf8');
  let all; try { all = f(VS); } catch (e) { all = 'err ' + e.message; }
  const each = parts.map((p) => { try { return new Function('VS', 'return (' + p + ');')(VS); } catch (e) { return 'err'; } });
  console.log(file.split('/').pop(), all, JSON.stringify(each));
}
