import { spawn } from "node:child_process";
import readline from "node:readline";

const binSuffix = process.platform === "win32" ? ".cmd" : "";

const commands = [
  {
    name: "web",
    command: `node_modules/.bin/next${binSuffix}`,
    args: ["dev"],
  },
  {
    name: "worker",
    command: `node_modules/.bin/tsx${binSuffix}`,
    args: ["src/worker/index.ts"],
  },
];

const children = new Set();
let shuttingDown = false;

function prefixStream(name, stream, writer) {
  const lines = readline.createInterface({ input: stream });
  lines.on("line", (line) => writer.write(`[${name}] ${line}\n`));
}

function stopAll(signal = "SIGTERM") {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (!child.killed) child.kill(signal);
  }
}

for (const { name, command, args } of commands) {
  const child = spawn(command, args, {
    cwd: process.cwd(),
    env: process.env,
    stdio: ["inherit", "pipe", "pipe"],
  });

  children.add(child);
  prefixStream(name, child.stdout, process.stdout);
  prefixStream(name, child.stderr, process.stderr);

  child.on("exit", (code, signal) => {
    children.delete(child);

    if (!shuttingDown && code !== 0) {
      console.error(`[${name}] exited with ${signal ?? `code ${code}`}`);
      stopAll();
      process.exitCode = code ?? 1;
    }

    if (children.size === 0) {
      process.exit(process.exitCode ?? 0);
    }
  });
}

process.on("SIGINT", () => stopAll("SIGINT"));
process.on("SIGTERM", () => stopAll("SIGTERM"));
