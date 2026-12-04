# Stage 1: Install production workspace dependencies.
FROM oven/bun:1 AS deps
WORKDIR /app

COPY package.json ./
COPY apps/server/package.json ./apps/server/package.json
COPY packages/shared/package.json ./packages/shared/package.json
# The root prepare script installs git hooks, which are not needed in a container.
RUN bun install --production --ignore-scripts

# Stage 2: Bundle the server.
FROM oven/bun:1 AS build
WORKDIR /app
COPY --from=deps /app /app
COPY apps/server/src ./apps/server/src
COPY apps/server/tsconfig.json ./apps/server/tsconfig.json
COPY packages/shared ./packages/shared
WORKDIR /app/apps/server
RUN bun run build

# Stage 3: Runtime with yt-dlp, FFmpeg, and Deno for YouTube JavaScript challenges.
FROM oven/bun:1-slim AS runner
WORKDIR /app/apps/server

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 python3-pip ffmpeg ca-certificates curl unzip \
    && python3 -m pip install --break-system-packages --no-cache-dir "yt-dlp[default]" \
    && curl -fsSL https://deno.land/install.sh | DENO_INSTALL=/usr/local sh \
    && yt-dlp --version \
    && deno --version \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/apps/server/dist ./dist

EXPOSE 8080
ENV NODE_ENV=production
CMD ["bun", "dist/index.js"]
