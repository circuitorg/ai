import path from "node:path";
import { defineConfig } from "astro/config";

// The pages read the registry, templates and editions from disk once. When `bun run data` rewrites
// them, restart the dev server so it serves the new figures instead of the ones it loaded earlier.
const inputs = ["registry", "templates", "editions"].map((name) => path.resolve(import.meta.dirname, "..", name));
const reloadOnData = {
  name: "reload-on-data",
  configureServer(server) {
    let pending;
    server.watcher.add(inputs);
    server.watcher.on("all", (_event, file) => {
      if (!inputs.some((input) => file.startsWith(input))) return;
      clearTimeout(pending);
      pending = setTimeout(() => server.restart(), 300);
    });
  },
};
export default defineConfig({ build: { format: "file" }, server: { port: 4380 }, devToolbar: { enabled: false }, vite: { plugins: [reloadOnData] } });
