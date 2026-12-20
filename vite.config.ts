import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, lazyPlugins } from "vite-plus";

// ZFB builds the site first. Only the staged public files enter Vite's
// client environment; private Worker modules enter its server graph.
export default defineConfig({
  fmt: {},
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
  publicDir: ".cloudflare/zfb-public",
  plugins: lazyPlugins(() => [cloudflare({ inspectorPort: process.env.CI ? false : undefined })]),
});
