/**
 * Production `next start` guard: refuse to boot if `.next` looks incomplete (avoids opaque 500s
 * like `Cannot find module './548.js'` after a crashed or partial `next build`).
 */
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const root = path.join(__dirname, "..");
const required = [".next/BUILD_ID", ".next/server/webpack-runtime.js"];

for (const rel of required) {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) {
    console.error(
      `[run-start] Missing ${rel} — output is incomplete. Run from ai-web:\n  npm run build\nThen:\n  npm run start`,
    );
    process.exit(1);
  }
}

const nextCli = path.join(root, "node_modules", "next", "dist", "bin", "next");
const startPort = process.env.PORT || "3001";
const child = spawn(process.execPath, [nextCli, "start", "-p", String(startPort)], {
  cwd: root,
  stdio: "inherit",
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
