#!/bin/sh
# usage: prod.sh script.mjs ...  (starts s3, provider, app server, production client; runs the scripts)
cd /home/claude/t
curl -s -m 2 -o /dev/null localhost:4568/ || nohup setsid node s3.mjs > /tmp/s3.log 2>&1 < /dev/null &
curl -s -m 2 -o /dev/null localhost:9090/ || nohup setsid node provider.mjs > /tmp/provider.log 2>&1 < /dev/null &
curl -s -m 2 -o /dev/null localhost:8080/ || nohup setsid /home/claude/t/start-server.sh > /tmp/server.log 2>&1 < /dev/null &
if ! curl -s -m 2 -o /dev/null localhost:3000/; then
  cd /home/claude/work/beatsync-main/apps/client
  nohup setsid npx next start -p 3000 > /tmp/next.log 2>&1 < /dev/null &
fi
sleep 14
cd /home/claude/t
for f in "$@"; do echo "== $f"; timeout 270 node $f 2>&1; done
