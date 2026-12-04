#!/bin/bash
set -u
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
src=$1; dest=$2
node 계측/T1608_2026-12-04/prepare-branch.js "$src" "$dest" oldDB - 45 46 || exit $?
node - "$dest" <<'JS'
const fs=require('fs'),path=require('path'),{DatabaseSync}=require('node:sqlite'),D=process.argv[2],db=new DatabaseSync(path.join(D,'ck/w.db'));
let site=0,team=0,alias=0,phase=0;
for(const r of db.prepare('SELECT id,econ_state FROM villages WHERE econ_state IS NOT NULL').all()){
 const e=JSON.parse(r.econ_state),s=e._t740Side;
 if(s&&Object.hasOwn(s,'t325ListAlias')){delete s.t325ListAlias;alias++;}
 if(s?.site&&Object.hasOwn(s.site,'bo')){delete s.site.bo;site++;}
 if(s?.$all&&Object.hasOwn(s.$all,'_t724R')){delete s.$all._t724R;team++;}
 db.prepare('UPDATE villages SET econ_state=? WHERE id=?').run(JSON.stringify(e),r.id);
}
for(const r of db.prepare('SELECT zone,data FROM world_meta').all()){const m=JSON.parse(r.data);if(m.t742&&Object.hasOwn(m.t742,'zone.t1608Shelter')){delete m.t742['zone.t1608Shelter'];phase++;db.prepare('UPDATE world_meta SET data=? WHERE zone=?').run(JSON.stringify(m),r.zone);}}
db.close();fs.writeFileSync(path.join(D,'missing-fields.json'),JSON.stringify({siteBoRemoved:site,teamCacheRemoved:team,treeAliasRemoved:alias,shelterPhaseRemoved:phase}));
JS
date -u +%FT%TZ > "$dest/branch.started"
timeout -k 5 1790 node scripts/t1308-long-run.js --resume "$dest" > "$dest/runner.out" 2>&1
rc=$?; printf 'rc=%s\n' "$rc" > "$dest/branch.done"; date -u +%FT%TZ >> "$dest/branch.done"
