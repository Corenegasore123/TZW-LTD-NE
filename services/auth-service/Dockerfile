# =============================================================================
# FEMS auth-service — multi-stage production image
# Build context: repository root (see docker-compose.yml)
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: dependencies — install npm packages including file:../../packages/shared
# -----------------------------------------------------------------------------
FROM node:20-alpine AS deps

# Preserve monorepo paths so file:../../packages/shared resolves correctly
WORKDIR /app

COPY packages/shared/package.json packages/shared/package-lock.json* ./packages/shared/
COPY packages/shared/src ./packages/shared/src
WORKDIR /app/packages/shared
RUN npm install --omit=dev

WORKDIR /app
COPY services/auth-service/package.json services/auth-service/package-lock.json* ./services/auth-service/

WORKDIR /app/services/auth-service
RUN npm install --omit=dev

# -----------------------------------------------------------------------------
# Stage 2: production runtime — non-root node user
# -----------------------------------------------------------------------------
FROM node:20-alpine AS production

# Create non-root user for runtime security (UID/GID 1001)
RUN addgroup -g 1001 nodejs && adduser -S nodejs -u 1001 -G nodejs

WORKDIR /app/services/auth-service

COPY --from=deps /app/services/auth-service/node_modules ./node_modules
COPY --from=deps /app/packages/shared /app/packages/shared
COPY services/auth-service ./

# Logs volume mount target (compose maps service_logs:/app/logs)
RUN mkdir -p /app/logs && chown -R nodejs:nodejs /app /app/services/auth-service

USER nodejs

ENV NODE_ENV=production
EXPOSE 5001

# Docker HEALTHCHECK — wget probes GET /health every 10s
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -qO- http://localhost:5001/health || exit 1

CMD ["node", "server.js"]
