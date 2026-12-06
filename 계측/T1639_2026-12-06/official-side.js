'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.resolve(__dirname,'../..'),s=fs.readFileSync(root+'/scripts/server-baseline-check.js','utf8'),h=fs.readFileSync(root+'/scripts/t740-side-hook.js','utf8');
function section(src,a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);}
const text=[s.split('\n').find(l=>l.startsWith('const H = ')),h.split('\n').find(l=>l.startsWith('const H6 = ')),section(h,'function mkCanon(st) {','let VS = null;'),section(s,'function sideCondense(S) {','async function runSet(')].join('\n');
const ctx={require};vm.createContext(ctx);vm.runInContext(`const crypto=require('crypto');${text};globalThis.F={sideSnap,sideCondense,H6};`,ctx);module.exports=ctx.F;
