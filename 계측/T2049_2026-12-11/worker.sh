#!/bin/bash
# worker.sh <portbase>
D=/home/user/t2049
while read -r tag seed root envs; do
  mkdir $D/lock-$tag 2>/dev/null || continue
  [ -f $D/$tag.done ] && continue
  $D/srun.sh $tag $1 $seed $root -- $envs
done < $D/jobs.txt
echo WORKER-END >> $D/w$1.log
