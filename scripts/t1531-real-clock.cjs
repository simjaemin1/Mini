'use strict';
// Must precede the virtual-clock preload. Measurement reads never enter gameplay.
globalThis.__t1531RealClock={ns:process.hrtime.bigint.bind(process.hrtime),cpu:process.cpuUsage.bind(process),wall:Date.now.bind(Date)};
