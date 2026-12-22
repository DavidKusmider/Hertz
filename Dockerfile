# 1. Every package. Only runs again when package-lock.json changes, and even
#    then the downloads come from the cache.
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# 2. The production build, reduced to the files that run.
FROM deps AS build
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN --mount=type=cache,target=/app/.next/cache npm run build

# 3. What is delivered: Node.js and those files, without npm and as a simple user.
FROM node:26-alpine
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /opt/yarn* \
  && mkdir -p /data/files && chown -R node:node /data
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/.next/standalone ./
USER node
EXPOSE 3000
CMD ["node", "socket.js"]
