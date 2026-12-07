cd /tmp/t1818
while read -r line; do
  while [ $(pgrep -fc "node /tmp/t1818/lab") -ge 4 ]; do sleep 5; done
  (bash run18.sh $line &) ; sleep 3
done < $1
while pgrep -f "node /tmp/t1818/lab" >/dev/null; do sleep 10; done
