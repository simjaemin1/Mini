# run96.sh <out> name=js ...
O=$1; shift; D=/home/user/Mini/계측/T2496_2027-01-01; rm -f $O.p*
for i in 0 1 2 3; do PART=$i/4 OUT=$O.p$i node $D/sim96.js /tmp/long.json /tmp/route.json "$@" & done; wait; cat $O.p* > $O
node $D/sum96.js $O
