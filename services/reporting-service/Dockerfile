# =============================================================================
# FEMS reporting-service — multi-stage production image (no database)
# Build context: repository root (see docker-compose.yml)
# =============================================================================

FROM node:20-alpine AS deps

WORKDIR /app

COPY packages/shared/package.json packages/shared/package-lock.json* ./packages/shared/
COPY packages/shared/src ./packages/shared/src
WORKDIR /app/packages/shared
RUN npm install --omit=dev

WORKDIR /app
COPY services/reporting-service/package.json services/reporting-service/package-lock.json* ./services/reporting-service/

WORKDIR /app/services/reporting-service
RUN npm install --omit=dev

FROM node:20-alpine AS production

RUN addgroup -g 1001 nodejs && adduser -S nodejs -u 1001 -G nodejs

WORKDIR /app/services/reporting-service

COPY --from=deps /app/services/reporting-service/node_modules ./node_modules
COPY --from=deps /app/packages/shared /app/packages/shared
COPY services/reporting-service ./

RUN mkdir -p /app/logs && chown -R nodejs:nodejs /app /app/services/reporting-service

USER nodejs

ENV NODE_ENV=production
EXPOSE 5005

HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=5 \
  CMD wget -qO- http://localhost:5005/health || exit 1

CMD ["node", "server.js"]
