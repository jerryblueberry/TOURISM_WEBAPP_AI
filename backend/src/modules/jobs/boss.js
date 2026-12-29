import PgBossModule from 'pg-boss';
import { env } from '../../config/env.js';

const PgBoss = PgBossModule?.default || PgBossModule;

export const QUEUES = {
  PROCESS_IMAGE: 'media.process-image',
  SEND_EMAIL: 'email.send',
  CHATBOT_INGEST: 'chatbot.ingest',
  CHAT_REPLY_EMAIL: 'chat.reply-email',
  PUBLISH_SCHEDULED: 'content.publish-scheduled',
};

let starting;

async function start() {
  const boss = new PgBoss({
    connectionString: env.databaseUrl,
    retryLimit: 3,
    retryDelay: 5,
    archiveCompletedAfterSeconds: 60 * 60 * 24,
  });
  boss.on('error', (err) => console.error('[pg-boss]', err));
  await boss.start();
  // pg-boss drops jobs for a queue that does not exist, without an error. Creating one that exists does nothing.
  for (const name of Object.values(QUEUES)) await boss.createQueue(name);
  return boss;
}

export function getBoss() {
  starting ||= start().catch((err) => {
    starting = undefined;
    throw err;
  });
  return starting;
}

export async function enqueue(queue, data, options = {}) {
  const b = await getBoss();
  return b.send(queue, data, options);
}
