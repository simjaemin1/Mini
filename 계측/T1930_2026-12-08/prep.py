import json, sys
arm, extra = sys.argv[1], sys.argv[2:]
D=f'/home/user/t1930/{arm}'; p=json.load(open(f'{D}/run/progress.json'))
p['dir']=f'{D}/run'; p['days']=1045; p['cuts']=[c for c in p['cuts'] if c<=1000]; p['done']=False; p['tries']=0
e=p['env']; O=f'{D}/obs'
for k in ('T1655_OBS','T1539_OBS','T1547_OBS','T1606_OBS'): e[k]=O
e.pop('T1810_KOBS',None); e['T1331_PROBE_OUT']=O+'/k.probe.jsonl'
M='/home/user/Mini'
e['NODE_OPTIONS']=(f"--max-old-space-size=6144 --require {M}/scripts/lib-t1655-obs.js --require {M}/scripts/t1331-ledger-probe.js"
  f" --require {M}/계측/T1924_2026-12-08/t1924-obs.cjs --require {M}/scripts/t1461-beast-probe.js --require /home/user/t1930/hits.js --require /home/user/t1930/deaths.js")
e['T1924_OUT']=O+'/t1924.jsonl'; e['T1461_PROBE_OUT']=O+'/t1461.json'; e['T1432_HITS_OUT']=O+'/hits.json'; e['T1570_DEATHS_OUT']=O+'/deaths.json'
for kv in extra: k,v=kv.split('='); e[k]=v
json.dump(p,open(f'{D}/run/progress.json','w'),ensure_ascii=False,indent=1)
print(p['days'],p['cuts'][-3:],{k:e[k] for k in e if 'T14' in k or 'T15' in k})
