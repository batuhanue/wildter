# Build from the repository root:  docker build -f server/Dockerfile -t wildter-server .
FROM node:24-alpine
WORKDIR /app
COPY server/package.json server/package-lock.json* server/
RUN cd server && npm install --omit=dev --no-audit --no-fund
COPY server/src server/src
COPY src/net/protocol.ts src/net/protocol.ts
RUN echo '{"type":"module"}' > package.json
ENV NODE_ENV=production PORT=8787 DATA_FILE=/data/players.json
# /data: mount a persistent disk here (Railway Volume, fly volume, docker -v).
RUN mkdir -p /data && chown node /data
EXPOSE 8787
USER node
CMD ["node","server/src/main.mjs"]
