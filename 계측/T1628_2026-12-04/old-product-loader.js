'use strict';
// Exact b45c5f72b product, current harness. All other product files are unchanged.
const cp=require('child_process'),Module=require('module'),path=require('path');
const root=path.resolve(__dirname,'../..'),file=path.join(root,'server/villages.js');
const changed=cp.execFileSync('git',['diff','--name-only','b45c5f72b','--','server','sim','public','lab'],{cwd:root,encoding:'utf8'}).trim().split('\n');
if(JSON.stringify(changed)!==JSON.stringify(['server/villages.js']))throw new Error('old-product isolation requires one changed product file');
const old=cp.execFileSync('git',['show','b45c5f72b:server/villages.js'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
const ext=Module._extensions['.js'];Module._extensions['.js']=function(m,f){if(f===file){process.stderr.write('T1628_EXACT_OLD_PRODUCT=b45c5f72b\n');return m._compile(old,f);}return ext(m,f);};
