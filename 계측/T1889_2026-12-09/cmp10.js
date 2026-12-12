const fs=require('fs'),zlib=require('zlib');
const rd=f=>{let s=fs.readFileSync(f);if(f.endsWith('.gz'))s=zlib.gunzipSync(s);return String(s).trim().split('\n').map(l=>JSON.parse(l));};
const a=rd(process.argv[2]),b=rd(process.argv[3]);let n=0,bad=0,first=null;
for(let i=0;i<Math.min(a.length,b.length);i++){const ra=a[i].rows,rb=b[i].rows;
 if(ra.length!==rb.length){bad++;first=first||`day ${a[i].day} rows ${ra.length}/${rb.length}`;continue;}
 for(let j=0;j<ra.length;j++){n++;if(JSON.stringify(ra[j].slice(0,10))!==JSON.stringify(rb[j].slice(0,10))){bad++;first=first||`day ${a[i].day} row ${j}: ${ra[j].slice(0,10)} | ${rb[j].slice(0,10)}`;}}}
console.log(`days ${Math.min(a.length,b.length)} rows ${n} differ ${bad}`, first||'');
