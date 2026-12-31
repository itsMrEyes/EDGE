#!/usr/bin/env node
import { spawn } from "node:child_process";
import { access, rm } from "node:fs/promises";
import { constants } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const viteEntry = join(root, "node_modules", "vite", "bin", "vite.js");
const outputDir = join(root, ".output");
const env = {
  ...process.env,
  EDGE_DESKTOP_BUILD: "1",
  VITE_AUTH_ENABLED: "false",
  // The desktop app must never accidentally bind to a developer's remote DB.
};
delete env.DATABASE_URL;

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env,
      stdio: "inherit",
      ...options,
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} failed (${signal ?? code ?? "unknown"})`));
    });
  });
}

try {
  await rm(outputDir, { recursive: true, force: true });
  await run(process.execPath, [viteEntry, "build"]);
  await access(join(outputDir, "server", "index.mjs"), constants.R_OK);
  await access(join(outputDir, "public"), constants.R_OK);
  console.log("[EDGE desktop] Standalone server build is ready in .output/");
} catch (error) {
  console.error("[EDGE desktop] Build failed:", error?.message ?? error);
  process.exitCode = 1;
}
