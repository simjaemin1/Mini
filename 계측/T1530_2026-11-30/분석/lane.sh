for x in "$@"; do IFS=: read a s d <<< "$x"; bash /tmp/t1530/q/run.sh $a $s $d; done
