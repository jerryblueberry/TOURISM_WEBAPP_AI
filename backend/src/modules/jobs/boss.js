import PgBossModule from 'pg-boss';
import { env } from '../../config/env.js';

const PgBoss = PgBossModule?.default || PgBossModule;

let boss;

export async function getBoss() {
  if (boss) return boss;
  boss = new PgBoss({
    connectionString: env.databaseUrl,
    retryLimit: 3,
    retryDelay: 5,
    archiveCompletedAfterSeconds: 60 * 60 * 24,
  });
  boss.on('error', (err) => console.error('[pg-boss]', err));
  await boss.start();
  return boss;
}

export const QUEUES = {
  PROCESS_IMAGE: 'media.process-image',
  SEND_EMAIL: 'email.send',
  CHATBOT_INGEST: 'chatbot.ingest',
};

export async function enqueue(queue, data, options = {}) {
  const b = await getBoss();
  return b.send(queue, data, options);
}
