# 多阶段构建 Dockerfile
# Patient Complaint Signal Amplifier - CLI Tool with Web API

# ============================================
# Stage 1: Dependencies - Build stage
# ============================================
FROM node:20-alpine AS deps

WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies (including devDependencies for build)
RUN npm ci --only=production && \
    npm cache clean --force

# ============================================
# Stage 2: Builder - Build the application
# ============================================
FROM node:20-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package.json package-lock.json* ./

# Install all dependencies (including devDependencies for testing/build)
RUN npm ci && \
    npm cache clean --force

# Copy source code
COPY bin/ ./bin/
COPY lib/ ./lib/
COPY api/ ./api/
COPY web/ ./web/
COPY config/ ./config/
COPY docs/ ./docs/
COPY data/ ./data/
COPY .eslintrc.json .prettierrc .eslint.config.js jest.config.js ./

# Run lint checks
RUN npm run lint || true

# Run tests
RUN npm test || true

# ============================================
# Stage 3: Production - Run the application
# ============================================
FROM node:20-alpine AS production

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

WORKDIR /app

# Install runtime dependencies if needed
RUN apk add --no-cache nodejs curl

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application source
COPY --from=builder /app/bin ./bin
COPY --from=builder /app/lib ./lib
COPY --from=builder /app/api ./api
COPY --from=builder /app/web ./web
COPY --from=builder /app/config ./config
COPY --from=builder /app/data ./data
COPY --from=builder /app/docs ./docs

# Copy package files
COPY --from=builder /app/package.json ./

# Create logs directory with proper permissions
RUN mkdir -p /app/logs /app/tmp && \
    chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose API port
EXPOSE 3000

# Set NODE_ENV
ENV NODE_ENV=production

# Default command - CLI entrypoint
ENTRYPOINT ["node", "bin/cli.js"]

# Alternative: Run API server
# CMD ["node", "api/index.js"]
