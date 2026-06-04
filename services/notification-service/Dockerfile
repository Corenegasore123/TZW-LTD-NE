# =============================================================================
# FEMS notification-service — multi-stage production image
# Build context: repository root (see docker-compose.yml)
# =============================================================================

FROM node:20-alpine AS deps

WORKDIR /app

COPY packages/shared/package.json packages/shared/package-lock.json* ./packages/shared/
COPY packages/shared/src ./packages/shared/src
WORKDIR /app/packages/shared
RUN npm install --omit=dev

WORKDIR /app
COPY services/notification-service/package.json services/notification-service/package-lock.json* ./services/notification-service/

WORKDIR /app/services/notification-service
RUN npm install --omit=dev

FROM node:20-alpine AS production

RUN addgroup -g 1001 nodejs && adduser -S nodejs -u 1001 -G nodejs

WORKDIR /app/services/notification-service

COPY --from=deps /app/services/notification-service/node_modules ./node_modules
COPY --from=deps /app/packages/shared /app/packages/shared
COPY services/notification-service ./

RUN mkdir -p /app/logs && chown -R nodejs:nodejs /app /app/services/notification-service

USER nodejs

ENV NODE_ENV=production
EXPOSE 5006

HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -qO- http://localhost:5006/health || exit 1

CMD ["node", "server.js"]
