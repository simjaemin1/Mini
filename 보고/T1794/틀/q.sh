cd /tmp/t1794
while read -r line; do
  while [ $(pgrep -fc "node /tmp/t1794/lab") -ge 4 ]; do sleep 5; done
  (bash run94.sh $line &) ; sleep 3
done < $1
while pgrep -f "node /tmp/t1794/lab" >/dev/null; do sleep 10; done
