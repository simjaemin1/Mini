import json,sys
# 쓰는 법: cd <runs 폴더(OFF_1020/ DOOR_1020/ … probe.json)> && python3 cmp85.py — 작은 마을 다섯의 끔|켬 날 표(n/곳간/출생/굶어죽음/상한)
L={}
def ld(t):
    if t not in L: L[t]=json.load(open(f'{t}/probe.json'))
    return L[t]
pairs=[('1020','농촌10'),('1020','농촌20'),('7','농촌14'),('7','광산2'),('42','농촌9')]
for s,v in pairs:
    print(f'## {s} {v}  (OFF | DOOR)  n/fe/b/fd/hc')
    row=[]
    for t in (f'OFF_{s}' if s!='7' else 'OFF_7', f'DOOR_{s}'):
        p=ld(t); i=p['vil'].index(v); row.append(p)
    for day in [0,20,40,80,120,160,200,220,240,260,280,300,330,360]:
        out=[]
        for p in row:
            i=p['vil'].index(v)
            if day < len(p['days']):
                V=p['days'][day]['V']; out.append(f"{V['n'][i]}/{round(V['fe'][i])}/{V['b'][i]}/{V['fd'][i]}/{V['hc'][i]}")
            else: out.append('-')
        print(day,' | '.join(out))
