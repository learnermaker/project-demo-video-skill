// Start / stop a fresh local app server for recording, from a clean throwaway data folder.
// EDIT `APP` for your project: the same command the README tells a judge to run, and a URL that answers when ready.
import { spawn, spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../", import.meta.url));

export const APP = {
  command: process.execPath, args: ["server/local.ts"], // e.g. "npm", ["run", "demo"] (npm runs through a shell on Windows)
  health: "/health", // any path that returns 2xx once the app is ready ("/" is fine)
  env: (port, dataDir) => ({ PORT: String(port), DATA_DIR: dataDir, LIVE_AGENT: "" }), // fresh data, no paid calls
  startupSeconds: 20,
};

export async function startServer({ port = 8787, dataDir = ".data-video-final" } = {}) {
  const base = `http://localhost:${port}`;
  // a leftover server from an earlier run would answer the health check and be recorded with stale data
  if (await fetch(`${base}${APP.health}`).then(() => true, () => false)) throw new Error(`port ${port} is already in use (an earlier run still alive?); stop it first`);
  rmSync(`${repo}${dataDir}`, { recursive: true, force: true });
  const log = [];
  const shell = process.platform === "win32" && !APP.command.endsWith(".exe"); // npm/npx are .cmd files on Windows
  const child = spawn(APP.command, APP.args, { cwd: repo, shell, detached: process.platform !== "win32", env: { ...process.env, ...APP.env(port, dataDir) }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => log.push(String(d)));
  child.stderr.on("data", (d) => log.push(String(d)));
  let exited = null;
  child.on("exit", (code) => { exited = code; });
  // kill the whole tree: through npm or a shell, child.kill() would leave the real server holding the port
  const kill = () => {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else try { process.kill(-child.pid); } catch { /* already gone */ } // its own process group (detached)
  };
  for (let i = 0; ; i++) {
    try { if ((await fetch(`${base}${APP.health}`)).ok) break; } catch { /* not up yet */ }
    if (exited !== null || i * 0.25 > APP.startupSeconds) {
      kill();
      throw new Error(`server did not start (exit ${exited}):\n${log.join("").slice(-2000)}`);
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return {
    base,
    log: () => log.join(""),
    async stop() {
      kill();
      await new Promise((r) => setTimeout(r, 500));
      rmSync(`${repo}${dataDir}`, { recursive: true, force: true });
    },
  };
}
