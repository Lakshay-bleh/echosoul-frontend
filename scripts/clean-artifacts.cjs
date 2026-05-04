/**
 * Removes Next / tooling caches so webpack chunk graphs (e.g. ./548.js) cannot reference deleted files.
 * Used by run-dev.cjs and npm "clean" / "build" — retries on Windows EBUSY/EPERM from AV or file locks.
 */
const fs = require("fs");
const path = require("path");

const RELS = [".next", "node_modules/.cache", ".turbo"];

function sleepSync(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    /* spin — short waits only */
  }
}

function rmWithRetries(absPath, label) {
  const max = 14;
  for (let i = 0; i < max; i++) {
    try {
      if (!fs.existsSync(absPath)) return;
      fs.rmSync(absPath, { recursive: true, force: true });
      if (!fs.existsSync(absPath)) return;
    } catch (e) {
      const code = e && e.code;
      if (code === "EBUSY" || code === "EPERM" || code === "ENOTEMPTY" || code === "EACCES") {
        sleepSync(180 + i * 40);
        continue;
      }
      throw e;
    }
    sleepSync(120);
  }
  if (fs.existsSync(absPath)) {
    console.warn(
      `[clean-artifacts] Could not remove ${label} after ${max} tries. Close editors/terminals using this repo (and pause AV scan on .next), then retry.`,
    );
  }
}

function cleanArtifacts(root) {
  for (const rel of RELS) {
    rmWithRetries(path.join(root, rel), rel);
  }
}

module.exports = { cleanArtifacts, RELS };
