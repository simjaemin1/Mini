const fs=require('fs');const I=JSON.parse(fs.readFileSync('index.json'));I.sort((a,b)=>a.at<b.at?-1:1);const T={},Tk={};
for(const j of I){const L=fs.readFileSync(`log-${j.job}.txt`,'utf8').split('\n').map(l=>l.replace(/^\S+Z /,''));let h=null,x=[],sec=null;const fl=()=>{};
for(const l of L){const o=/^##### (\S+) #####/.exec(l);if(o){h=o[1];x=[];continue}if(!/^test-(tick-slicer|t2077-resume-100)\.js$/.test(h||''))continue;
if(/^ *✗ [^R]/.test(l))x.push(l.trim().slice(2,60).trim()+(/(\d+ms ≤ \d+ms)/.exec(l)?' '+RegExp.$1:''));const s=/\[소요\] (\d+)초/.exec(l);if(s){console.log([j.at.slice(5,16),j.sha,j.br.slice(0,34),j.a,h.slice(5,16),s[1],[...new Set(x)].join(' ; ')||(+s[1]>=1500?'시한':'초록')].join('\t'));h=null}}}
