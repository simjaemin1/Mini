#!/usr/bin/env python3
# [T2426] 내려놓은 재료 줍기 — 판 기록(part-*.json)의 「내려놓은 터 재료 줍기」 토막마다: 손님 자리 → 더미 곧은 걸음 · 곧은 줄이 막히나 · 말한 쪽(폭의 가운데)으로 곧게만 걷는 손이 멈추나 · 진짜 걷는 길
#   python3 pile-sim.py <home-hook DUMP 폴더> <part.json> …   (땅 = 저장 지도 · 벽은 안 셈)
import json,sys,math,heapq
R2=math.sqrt(2)
def load(d,n): return json.load(open(f'{d}/{n}.json'))
import subprocess,os
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
js="const D=require('%s/public/dir-word.js').dirWord,o={};for(let k=0;k<64;k++){const a=k*Math.PI/32,w=D(Math.cos(a),Math.sin(a)),q=o[w]=o[w]||[0,0];q[0]+=Math.cos(a);q[1]+=Math.sin(a);}console.log(JSON.stringify([o,Array.from({length:720},(_,i)=>D(Math.cos(i*Math.PI/360),Math.sin(i*Math.PI/360)))]))"%root
ANG,WD=json.loads(subprocess.check_output(['node','-e',js]))
word=lambda dx,dy: WD[int(round(math.atan2(dy,dx)*360/math.pi))%720]
for f in sys.argv[2:]:
    d=json.load(open(f)); d=(d.get('guests') or [d])[0]; M=load(sys.argv[1],d['vname']); x0,y0=M['cx']-M['R'],M['cy']-M['R'];rows=M['rows'];N=len(rows)
    wall=lambda x,y: not(0<=int(y//32)-y0<N and 0<=int(x//32)-x0<N and rows[int(y//32)-y0][int(x//32)-x0]=='.')
    S=d['segs']; n=0
    for i,s in enumerate(S):
        if '내려놓은 터 재료 줍기' not in s['item'] or not s.get('tgt') or not s.get('me'): continue
        a,b=s['me'],s['tgt']; D=math.hypot(b['x']-a['x'],b['y']-a['y'])
        if D<48: continue
        n+=1; k=int(D//8)+1; clear=not any(wall(a['x']+(b['x']-a['x'])*t/k,a['y']+(b['y']-a['y'])*t/k) for t in range(1,k+1))
        p=[a['x'],a['y']]; ok=False
        for _ in range(400):
            h=math.hypot(b['x']-p[0],b['y']-p[1])
            if h<80: ok=True;break
            w=ANG[word(b['x']-p[0],b['y']-p[1])]; L=math.hypot(*w); g=0
            while g<128 and math.hypot(b['x']-p[0],b['y']-p[1])>=80:
                q=[p[0]+w[0]/L*8,p[1]+w[1]/L*8]
                if wall(*q): break
                p=q; g+=8
            if g==0: break
        A=(int(a['x']//32),int(a['y']//32)); B=(int(b['x']//32),int(b['y']//32)); dist={A:0}; H=[(0,A)]; real=None
        W=lambda c: wall(c[0]*32+16,c[1]*32+16)
        while H:
            q,c=heapq.heappop(H)
            if q>dist[c]: continue
            if max(abs(c[0]-B[0]),abs(c[1]-B[1]))<=1: real=q;break
            if q>650: break
            for u in(-1,0,1):
                for v in(-1,0,1):
                    if not(u or v): continue
                    e=(c[0]+u,c[1]+v)
                    if W(e) or (u and v and (W((c[0]+u,c[1])) or W((c[0],c[1]+v)))): continue
                    nd=q+(R2 if u and v else 1)
                    if nd<dist.get(e,1e9): dist[e]=nd; heapq.heappush(H,(nd,e))
        print(f"{f.split('/')[-2]} {s['start']/60:.1f}분 곧게 {D/32:.0f} · 걷는 길 {'없음' if real is None else round(real)} · 곧은 줄 {'열림' if clear else '막힘'} · 말대로 걷는 손 {'닿음' if ok else '멈춤 '+str([int(p[0]//32),int(p[1]//32)])} · 다음 토막까지 {((S[i+1]['start'] if i+1<len(S) else s['start'])-s['start'])/60:.1f}분")
    print('--',f.split('/')[-2],'토막',n)
