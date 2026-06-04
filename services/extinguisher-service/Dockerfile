# =============================================================================
# TZW LTD extinguisher-service — multi-stage production image
# Build context: repository root (see docker-compose.yml)
# =============================================================================

FROM node:20-alpine AS deps

WORKDIR /app

COPY packages/shared/package.json packages/shared/package-lock.json* ./packages/shared/
COPY packages/shared/src ./packages/shared/src
WORKDIR /app/packages/shared
RUN npm install --omit=dev

WORKDIR /app
COPY services/extinguisher-service/package.json services/extinguisher-service/package-lock.json* ./services/extinguisher-service/

WORKDIR /app/services/extinguisher-service
RUN npm install --omit=dev

FROM node:20-alpine AS production

RUN addgroup -g 1001 nodejs && adduser -S nodejs -u 1001 -G nodejs

WORKDIR /app/services/extinguisher-service

COPY --from=deps /app/services/extinguisher-service/node_modules ./node_modules
COPY --from=deps /app/packages/shared /app/packages/shared
COPY services/extinguisher-service ./

RUN mkdir -p /app/logs && chown -R nodejs:nodejs /app /app/services/extinguisher-service

USER nodejs

ENV NODE_ENV=production
EXPOSE 5003

HEALTHCHECK --interval=10s --timeout=5s --start-period=25s --retries=5 \
  CMD wget -qO- http://localhost:5003/health || exit 1

CMD ["node", "src/server.js"]
