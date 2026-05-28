const { spawn } = require("child_process");
const fs = require("fs");
const net = require("net");
const path = require("path");

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx < 0) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

async function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.on("error", () => resolve(false));
    server.listen({ port, host: "127.0.0.1", exclusive: true }, () => {
      server.close(() => resolve(true));
    });
  });
}

async function pickPort(preferred, max = preferred + 99) {
  for (let p = preferred; p <= max; p += 1) {
    if (await isPortFree(p)) {
      if (p !== preferred) console.log(`[start] 端口 ${preferred} 已占用，改用 ${p}`);
      return p;
    }
  }
  throw new Error(`无可用端口 (${preferred}-${max})`);
}

async function main() {
  loadDotEnv(path.join(__dirname, "..", ".env"));
  loadDotEnv(path.join(__dirname, "..", ".env.local"));
  const preferred = Number.parseInt(process.env.PORT || "3000", 10);
  const port = await pickPort(preferred);
  const cmd = process.platform === "win32" ? "npx.cmd" : "npx";
  const child = spawn(cmd, ["next", "start", "-p", String(port), "-H", "127.0.0.1"], {
    stdio: "inherit",
    env: { ...process.env, PORT: String(port) },
  });
  child.on("exit", (code, signal) => {
    if (signal) process.kill(process.pid, signal);
    process.exit(code ?? 0);
  });
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
