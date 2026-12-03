'use strict';
// Read-only guard for evidence which explicitly names this fixed source revision.
const path=require('path'),fs=require('fs'),crypto=require('crypto');
const ROOT=path.resolve(__dirname,'../..');
const BASE='0e2ae3916acdb7380b7eb615a0f3c85d2b41f61d';
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'fixed-input-hashes.json'),'utf8'));
if(manifest.base!==BASE||manifest.worldsLaunched!==0)throw Error('Fixed source manifest base mismatch');
function assertFiles(files,base=BASE){
 if(base!==BASE||!files.length||new Set(files).size!==files.length)throw Error('T1450 fixed-base input mismatch');
 for(const file of files){
  if(!Object.hasOwn(manifest.files,file))throw Error('Input absent from T1450 fixed base');
  const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT,file))).digest('hex');
  if(actual!==manifest.files[file])throw Error('T1450 evidence source differs from fixed base; update the study base and re-review before regenerating: '+file);
 }
}
module.exports={BASE,assertFiles};
