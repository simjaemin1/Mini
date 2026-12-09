const path=require('path');const ROOT=process.env.T1972_ROOT;
const cfg=require(path.join(ROOT,'server','zone-config'));
const d=+(process.env.T1980_DAYLEN||86400000); const day=+process.env.T1972_DAY; cfg.WORLD.dayLengthMs=d; cfg.WORLD.worldEpoch=+process.env.T1972_EPOCH || (Date.now()-Math.round(d*(day+0.5)));
require(path.join(ROOT,'server','zone.js'));
