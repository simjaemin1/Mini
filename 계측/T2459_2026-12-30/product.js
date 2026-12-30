// [T2459] 제품의 붙들기를 글자째 떼어 한 손님 몫씩 돌린다 — product(open) → { ans(m), word(me, dx, dy, now) }
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '..', '..'), S = fs.readFileSync(process.env.LOBBY || path.join(R, 'public/client/70-lobby.js'), 'utf8');
const i = S.indexOf('const ONB_TURN_AHEAD'), j = S.indexOf('\n}\n', S.indexOf('function onbTurnWord(')) + 3; if (i < 0 || j < 3) throw new Error('붙들기를 못 떼었다');
module.exports = (open) => { const X = vm.createContext({ Math, Number, Object, DirWord: require(path.join(R, 'public/dir-word.js')), isTerrainBlockedAtAbs: (x, y) => !open(x, y, x, y) }); vm.runInContext(S.slice(i, j) + '; this.A = onbTurnAns; this.B = onbTurnWord;', X); return { ans: (m) => X.A(m, 0, 0), word: X.B }; };
