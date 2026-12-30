import { createServer, isRunnableDevEnvironment, type Plugin } from "vite";

const ROOT = new URL("..", import.meta.url).pathname;

/** Runs our TypeScript inside the build. Files that are imported twice run once, so share one runner where you can. */
export async function startRunner(plugins: Plugin[] = []) {
  const server = await createServer({
    configFile: false, root: ROOT, appType: "custom", logLevel: "error", mode: "production",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
    plugins, resolve: { alias: { "@": `${ROOT}src` } },
  });
  const { ssr } = server.environments;
  if (!isRunnableDevEnvironment(ssr)) throw new Error("Vite can't run our code in this process.");
  const { runner } = ssr;
  // The runner turns them on, and then Node reads the source map of each file again whenever the file runs.
  process.setSourceMapsEnabled(false);
  return { runner, close: () => server.close() };
}
