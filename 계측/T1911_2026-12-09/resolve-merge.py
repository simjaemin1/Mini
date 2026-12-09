from pathlib import Path
import subprocess,json
p=Path(__file__).resolve().parent
base=subprocess.check_output(['git','merge-base','HEAD','origin/main'],text=True).strip()
def read(ref,file):return subprocess.check_output(['git','show',ref+':'+file],text=True)
file='scripts/ci-class.json';a,b,c=[json.loads(read(r,file)) for r in (base,'HEAD','origin/main')];rows={};conf=[]
for k in sorted(set(a['rows'])|set(b['rows'])|set(c['rows'])):
 old,ours,theirs=[s['rows'].get(k) for s in (a,b,c)]
 if ours==theirs:value=ours
 elif ours==old:value=theirs
 elif theirs==old:value=ours
 else:conf.append(k);continue
 if value is not None:rows[k]=value
assert not conf,conf
out=dict(c);out['rows']=rows;Path(file).write_text(json.dumps(out,ensure_ascii=False,indent=1)+'\n')
proof={'base':base,'rowCounts':{'base':len(a['rows']),'ours':len(b['rows']),'main':len(c['rows']),'merged':len(rows)},'bothChangedRows':conf,'oursOnly':sorted(set(b['rows'])-set(c['rows'])),'mainOnly':sorted(set(c['rows'])-set(b['rows']))}
(p/'class-merge-proof.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
Path('.github/workflows/regress-unit.yml').write_text(read('origin/main','.github/workflows/regress-unit.yml'))
f=Path('server/war-snapshot-host.js');s=f.read_text();assert s.count('<<<<<<< HEAD\n=======\n')==1;s=s.replace('<<<<<<< HEAD\n=======\n','').replace('>>>>>>> origin/main\n','');assert '<<<<<<<' not in s;f.write_text(s)
f=Path('server/villages.js');s=f.read_text();fin='  } finally { for (const vil of state.villages) { _t1608Recount(vil); _t1628RecountCells(vil); } }\n';assert s.count(fin)==1;s=s.replace(fin,'');a="  _dayEdge(now);   // ★[T1663] 하루 경계 · 마감 몫(종전 이 자리 글자 그대로 — 하네스가 부르려고 함수로 뺐다)\n}\nfunction _dayEdge(now) {";assert s.count(a)==1;s=s.replace(a,a.replace('\n}\nfunction', '\n'+fin+'}\nfunction'));f.write_text(s)
# S4's early installation region is preserved exactly; this task does not change it.
def prepare(s):start=s.index('function prepareBodies(');end=s.index('\nfunction restore(',start);return s[start:end]
assert prepare(Path('server/war-snapshot-host.js').read_text())==prepare(read('origin/main','server/war-snapshot-host.js'))
print('three-way class rows',proof['rowCounts'],'; semantic conflicts 0; S4 prepareBodies unchanged')
