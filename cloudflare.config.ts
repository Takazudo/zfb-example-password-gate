import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig(({ mode }) => ({
  worker: {
    name: "zfb-example-password-gate",
    entrypoint,
    compatibilityDate: "2026-05-01",
    compatibilityFlags: ["nodejs_compat"],
    workersDev: true,
    previewUrls: true,
    env: {
      ASSETS: bindings.assets(),
      ...(mode === "production" ? { SITE_PASSWORD: bindings.secret() } : {}),
    },
    assets: { runWorkerFirst: true },
    // Cloudflare dashboard owns custom-domain aliases.
  },
}));
