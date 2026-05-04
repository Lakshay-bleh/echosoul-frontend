/**
 * Reliable local Next dev: free the dev port (default 3001, override with PORT=...), fully remove `.next` and caches (with Windows retries),
 * then `next dev`. Prevents `Cannot find module './NNN.js'` from stale or mixed webpack/Turbopack output.
 *
 * Do not run `next dev` / `next dev --turbo` directly on this repo — that skips the clean and the
 * bug can recur when switching engines or after a crashed build.
 */
const { spawn, spawnSync } = require("child_process");
const path = require("path");
const { cleanArtifacts } = require("./clean-artifacts.cjs");

const root = path.join(__dirname, "..");
const PORT = Number(process.env.PORT || 3001);
const useTurbo = process.argv.includes("--turbo");

function freePort(port) {
  if (process.platform === "win32") {
    try {
      const r = spawnSync(
        "powershell",
        [
          "-NoProfile",
          "-Command",
          `(Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue).OwningProcess | Select-Object -Unique`,
        ],
        { encoding: "utf8" },
      );
      const out = (r.stdout || "").trim();
      if (!out) return;
      const pids = [
        ...new Set(out.split(/[\s,]+/).filter((s) => /^\d+$/.test(s))),
      ];
      for (const pid of pids) {
        spawnSync("taskkill", ["/PID", pid, "/F"], { stdio: "ignore" });
      }
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    const { execSync } = require("child_process");
    execSync(`fuser -k ${port}/tcp`, { stdio: "ignore" });
  } catch {
    try {
      const { execSync } = require("child_process");
      const out = execSync(`lsof -ti:${port}`, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      });
      const pids = out.trim().split(/\n/).filter(Boolean);
      for (const pid of pids) {
        try {
          process.kill(Number(pid), "SIGKILL");
        } catch {
          /* ignore */
        }
      }
    } catch {
      /* ignore */
    }
  }
}

freePort(PORT);
cleanArtifacts(root);

if (useTurbo) {
  console.warn(
    "[run-dev] Using Turbopack (--turbo). If you see missing chunk errors, stop the server and run `npm run dev` (webpack) instead — mixing engines without a clean causes bad manifests.",
  );
}

const nextCli = path.join(root, "node_modules", "next", "dist", "bin", "next");
const args = [nextCli, "dev", "-p", String(PORT)];
if (useTurbo) args.push("--turbo");

const child = spawn(process.execPath, args, {
  cwd: root,
  stdio: "inherit",
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
