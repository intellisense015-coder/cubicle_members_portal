import { existsSync, rmSync } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const devDir = ".next-dev";
if (existsSync(devDir)) rmSync(devDir, { recursive: true, force: true });

const nextCli = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const child = spawn(process.execPath, [nextCli, "dev", ...process.argv.slice(2)], {
  env: { ...process.env, NEXT_DIST_DIR: devDir },
  stdio: "inherit",
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});
