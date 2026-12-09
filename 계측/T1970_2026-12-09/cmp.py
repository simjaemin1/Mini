import json,sys
def t650(a): return {x['d']:x for x in json.load(open(a+'/long-1020.json.t650.json'))['days']}
def world_eq(a,b,d=73):
  A,B=t650(a)[d],t650(b)[d]; return [k for k in A if k not in('cnt','sites') and A[k]!=B.get(k)]
def obs(a):
  r={}
  for l in open(a+'.obs.jsonl'):
    o=json.loads(l)
    if 'pop' in o and o.get('d') is not None: r[o['d']]=(o['pop'],o['nc'],o['car'])
  return r
def t1879(a,d=73): return [x for x in map(json.loads,open(a+'.t1879.jsonl')) if x.get('d')==d][0]['r']
def probes(a): return [json.loads(l) for l in open(a+'.bind.jsonl') if '"k":"p"' in l]
U6,U7,K7,R7=sys.argv[1:5]
print('안 끊은 판 고침 앞 u6 ↔ 뒤 u7 · 날 73 세계 다른 칸:', world_eq(U6,U7), '· obs', obs(U6)==obs(U7), '· T1879', t1879(U6)==t1879(U7))
print('  u7 probe 날 72·73 cp 묶음 해시 = u6 :', all(p6['b'].get(n)==p7['b'].get(n) for p6,p7 in zip(probes(U6),probes(U7)) for n in p6['b'] if n not in('zone.t1382RoadOff','zone.t1382Fish')), len(probes(U6)), len(probes(U7)))
print('끊고 뜬 판 r7 ↔ 안 끊은 판 u7 · 날 73 세계 다른 칸:', world_eq(U7,R7), '· obs 73', obs(U7)[73], obs(R7)[73], '· T1879', t1879(U7)==t1879(R7))
V=json.load(open(K7+'.obs.jsonl.last.json'))['V']; k=probes(K7); cp=[p for p in k if p['tag']=='cpn' and abs(p['V']-V)<1][-1]; t1=[p for p in probes(R7) if p['tag']=='tick1'][0]
for n in sorted(t1['b']): print(f"  {n:20s} k cpn {cp['b'][n]} | r tick1 {t1['b'][n]} | {'같음' if cp['b'][n][1]==t1['b'][n][1] else '다름'}")
