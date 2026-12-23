#!/usr/bin/env node
/**
 * Safe local API bootstrap for `npm run dev`.
 * Clears stale listeners on our port, then starts `node --watch`.
 */
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '..');
const require = createRequire(path.join(backendRoot, 'package.json'));

try {
  require('dotenv').config({ path: path.join(backendRoot, '.env') });
} catch {
  /* optional */
}

const port = String(process.env.PORT || 4000);

function sleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function pidsOnPort(p) {
  try {
    const out = execSync(`lsof -tiTCP:${p} -sTCP:LISTEN`, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (!out) return [];
    return out
      .split(/\n+/)
      .map((x) => Number(x))
      .filter(Boolean);
  } catch {
    return [];
  }
}

function cmdLine(pid) {
  try {
    return execSync(`ps -p ${pid} -o command=`, { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

function freePort() {
  const pids = pidsOnPort(port);
  if (!pids.length) return;

  for (const pid of pids) {
    if (pid === process.pid) continue;
    const cmd = cmdLine(pid);
    const ours =
      cmd.includes('src/server.js') ||
      (cmd.includes('node') && cmd.includes('Tourism_WebApp'));
    if (!ours) {
      console.error(`[dev-api] Port ${port} held by pid ${pid}: ${cmd || '(unknown)'}`);
      console.error('[dev-api] Stop that process manually, or set PORT to something else.');
      process.exit(1);
    }
    console.log(`[dev-api] Stopping stale API on :${port} (pid ${pid})`);
    try {
      process.kill(pid, 'SIGTERM');
    } catch {
      /* already gone */
    }
  }

  for (let i = 0; i < 25; i += 1) {
    if (!pidsOnPort(port).length) return;
    sleep(100);
  }

  for (const pid of pidsOnPort(port)) {
    console.log(`[dev-api] Force-stopping pid ${pid}`);
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      /* ignore */
    }
  }
}

freePort();

const child = spawn(process.execPath, ['--watch', 'src/server.js'], {
  cwd: backendRoot,
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    try {
      child.kill(sig);
    } catch {
      /* ignore */
    }
  });
}
