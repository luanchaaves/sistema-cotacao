FROM node:20-alpine AS base

# Install OpenSSL and libc dependencies for Prisma on Alpine
RUN apk add --no-cache libc6-compat openssl

# Dependencies step
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Builder step
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Argumentos e variáveis de ambiente para o build do Next.js
# Permite parametrizar CENTRAL_API_URL via docker build --build-arg sem embutir hosts fixos de homologação
ARG CENTRAL_API_URL=http://sistema-contrato:3001/api
ARG NEXT_PUBLIC_CENTRAL_API_URL=http://localhost:3001/api
ENV CENTRAL_API_URL=${CENTRAL_API_URL}
ENV NEXT_PUBLIC_CENTRAL_API_URL=${NEXT_PUBLIC_CENTRAL_API_URL}

# Generate Prisma Client and build Next.js application
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
RUN npx prisma generate
RUN npm run build

# Runner step (Final production image)
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Copy needed artifacts from builder
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/package-lock.json ./package-lock.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/src ./src

# Create volume mount point for database persistence and set ownership
RUN mkdir -p /app/data && chown -R node:node /app

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/api/public/data').then(r => r.ok ? process.exit(0) : process.exit(1)).catch(() => process.exit(1))"

# Push database schema & seed on container launch, then start Next.js
CMD ["sh", "-c", "npx prisma db push && npm start"]
