# AGENTS.md

Context file for AI agents and developers working on *Crudita Frontend* (Santander Consumer).
Conventions here override generic best-practices.

## Tech Stack

- *Next.js 16* with the *App Router* (src/app). There is *no pages/ directory* and
  no BFF layer — do NOT introduce pages/api.
- *React 19* + *TypeScript 5* (strict: true)
- *TailwindCSS 4, **Radix UI, **shadcn* components
- *Biome* for lint/format (pnpm lint, pnpm format)
- *Vitest* for tests (pnpm test) — specs live next to sources as *.spec.ts or *.test.ts
- *pnpm* as package manager; *Docker* (Next standalone output) for deployment

## Backend access

The frontend calls the backend directly from server-side code (Server Actions, Server
Components, _services/) through a single HTTP client: src/lib/api-client.ts
(apiClient, apiClientWithHeaders, apiClientMultipart). There is no client→BFF→backend
two-layer split like Lupita. Auth is a JWT read from the auth-token httpOnly cookie
(src/lib/auth.ts), attached as a Bearer token.

## Runtime configuration (AWS AppConfig)

Configuration is resolved at runtime by src/lib/config.ts via getConfig(). It reads from
*AWS AppConfig* (through the AppConfig Agent sidecar over HTTP, same pattern as Lupita) and
falls back to environment variables.

*Resolution priority (every field):* process.env → AppConfig → default.

*Two modes:*

- *Local:* if DOCKER_URL is unset, getConfig() skips the fetch entirely and reads
  everything from process.env (see .env.example). No agent required.
- *Deployed:* with DOCKER_URL set, getConfig() fetches the AppConfig profiles from
  the agent and merges them under the env vars. No secrets need to be baked into the image.

The resolved config is cached in-process with a short TTL (APPCONFIG_TTL_MS, default 60s) to
avoid hitting the agent on every apiClient call. getConfig() never throws — on agent failure
it falls back to env vars and defaults.

### AppConfig profiles

Fetched from:
${DOCKER_URL}/applications/${APPLICATION_NAME}/environments/${ENVIRONMENT}/configurations/<profile>

DevOps values: DOCKER_URL=http://localhost:2772, APPLICATION_NAME=Crudita-cdk, ENVIRONMENT=dev.

- FrontConfiguration → apiKey, applicationCode, unifiedLoginUrl, clientId, application, redirectUri
- FrontConfigurationBFF → api (backend base URL), lupitaApi (LUPITA API base URL, token exchange), debug
- FrontFeatureFlags → { [flag]: { enabled: boolean } }

Profile identifiers are centralized as constants at the top of src/lib/config.ts.

### Env var reference

