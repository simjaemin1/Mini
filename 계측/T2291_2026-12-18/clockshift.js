'use strict';
const d = +process.env.CLOCK_SHIFT_MS || 0;
if (d && !global.__cs) { global.__cs = 1; const R = Date.now.bind(Date), RD = Date;
  Date.now = () => R() + d;
  global.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(R() + d); } static now() { return R() + d; } };
}
