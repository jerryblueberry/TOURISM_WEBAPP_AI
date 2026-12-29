import sharp from 'sharp';
import path from 'path';
import { createHash } from 'crypto';
import { getBoss, QUEUES } from './boss.js';
import { getStorage } from '../media/storage.js';
import { prisma } from '../../lib/prisma.js';
import { assertPixelBudget } from '../media/uploadSafety.js';
import { sendEmail } from '../email/mailer.js';
import { bumpStorageUsed } from '../../lib/entitlements.js';
import { ingestKnowledge } from '../chatbot/ingest.js';
import { emailUnseenReplies } from '../chatbot/team/teamChat.js';
import { knowledgeOutdated } from '../chatbot/ingest/pipeline.js';

const WIDTHS = [480, 768, 1280, 1920];

async function processImageJob({ mediaId }) {
  const asset = await prisma.mediaAsset.findFirst({ where: { id: mediaId } });
  if (!asset?.path) return;

  await prisma.mediaAsset.update({
    where: { id: mediaId },
    data: { status: 'PROCESSING' },
  });

  try {
    const storage = getStorage();
    const original = await storage.get(asset.path);
    const image = sharp(original, { failOn: 'none' }).rotate();
    const meta = await image.metadata();
    assertPixelBudget(meta.width, meta.height);

    const baseDir = path.posix.dirname(asset.path);
    const stem = path.posix.basename(asset.path, path.posix.extname(asset.path));
    const variants = {};

    for (const w of WIDTHS) {
      if (meta.width && meta.width < w) continue;
      const webpBuf = await sharp(original)
        .rotate()
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      const rel = `${baseDir}/${stem}-w${w}.webp`;
      await storage.put(rel, webpBuf);
      variants[String(w)] = storage.publicUrl(rel);
    }

    // Primary display webp
    const primaryBuf = await sharp(original)
      .rotate()
      .resize({ width: Math.min(meta.width || 1920, 1920), withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    const primaryRel = `${baseDir}/${stem}.webp`;
    const put = await storage.put(primaryRel, primaryBuf);

    const checksum = createHash('sha256').update(original).digest('hex');
    const tiny = await sharp(original).resize(16).webp({ quality: 20 }).toBuffer();
    const blurHash = `data:image/webp;base64,${tiny.toString('base64')}`;

    const bytesDelta = (put ? primaryBuf.length : 0) - (asset.size || 0);

    await prisma.mediaAsset.update({
      where: { id: mediaId },
      data: {
        status: 'READY',
        path: primaryRel,
        url: put.url,
        width: meta.width || null,
        height: meta.height || null,
        mimeType: 'image/webp',
        size: primaryBuf.length,
        checksum,
        variants,
        blurHash,
      },
    });
    if (bytesDelta > 0) {
      await bumpStorageUsed(bytesDelta);
    }
  } catch (err) {
    console.error('[process-image]', err);
    await prisma.mediaAsset.update({
      where: { id: mediaId },
      data: { status: 'FAILED' },
    });
    throw err;
  }
}

async function sendEmailJob(data) {
  await sendEmail(data);
}

/** Publish SCHEDULED content whose publishedAt <= now */
async function publishScheduled() {
  const now = new Date();
  const models = ['trek', 'page', 'blog']; // tours have no publish date
  for (const model of models) {
    if (!prisma[model]) continue;
    const updated = await prisma[model].updateMany({
      where: {
        status: 'SCHEDULED',
        publishedAt: { lte: now },
      },
      data: { status: 'PUBLISHED' },
    });
    if (updated.count) {
      console.log(`[jobs] published ${updated.count} scheduled ${model}(s)`);
    }
  }
}

export async function startWorkers() {
  const boss = await getBoss();

  await boss.work(QUEUES.PROCESS_IMAGE, { teamConcurrency: 2 }, async ([job]) => {
    await processImageJob(job.data);
  });

  await boss.work(QUEUES.SEND_EMAIL, { teamConcurrency: 3 }, async ([job]) => {
    await sendEmailJob(job.data);
  });

  await boss.work(QUEUES.CHAT_REPLY_EMAIL, async ([job]) => {
    await emailUnseenReplies(job.data);
  });

  await boss.work(QUEUES.CHATBOT_INGEST, { teamConcurrency: 1 }, async ([job]) => {
    const { full, entityTypes, onlyIfOutdated } = job.data || {};
    // Several restarts can each ask for this; the first one does the work.
    if (onlyIfOutdated && !(await knowledgeOutdated())) return;
    const result = await ingestKnowledge({
      full: Boolean(full),
      entityTypes: entityTypes || undefined,
    });
    console.log('[jobs] chatbot ingest', result);
  });
  // Nightly refresh so the assistant never drifts far from the website (edits are also picked up on demand
  // from Admin > Chatbot).
  await boss.schedule(QUEUES.CHATBOT_INGEST, '0 3 * * *', { entityTypes: null }, { tz: 'Asia/Kathmandu' }).catch(() => {});

  // After a release that changes what the assistant reads: read everything once, when the new website is up.
  if (await knowledgeOutdated().catch(() => false)) {
    await boss.send(QUEUES.CHATBOT_INGEST, { onlyIfOutdated: true }, { startAfter: 180 }).catch(() => {});
  }

  // Schedule every 5 minutes
  await boss.schedule(QUEUES.PUBLISH_SCHEDULED, '*/5 * * * *', null, {
    tz: 'UTC',
  }).catch(() => {});
  await boss.work(QUEUES.PUBLISH_SCHEDULED, async () => {
    await publishScheduled();
  });

  console.log('[jobs] workers started');
  return boss;
}
