cd /home/claude/w; for i in "$@";do python3 fc/people.py /tmp/a_$i.jpg $i 2>&1 | grep -iE "error|line |re-tied|turned" ;cp ch/$i.clean.glb /tmp/sr/c_$i.glb;done
