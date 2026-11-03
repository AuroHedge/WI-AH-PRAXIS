/**
 * Dev launcher: Vite for the SPA and the API server side by side.
 * WEB_CONCURRENCY is not used — just two child processes that die together.
 */
import { spawn } from "node:child_process";

const children = [];

function run(name, command, args) {
  const child = spawn(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env,
  });

  child.on("exit", (code) => {
    if (code !== 0) {
      console.error(`[${name}] exited with ${code}`);
    }

    shutdown(code ?? 0);
  });

  children.push(child);

  return child;
}

let closing = false;

function shutdown(code = 0) {
  if (closing) return;

  closing = true;

  for (const child of children) {
    if (!child.killed) child.kill();
  }

  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

run("api", process.execPath, ["--env-file-if-exists=.env", "server/index.js"]);
run("web", process.execPath, [
  "node_modules/vite/bin/vite.js",
]);
