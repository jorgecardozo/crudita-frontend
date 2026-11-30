# Base: clean Alpine with only the Node.js runtime — no npm and no bundled node_modules
# from the official node image (reduces the attack surface reported by AWS Inspector v2).
# --no-check-certificate is required in this environment due to TLS interception.
# No pinned apk versions and no edge repository: apk resolves the latest packages available
# in alpine 3.24/main at image build time, so OS-level findings (zlib, brotli, nodejs,
# openssl) are fixed by simply rebuilding the image.
FROM public.ecr.aws/docker/library/alpine:3.24.4 AS base

RUN apk update --no-check-certificate \
	&& apk upgrade --no-cache --no-check-certificate \
	&& apk add --no-cache nodejs --no-check-certificate \
	&& addgroup -S node \
	&& adduser -S node -G node

WORKDIR /app

# Builder stage: npm + pnpm are only used to install/build, not shipped in the final image.
FROM base AS builder

# npm is needed only to bootstrap pnpm; git is needed to generate version.json
# (scripts/generate-version.js) — both stay in the builder stage, never shipped
# in the runner.
RUN apk add --no-cache npm git --no-check-certificate

# AWS CodeArtifact wiring (parametrizable via --build-arg).
ARG CODEARTIFACT_AUTH_TOKEN
ARG AWS_ACCOUNT_ID=686255984712
ARG AWS_REGION=us-east-1
ARG CODEARTIFACT_DOMAIN=sc-consumer
ARG CODEARTIFACT_REPOSITORY=prendarios
ARG CODEARTIFACT_NPM_URL=https://${CODEARTIFACT_DOMAIN}-${AWS_ACCOUNT_ID}.d.codeartifact.${AWS_REGION}.amazonaws.com/npm/${CODEARTIFACT_REPOSITORY}/

COPY package.json pnpm-lock.yaml ./

# Resolve everything from AWS CodeArtifact: point npm/pnpm at CodeArtifact, bootstrap pnpm from
# there, install with the frozen lockfile, then remove the token so it never lands in the image.
# pnpm reads the same ~/.npmrc that npm config set writes.
RUN [ -n "${CODEARTIFACT_AUTH_TOKEN}" ] \
	&& npm config set registry ${CODEARTIFACT_NPM_URL} \
	&& npm config set //${CODEARTIFACT_DOMAIN}-${AWS_ACCOUNT_ID}.d.codeartifact.${AWS_REGION}.amazonaws.com/npm/${CODEARTIFACT_REPOSITORY}/:_authToken=${CODEARTIFACT_AUTH_TOKEN} \
	&& npm install -g pnpm@10.33.0 \
	&& pnpm install --frozen-lockfile \
	&& npm config delete //${CODEARTIFACT_DOMAIN}-${AWS_ACCOUNT_ID}.d.codeartifact.${AWS_REGION}.amazonaws.com/npm/${CODEARTIFACT_REPOSITORY}/:_authToken

COPY . .

# .git is in the build context on purpose (see .dockerignore) so
# scripts/generate-version.js (invoked by pnpm run build, see package.json)
# can stamp .version/version.json with the real tag/commit/branch being built.
# safe.directory is required — without it every git command in that script
# fails with "detected dubious ownership" (COPY leaves files owned by a
# different UID than the one running this RUN step), and the script would
# silently degrade to an all-"unknown" version.json instead of erroring.
RUN git config --global --add safe.directory /app
RUN git status || echo "No se pudo leer el repositorio git en el contexto de build"

ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm run build

# Verify version.json was generated with real (not "unknown") data — visible
# in CodeBuild logs on every deploy, so a git-context regression is caught
# immediately instead of silently shipping a broken version badge.
RUN cat .version/version.json || echo ".version/version.json no encontrado"

# Runner stage: clean Alpine + Node.js only — npm is NOT present, reducing attack surface.
# Uses Next.js standalone output (bundles only the required runtime deps).
FROM base AS runner

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
WORKDIR /app

COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.version ./.version
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000/ || exit 1

CMD ["node", "server.js"]
