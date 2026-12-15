import { defineConfig } from "wxt";

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "Leetcode-Sync",
    permissions: ["storage", "activeTab"],
    host_permissions: ["https://api.github.com/*"],
  },
});
