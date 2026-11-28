#!/usr/bin/env python3
"""Read immutable day620 SQLite copies and preserved day580-segment observers only."""
import gzip,hashlib,json,shutil,sqlite3,tempfile
from pathlib import Path

root=Path(__file__).resolve().parent
repo=root.parents[2]
snapshot=Path('/workspace/scratch/t1411/interruptions/20261125T153112Z/binary-checkpoints/ON-1020')
raw=Path('/workspace/scratch/t1411/worlds/ON-1020')
ids=['n490','nv62.81','nv60.492','nv62.593','nv63.29','nv69.153','nv57.2','nv69.163']
sha=lambda data:hashlib.sha256(data).hexdigest()
snapshot_hashes={p.name:sha(p.read_bytes()) for p in snapshot.iterdir() if p.is_file()}
assert int((snapshot/'day').read_text())==620
read_inputs={}
def archived(name):
    p=raw/name;compressed=p.read_bytes();data=gzip.decompress(compressed)
    read_inputs[str(p)]=dict(compressedSha256=sha(compressed),uncompressedSha256=sha(data))
    return data
ledger=[]
for line in archived('seg-580.json.t1302-days.jsonl.gz').splitlines():
    value=json.loads(line)
    if 587<=value['day']<=590:
        ledger.append(dict(day=value['day'],villages=[
            {k:v[k] for k in ['name','population','bodies','identifiedBodies','missingPeople']}
            for v in value['villages'] if v['name'] in ['광산3','임업6']]))
record=json.loads(archived('seg-580.json.t1302.json.gz'))
joins=[r for r in record['joins'] if r.get('person') in ids or r.get('bodyPerson') in ids]
emigrations=[r for r in record['emigration'] if r.get('person') in ids]
assert not record['errors']
people=[]
with tempfile.TemporaryDirectory(prefix='t1411-read-589-context-') as temp:
    private=Path(temp)
    for name in ['w.db','w.db-wal','w.db-shm']:shutil.copyfile(snapshot/name,private/name)
    connection=sqlite3.connect((private/'w.db').as_uri()+'?mode=ro',uri=True)
    try:
        connection.execute('PRAGMA query_only=ON')
        meta_day,meta_text=connection.execute('SELECT day,data FROM world_meta WHERE zone=?',('hanbando',)).fetchone()
        assert meta_day==620
        log=json.loads(meta_text)['t742']['world.warStats']['log']
        war_log=[line for line in log if 587<=int(line.split(' ',1)[0][1:])<=589]
        for name,day,text in connection.execute('SELECT name,day,econ_state FROM villages'):
            if not text:continue
            assert day==620
            for person in json.loads(text).get('npcs',[]):
                if person.get('id') in ids:
                    people.append(dict(village=name,checkpointDay=day,
                        **{k:person.get(k) for k in ['id','captive','currentJob']}))
    finally:connection.close()
assert sorted(p['id'] for p in people)==sorted(ids)
captives=[p for p in people if p['captive']==dict(home='광산3',since=588)]
assert len(captives)==5
assert all(sha((snapshot/name).read_bytes())==value for name,value in snapshot_hashes.items())
sources={}
previous=json.loads((root/'evidence.json').read_text())['source']
for file,ranges in {
    'sim/war-core.js':[(381,414),(1231,1264)],
    'server/villages.js':[(10108,10131)]
}.items():
    text=(repo/file).read_text();lines=text.splitlines()
    assert sha(text.encode())==previous[file]['sha256'],file+' changed since preserved source evidence'
    sources[file]=dict(sha256=sha(text.encode()),excerpts=[
        dict(firstLine=start,lastLine=end,text='\n'.join(lines[start-1:end])) for start,end in ranges])
result=dict(kind='offline-day589-capture-context',worldsLaunched=0,productChanges=0,
    snapshot=str(snapshot),snapshotHashesUnchanged=snapshot_hashes,archivedInputs=read_inputs,
    ledger=ledger,warLog=war_log,peopleAt620=people,
    day589MissingPeopleRetainingDay588CaptiveMarkAt620=len(captives),
    tracedSuccessfulJoinsForSelectedIds=joins,tracedEmigrationsForSelectedIds=emigrations,sources=sources,
    finding='Five identities missing from 임업6 bodies on day589 retain captive(home=광산3,since=588) in the day620 economy. Logs record eight captures in the day588 광산3→임업6 battle. Economy warCapture selects named NPCs, while body _warEndFight takes loserDead.pop() without matching each captured NPC id.',
    conclusion='A distinct capture-time identity-matching candidate, separate from the directly verified day490 captive-return ordering. Day589 resident-link audit remains RED.',
    limits='No saved day588/589 body snapshot was inspected. This does not prove the exact body/NPC mapping for all eight gaps, exclude another transition, attribute the issue to T1411, or constitute a product fix. Day620 village positions are later positions, not day589 positions.')
(root/'day589-context.json').write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n')
print(json.dumps(dict(selectedIds=len(people),retainedCaptiveMarks=len(captives),worldsLaunched=0,snapshotFilesUnchanged=len(snapshot_hashes))))
