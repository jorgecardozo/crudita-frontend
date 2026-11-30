import path from "node:path";
import { defineConfig } from "vitest/config";

/**
 * Vitest config — Node environment by default (we test server-side modules:
 * route handlers, the middleware, the auth service, the api client). Per-test
 * files can opt into // @vitest-environment happy-dom if they need DOM APIs.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    globals: false,
    // The auth.service tests use vi.useFakeTimers() to fast-forward the retry
    // backoff; restoring real timers between tests prevents leaks.
    restoreMocks: true,
    clearMocks: true,
    coverage: {
      provider: "v8",
      reportsDirectory: "coverage",
      reporter: ["text", "lcov", "cobertura"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.{test,spec}.{ts,tsx}"],
    },
  },
});