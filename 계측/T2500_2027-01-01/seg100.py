import json,sys
d,v,a,b=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]);W=int(sys.argv[5]) if len(sys.argv)>5 else 260
p=json.load(open(f'/mnt/project-files/{d}/part-{v}.json'))
L=[(s['start'],'칸',f"H{s['body']['hunger']} T{s['body']['thirst']} {json.dumps(s['inv'],ensure_ascii=False)} ({s['me']['x']//32},{s['me']['y']//32}) {s['item']} | {s['guide'][:W]}") for s in p['segs']]
L+=[(t[0],'알림',t[1][:150]) for t in p['notices'] if '텔레' not in t[1]]
L+=[(t['sec'],'손',' / '.join(t['acts'])[:140]) for t in p['acts'] if any(not x.startswith('길 답') for x in t['acts'])]
for x in sorted(L,key=lambda q:q[0]):
    if a*60<=x[0]<=b*60: print(f"{int(x[0])//60}:{int(x[0])%60:02d} {x[1]} {x[2]}")
