import json,sys
d,v=sys.argv[1:3];a=float(sys.argv[3]) if len(sys.argv)>3 else 0;b=float(sys.argv[4]) if len(sys.argv)>4 else 99
p=json.load(open(f'{d}/part-{v}.json'));G=p['gauges']
def grp(s):
    i=s['item'];g=s['guide']
    if '배를 더 채' in g:return '더먹기'
    if '배가 고픕' in g or '굽기' in i or '낚기' in i or '받기' in i or '물가로' in i:return '끼니'
    return i
def near(t):
    return min(G,key=lambda q:abs(q[0]-t) if isinstance(q,list) else abs(q['t']-t))
out=[];
for s in p['segs']:
    g=grp(s);
    if out and out[-1][1]==g: out[-1][3]+=1;continue
    out.append([s['start'],g,s['guide'][:int(sys.argv[5]) if len(sys.argv)>5 else 90],1,s])
print({k:round(x/60,1) for k,x in p['ms'].items()})
for i,o in enumerate(out):
    e=out[i+1][0] if i+1<len(out) else p['_pt']
    if e/60<a or o[0]/60>b: continue
    q=o[4];B=q['body'];print(f"{o[0]/60:5.1f} +{(e-o[0])/60:4.1f} {o[1]} x{o[3]} H{B['hunger']} T{B['thirst']} C{B['cold']:.2f} {json.dumps(q['inv'],ensure_ascii=False)} ({q['me']['x']//32},{q['me']['y']//32}) | {o[2]}")
