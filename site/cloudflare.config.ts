import { defineConfig } from "cf/config";

// Assets-only Worker: `npm run build` fills ./dist and `cf deploy ./dist` publishes it.
export default defineConfig({
  worker: {
    name: "agent-awake-site",
    compatibilityDate: "2026-11-25",
    workersDev: false,
    previewUrls: false,
    domains: ["agentawake.hamardikan.com"],
    assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "404-page" },
  },
});
