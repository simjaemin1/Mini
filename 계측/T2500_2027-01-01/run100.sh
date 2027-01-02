# run100.sh <out> 이름=<70-lobby.js> … — 먼저 /tmp/long98.json(묶음 /mnt/project-files/T2498/long98.json.gz) · /tmp/route98.json(route98.json.gz)
O=$1; shift; D=$(cd "$(dirname "$0")" && pwd); rm -f $O.p*
for i in 0 1 2 3; do PART=$i/4 OUT=$O.p$i node $D/sim100.js ${LONG:-/tmp/long98.json} ${ROUTE:-/tmp/route98.json} "$@" & done; wait; cat $O.p* > $O
node $D/sum100.js $O
