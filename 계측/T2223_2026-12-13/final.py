import json,re,sys
sys.path.insert(0,'/tmp/t2223')
exec(open('/tmp/t2223/tab.py').read().split('for fn in sys.argv')[0])
W=json.load(open('/tmp/t2223/wt/계측/서버기준선_2026-12-13_wood.json'))
F=json.load(open('/tmp/t2223/wt/계측/서버기준선_2026-12-13_form.json')) if len(sys.argv)>1 else None
arms={'끔':{'1020':('/tmp/t2223/c/war.1240.jsonl','/tmp/sbc-L7Gpyx/sbc-1020.log'),'7':('/tmp/t2223/c/war.1241.jsonl','/tmp/sbc-L7Gpyx/sbc-7.log'),'42':('/tmp/t2214/u/war.1245.jsonl','/tmp/sbc-0JC2Wa/sbc-42.log')},
      '켬':{'1020':('/tmp/t2223/d/war.1463.jsonl','/tmp/sbc-LkrCy4/sbc-1020.log'),'7':('/tmp/t2223/d/war.1464.jsonl','/tmp/sbc-GJC8Ig/sbc-7.log'),'42':('/tmp/t2223/d/war.2426.jsonl','/tmp/sbc-LkrCy4/sbc-42.log')}}
rx=re.compile(r'전쟁 day (\d+): 선포 (\d+).*?전투 (\d+)\(공승(\d+)/방승(\d+)\) 사상 (\d+) 노획 (\d+)')
out=['| 시드 · 팔 | 선포 | 실체 교전(관찰기 몸) | 전투(공승/방승) | 사상 | 노획 | 날 400 에 아직 싸움(날 397 전 시작) | 사흘 넘게 간 교전 | 하루 60초 넘는 날 | 판 초(관찰기 날 합) | 사람 · 굶어 · 빈 |','|---|---:|---:|---|---:|---:|---|---|---:|---:|---|']
for s in ('1020','7','42'):
  for a in ('끔','켬'):
    ob,lg=arms[a][s]; o=obs(ob)
    L=[m for m in (rx.search(l) for l in open(lg,errors='ignore')) if m]; m=L[-1]
    old=[x for x in o['open'] if x[3]<397]
    src=(W if a=='끔' else F)
    e=src['byseed'][s]['eight'] if src else {'pop':'?','dead':'?'}; em=src['byseed'][s]['empty'] if src else '?'
    out.append(f"| {s} {a} | {m.group(2)} | {o['bodies']} | {m.group(3)}({m.group(4)}/{m.group(5)}) | {m.group(6)} | {m.group(7)} | {len(old)}{' '+str(old) if old else ''} | {len(o['long'])}{' '+str(o['long']) if o['long'] else ''} | {o['over60']} | {o['sec']} | {e['pop']} · {e['dead']} · {em} |" + (f" (로그 날 {m.group(1)} 까지)" if m.group(1)!='399' else ''))
print('\n'.join(out))
