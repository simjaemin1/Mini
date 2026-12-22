const {PNG}=require('/home/user/Mini/node_modules/pngjs');const fs=require('fs');const [,,d,x0,y0,w,h,z,out]=process.argv;const X=+x0,Y=+y0,W=+w,H=+h,Z=+z;
const o=new PNG({width:W*Z*2+10,height:H*Z});['river-on.png','river-on2.png'].forEach((f,k)=>{const a=PNG.sync.read(fs.readFileSync(d+'/'+f));for(let y=0;y<H*Z;y++)for(let x=0;x<W*Z;x++){const i=((Y+(y/Z|0))*a.width+X+(x/Z|0))*4,j=(y*o.width+x+k*(W*Z+10))*4;for(let c=0;c<4;c++)o.data[j+c]=a.data[i+c]}});
fs.writeFileSync(out,PNG.sync.write(o));
