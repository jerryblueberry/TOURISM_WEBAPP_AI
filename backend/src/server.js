import { createApp } from './app.js';
import { env } from './config/env.js';
import { startWorkers } from './modules/jobs/workers.js';

const app = createApp();
let server;
let boss;
let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[api] ${signal} — shutting down…`);
  try {
    if (boss?.stop) await boss.stop({ graceful: false, timeout: 2000 }).catch(() => {});
  } catch {
    /* ignore */
  }
  await new Promise((resolve) => {
    if (!server) return resolve();
    server.close(() => resolve());
    setTimeout(resolve, 2500);
  });
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('uncaughtException', (err) => {
  console.error('[api] uncaughtException:', err);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('[api] unhandledRejection:', err);
});

server = app.listen(env.port, async () => {
  console.log(`API listening on http://localhost:${env.port}`);
  console.log(`Uploads dir: ${env.uploadDir}`);
  console.log('Single-company API mode');
  try {
    boss = await startWorkers();
  } catch (err) {
    console.warn('[jobs] workers failed to start (API still up):', err.message);
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `[api] Port ${env.port} is already in use.\n` +
        `  Another API process is still running (often from a previous npm run dev).\n` +
        `  Fix: stop that terminal, or run: lsof -ti:${env.port} | xargs kill\n` +
        `  Then start again with: npm run dev`
    );
    process.exit(1);
  }
  console.error('[api] listen error:', err);
  process.exit(1);
});