| Var | Purpose |
|-----|---------|
| BACKEND_API_URL | Backend base URL (overrides FrontConfigurationBFF.api) |
| BACKEND_API_KEY | X-Api-Key value (overrides FrontConfiguration.apiKey) |
| LUPITA_API_URL | Lupita API base URL (overrides FrontConfigurationBFF.lupitaApi; token exchange, LUP-1843) |
| UNIFIED_LOGIN_URL | Unified Login sign-in portal base URL (browser redirect target; only non-Crudita value, hence the prefix) |
| CLIENT_ID | Crudita's OAuth client_id presented to the Unified Login portal |
| APPLICATION | Crudita's application query param sent to the portal (default CRUDITA) |
| REDIRECT_URI | Crudita's redirect_uri the portal returns to with the ?code (stored un-encoded) |
| BACKEND_APPLICATION_CODE | Application code sent to LUPITA's token exchange (falls back to APPLICATION/application if unset) |
| DOCKER_URL | AppConfig Agent sidecar URL (e.g. http://localhost:2772). Unset = local mode |
| APPLICATION_NAME / ENVIRONMENT | AppConfig application (Crudita-cdk) + environment (dev) |
| APPCONFIG_TTL_MS | Config cache TTL in ms (default 60000) |
| ENABLE_DEV_BYPASS | Optional feature-flag override |
| BACKEND_SERVICE_TOKEN | Dev-only JWT bypass (see src/proxy.ts) |
| CLOUDWATCH_LOG_GROUP | CloudWatch Logs group EVERY log line is forwarded to, server and browser alike (LUP-2133). Unset in local dev — falls back to console.log (see src/lib/cloudwatch-logs.ts) |

> src/proxy.ts runs on the Node.js runtime (the default for Proxy files since Next.js 16 — the
> runtime config option is not available there) and intentionally does NOT use AppConfig — it
> only reads BACKEND_SERVICE_TOKEN / NODE_ENV / ENABLE_DEV_BYPASS for the dev bypass.

## Logging

**There is exactly one way to log anything in this project: `logger.debug/info/warn/error(event,
data?)` from src/lib/logger.ts. Never call console.* directly, anywhere — not in Server
Actions, Server Components, Route Handlers, proxy.ts, or "use client" components.**

### Signature — structured only, no free text

ts
logger.info(event: string, data?: Record<string, unknown>): void


- event (required) — a short, UPPER_SNAKE_CASE machine-readable identifier, e.g.
  "API_RESPONSE_ERROR", "AUTH_SIGN_OUT". This is what QA filters on in CloudWatch
  Logs Insights (filter event = "API_RESPONSE_ERROR") — pick names that read like an enum, not
  a sentence.
- data (optional) — a flat-ish object of structured context ({ method, endpoint, status },
  { supervisorId }, etc.). Pass Error values directly ({ error }) — logger.ts serializes
  them properly (name/message/stack); do NOT pre-stringify them.
- logger.debug(...) → gated behind the runtime debug flag. info/warn/error → always emit.

There is no free-text-only logging (logger.info("some sentence") is NOT the pattern — always
give it an event name, even if data is omitted).

### Wire format — one unprefixed JSON line, everywhere

Every call produces exactly one CloudWatch log line, always shaped the same way:

json
{ "...data fields", "level": "ERROR", "event": "API_RESPONSE_ERROR", "source": "server", "timestamp": "2026-09-18T15:00:00.000Z" }


level/event/source/timestamp are always present and always win over a same-named key in
data. The line is *unprefixed JSON* on purpose (no `[INFO] ` prefix, no free text before the
{) — that's what lets CloudWatch Logs Insights auto-discover fields (`fields event, status,
endpoint`) instead of QA needing to write a parse expression by hand.

Two conventional event families:

- *API request/response* (api-client.ts, LUP-2133) — API_RESPONSE_SUCCESS /
  API_RESPONSE_ERROR / API_REQUEST_FAILED, with `{ method, endpoint, status, durationMs,
  traceId, correlationId, payload, response }. `payload/response are masked for known
  sensitive keys (password, token, secret, authorization, etc.) and truncated — never log
  Authorization, X-Api-Key, or raw tokens.
  - correlationId is read from an optional X-Correlation-Id request header (via
    next/headers) and is normally absent. It exists for QA: since this is a Server Components
    app, the browser's Network tab only ever shows Next.js's own internal RSC navigation
    requests (/officers?_rsc=...), never the real backend endpoint — those calls happen
    server-side and never reach the browser. A Cypress test can use cy.intercept() to tag
    every request it triggers with X-Correlation-Id: <id>; every apiClient call made while
    serving that request (including an entire N+1 fan-out — one page load, one correlationId
    shared by every call within it) carries the same value, so the test can later query
    CloudWatch for that exact correlationId and get back every backend call tied to that one
    user action.
  - Same-(method, endpoint, traceId) responses within 60s are deduped (only the first is
    logged) — Next.js's Data Cache can legitimately serve one logical request's response twice
    (e.g. once for a <Link> prefetch, once for the real navigation) without a second network
    round-trip; the replay carries the backend's original traceId, so it's how a cache replay
    is told apart from a genuinely new call.
- *Business/UI events* (anywhere else — components, services, proxy.ts) — one event per
  meaningful action, e.g. AUTH_SIGN_OUT, SUPERVISOR_MANAGERS_FETCH_FAILED,
  AUTH_TOKEN_EXCHANGE_SUCCESS. Prefix event names with the module/component they came from
  (AUTH_*, PROXY_*, CONFIG_*, NAVBAR_*) so they group naturally when scanned in
  CloudWatch.

### Transport — two paths, not one (LUP-2133)

logger is the same object everywhere — Server Actions, Server Components, Route Handlers,
proxy.ts, and client components all call it identically (logger.info(event, data)). Under
the hood there are two different transports depending on where the call happens, both ending up
at lib/cloudwatch-logs.ts (PutLogEvents, into CLOUDWATCH_LOG_GROUP). We do *not* rely on
console.* + the ECS awslogs driver for anything — every log line reaches CloudWatch directly.

- *Server-side calls* (typeof window === "undefined") call putLogEvent **directly,
  in-process** — no network hop. logger.ts reaches cloudwatch-logs.ts through a
  runtime-only import() (never a static import — see below for why), resolved once and
  cached for subsequent calls (getCloudwatchLogs()).
- *Browser calls* ship their envelope via fetch("/api/client-logs") (relative — resolves
  against the page origin), since the browser has no AWS credentials and can't load the SDK.
  app/api/client-logs/route.ts (runtime = "nodejs" explicitly) receives it and forwards to
  putLogEvent. A small in-module queue caps concurrent outgoing requests at 5.

Why logger.ts still can't statically import cloudwatch-logs.ts: this module is shared with
client components, which can never bundle @aws-sdk/client-cloudwatch-logs (it needs Node-only
APIs) — bundling it into the browser build would break it. The server-side import() is
reached only from the typeof window === "undefined" branch, which never executes in the
browser, so the SDK never ends up in the client bundle (verified by grepping .next/static/
after a build for PutLogEventsCommand/CloudWatchLogsClient — must come back empty).

*Why server-side calls don't hairpin through the HTTP endpoint* (they used to): a prior
version had every environment — including the server — ship its envelope via fetch to this
same container's own POST /api/client-logs, over loopback (http://127.0.0.1:$PORT), for a
single uniform code path. That reliably failed with ECONNREFUSED in the deployed environment:
this container's Next.js server binds only to the platform-assigned hostname (confirmed via the
startup banner showing ip-...ec2.internal instead of localhost, and by reading
.next/standalone/server.js's process.env.HOSTNAME handling), never to 127.0.0.1 —
regardless of load, and regardless of forcing HOSTNAME=0.0.0.0 via a Dockerfile ENV
(confirmed insufficient across three separate deploys; the platform's own env injection wins
over a plain image-level default for this specific variable). Rather than chase that at the
infra layer (a CMD-level override was tried and confirmed to work, but was reverted — out of
scope for this ticket, since it has no other observable effect today: the Dockerfile's own
HEALTHCHECK, the only other thing that would benefit, isn't even wired up at the ECS level,
healthStatus reads UNKNOWN regardless), logger.ts sidesteps the problem in code instead —
server-side logs never touch the loopback at all, so they don't depend on that binding.

Every call remains fire-and-forget from the caller's perspective — logger.info(...) never
throws and is never awaited — logging must never block or fail the request being logged.

api-client.ts also calls logger.setDebug(config.debug) per request, so the debug value in
the FrontConfigurationBFF AppConfig profile (or DEBUG env var) turns verbose logs on/off in a
deployed environment without a redeploy.

## Local dev on Windows (Turbopack nul crash — LUP-2135)

pnpm dev runs next dev, which uses *Turbopack* by default in Next.js 16. On Windows,
Turbopack's PostCSS/Tailwind v4 pipeline can hit a known upstream bug where it attempts to read
the reserved device name nul as a file path, crashing with a FATAL panic (os error 1) and
leaving a stray empty nul file in the project directory. Tracked upstream at
[vercel/next.js#90860](https://github.com/vercel/next.js/issues/90860); still reported in several
open discussions on newer Turbopack builds, so it is not reliably fixed.

This is *intermittent and environment-sensitive* (Windows locale, antivirus, transient .next
cache state) — it has happened on this repo before but does not reproduce consistently, so dev
keeps Turbopack as the default (faster HMR). If pnpm dev panics with a nul/os error 1 stack
trace mentioning globals.css or PostCssTransformedAsset, use the webpack fallback instead:

bash
pnpm dev:webpack   # next dev --webpack — same dev server, without Turbopack


If you hit the crash, delete the stray nul file it leaves behind (Windows treats it as a
reserved device name, so File Explorer often can't delete it — del nul or Remove-Item nul from
a terminal works) and clear .next/ before retrying.

*Follow-up:* revisit whether upstream fixed the issue on the next Next.js/Turbopack upgrade; if
so, this section and the dev:webpack script can be removed.

## Strings — no hardcoded UI text

Never hardcode user-facing string literals (labels, headers, empty states, button
text, badges) inline in components. If a value is worth naming, put it in a
constant in the corresponding constants file (src/lib/ui-labels.ts for shared
UI labels, or a colocated *.constants.ts module like
src/lib/services/user-grpc.constants.ts) and import it. Plain technical values
(endpoint strings already typed, attribute names) are fine inline.

## Testing

- Run all tests: pnpm test (Vitest, vitest run). Watch mode: pnpm test:watch.
- Specs are colocated next to the source they test. Both *.spec.ts (e.g.
  src/lib/config.spec.ts) and *.test.ts/*.test.tsx (e.g.
  src/lib/api-client.test.ts) are accepted — vitest.config.ts's
  include glob matches both. .test.ts(x) is the more common suffix for
  newer files; either is fine, prefer matching whatever sibling files in
  the same directory already use.
- Mock getConfig() when testing code that calls the backend.

## Import ordering

Imports are grouped in blocks separated by a blank line, each block headed by a
category comment (same convention as Lupita / Unified Login). Order:

1. // Libraries — external npm packages (react, next/*, zod, aws-*, ...)
2. // Components — React components, local and @/components/*
3. // Hooks — custom hooks
4. // Store — state/context (when it exists)
5. // Libs (or // Utils) — internal modules: @/lib/*, _services/*,
   actions, relative service/util imports
6. // Types — import type declarations, always last
7. // Assets — styles, images, static files (last when present)

Omit a block when the file has no imports for it. Within a block, Biome's
organizeImports keeps alphabetical order by module path — run pnpm lint
(biome check --write) after editing imports instead of hand-sorting.

Example:

ts
// Libraries
import { redirect } from "next/navigation";

// Components
import { Navbar } from "@/components/shared/navbar";

// Libs
import { getAuthToken } from "@/lib/auth/session";
import { ROUTES } from "@/lib/routes";

// Types
import type { UserGrpcDto } from "@/lib/types";


## Verification before shipping

pnpm test · pnpm lint · pnpm build

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
