
# Build Stage
FROM public.ecr.aws/docker/library/node:22-alpine AS builder

# Setup pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Install dependencies
COPY package.json pnpm-lock.yaml ./
ARG CODEARTIFACT_AUTH_TOKEN
ENV CI=true
RUN pnpm install --frozen-lockfile

# Build application (Next.js standalone output)
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm run build

# Production Stage
FROM public.ecr.aws/docker/library/node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy public assets (ensure dir exists even if empty)
RUN mkdir -p ./public
COPY --from=builder /app/public/. ./public/

# Set correct permissions for Next.js cache
RUN mkdir .next && chown nextjs:nodejs .next

# Copy standalone server and static files
# https://nextjs.org/docs/app/api-reference/config/next-config-js/output
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000/ || exit 1

EXPOSE 3000

ENV PORT=3000

CMD ["node", "server.js"]




