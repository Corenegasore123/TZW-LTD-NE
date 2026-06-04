# =============================================================================
# FEMS API Gateway — multi-stage Docker build
# Build context: repository root (docker-compose `context: .`)
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: dependencies — install production node_modules only
# -----------------------------------------------------------------------------
FROM node:20-alpine AS deps

WORKDIR /app

COPY packages/shared/package.json packages/shared/package-lock.json* ./packages/shared/
COPY packages/shared/src ./packages/shared/src
WORKDIR /app/packages/shared
RUN npm install --omit=dev

WORKDIR /app
COPY services/api-gateway/package.json ./services/api-gateway/

WORKDIR /app/services/api-gateway
RUN npm install --omit=dev --ignore-scripts

# -----------------------------------------------------------------------------
# Stage 2: runtime — slim image with app source and node_modules
# -----------------------------------------------------------------------------
FROM node:20-alpine AS runner

# Production mode disables verbose Express stack traces in responses
ENV NODE_ENV=production

# Default gateway port (overridden by compose `environment: PORT: 5000`)
ENV PORT=5000

# Non-root user for container security
RUN addgroup -g 1001 -S fems && adduser -S fems -u 1001 -G fems

# Application root inside the container
WORKDIR /app/services/api-gateway

# Copy installed modules and shared package from deps stage
COPY --from=deps /app/packages/shared /app/packages/shared
COPY --from=deps /app/services/api-gateway/node_modules ./node_modules

# Copy gateway application source
COPY services/api-gateway/package.json ./
COPY services/api-gateway/server.js ./
COPY services/api-gateway/middleware ./middleware
COPY services/api-gateway/config ./config
COPY services/api-gateway/swagger ./swagger

# Writable logs directory (Winston file transport from @fems/shared)
RUN mkdir -p logs && chown -R fems:fems /app

# Drop root privileges before starting the process
USER fems

# Document the exposed gateway port
EXPOSE 5000

# Liveness probe target (wget in compose healthcheck)
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" || exit 1

# Start the gateway (no shell wrapper — Node is PID 1)
CMD ["node", "server.js"]
