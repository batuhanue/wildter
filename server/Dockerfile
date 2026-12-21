# Build from the repository root:  docker build -f server/Dockerfile -t wildter-server .
# Stage 1 builds the game itself, so the server also serves it on its own address.
FROM node:24-slim AS web
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund --ignore-scripts
COPY index.html tsconfig.json ./
COPY tools/vehicle-pack.mjs tools/audio-release.mjs tools/
COPY assets assets
COPY public public
COPY src src
# "self": the built game talks to the server it was loaded from.
ENV VITE_WILDTER_SERVER=self
RUN node tools/vehicle-pack.mjs && node tools/audio-release.mjs && npx vite build

FROM node:24-alpine
WORKDIR /app
COPY server/package.json server/package-lock.json* server/
RUN cd server && npm install --omit=dev --no-audit --no-fund
COPY server/src server/src
COPY src/net/protocol.ts src/net/protocol.ts
COPY --from=web /src/dist web
RUN echo '{"type":"module"}' > package.json
ENV NODE_ENV=production PORT=8787 DATA_FILE=/data/players.json WEB_ROOT=/app/web
# /data: mount a persistent disk here (Railway Volume, fly volume, docker -v).
RUN mkdir -p /data && chown node /data
EXPOSE 8787
USER node
CMD ["node","server/src/main.mjs"]
