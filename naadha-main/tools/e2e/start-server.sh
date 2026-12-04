#!/bin/sh
cd /home/claude/work/beatsync-main/apps/server
S3_BUCKET_NAME=naadha S3_PUBLIC_URL=http://127.0.0.1:4568/naadha S3_ENDPOINT=http://127.0.0.1:4568 S3_ACCESS_KEY_ID=S3RVER S3_SECRET_ACCESS_KEY=S3RVER S3_FORCE_PATH_STYLE=1 PROVIDER_URL=http://127.0.0.1:9090 PORT=8080 exec bun run src/index.ts
