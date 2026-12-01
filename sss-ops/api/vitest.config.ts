import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["test/**/*.test.ts"], env: { JWT_SECRET: "test-secret-test-secret-test-secret", JWT_REFRESH_SECRET: "test-refresh-test-refresh-test-refresh", ENCRYPTION_KEY: "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=", DATABASE_URL: "postgresql://x:x@localhost:5432/x" } } });
