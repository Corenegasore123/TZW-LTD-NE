# =============================================================================
# FEMS inspection-service — multi-stage production image
# Build context: repository root (see docker-compose.yml)
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: dependencies — install npm packages including file:../../packages/shared
# -----------------------------------------------------------------------------
FROM node:20-alpine AS deps

WORKDIR /app

COPY packages/shared/package.json packages/shared/package-lock.json* ./packages/shared/
COPY packages/shared/src ./packages/shared/src
WORKDIR /app/packages/shared
RUN npm install --omit=dev

WORKDIR /app
COPY services/inspection-service/package.json services/inspection-service/package-lock.json* ./services/inspection-service/

WORKDIR /app/services/inspection-service
RUN npm install --omit=dev

# -----------------------------------------------------------------------------
# Stage 2: production runtime — non-root node user
# -----------------------------------------------------------------------------
FROM node:20-alpine AS production

RUN addgroup -g 1001 nodejs && adduser -S nodejs -u 1001 -G nodejs

WORKDIR /app/services/inspection-service

COPY --from=deps /app/services/inspection-service/node_modules ./node_modules
COPY --from=deps /app/packages/shared /app/packages/shared
COPY services/inspection-service ./

RUN mkdir -p /app/logs && chown -R nodejs:nodejs /app /app/services/inspection-service

USER nodejs

ENV NODE_ENV=production
EXPOSE 5004

HEALTHCHECK --interval=10s --timeout=5s --start-period=25s --retries=5 \
  CMD wget -qO- http://localhost:5004/health || exit 1

CMD ["node", "src/server.js"]
