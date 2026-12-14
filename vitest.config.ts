import { defineConfig } from "vitest/config";

// The existing unit contract exercises the Worker in Node with synthetic
// bindings. Keep it separate from Vite's production Worker environment.
export default defineConfig({ test: { environment: "node" } });
