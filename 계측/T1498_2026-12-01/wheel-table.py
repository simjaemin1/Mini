import json,sys
# 바퀴 훅 줄(30초 누계) → 낮 창(국면 0.10~0.62 · 부팅 450초 뒤) 구간의 틱당 색인 µs · 밀기 µs · 활성 몸 · 민 몸 · 사람
for f in sys.argv[1:]:
    L=[json.loads(x) for x in open(f) if x.strip()]
    if len(L)<3: print(f,'줄 모자람',len(L)); continue
    t0=L[0]['at']
    W=[x for x in L if x['at']-t0>=450*1000 and x['ph'] is not None and 0.10<=x['ph']<=0.62]
    if len(W)<2: W=L[-7:]
    a,b=W[0],W[-1]; dt=b['t']-a['t']
    if dt<=0: print(f,'틱 0'); continue
    act=(b['act']-a['act'])/max(1,(b['actN']-a['actN']))
    print(f"{f.split('/')[-1]}: 틱 {dt} · 색인 {(b['idxNs']-a['idxNs'])/dt/1000:.1f} µs/틱 · 밀기 {(b['sepNs']-a['sepNs'])/dt/1000:.1f} µs/틱 · 활성 몸 {act:.0f} · 밀기 줄 {(b['mov']-a['mov'])/dt:.0f} · 사람 {b['hum']} · 관측 {b['obs']} · npcs {b['npcs']} · players {b['players']} · 국면 {a['ph']:.2f}~{b['ph']:.2f}")
