const http=require('http');const port=process.argv[2]||'9229';
http.get(`http://127.0.0.1:${port}/json/list`,r=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>{const u=JSON.parse(b)[0].webSocketDebuggerUrl;const ws=new WebSocket(u);
ws.onopen=()=>ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:`(()=>{const m=process.mainModule||null;const c=require.cache||{};let V;for(const k in c){if(k.endsWith('/server/villages.js'))V=c[k].exports}return JSON.stringify({ed:V&&V.econDay&&V.econDay(),up:process.uptime()})})()`,includeCommandLineAPI:true}}));
ws.onmessage=m=>{console.log(m.data.slice(0,400));ws.close();process.exit(0)}})});
