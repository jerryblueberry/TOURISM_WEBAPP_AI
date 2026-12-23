import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { loadChatbotConfig } from '../modules/chatbot/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required env: ${name}`);
  }
  return value;
}

// backend/src/config → monorepo root
const rootDir = path.resolve(__dirname, '../../..');

function resolveUploadDir() {
  const configured = process.env.UPLOAD_DIR;
  if (!configured) return path.join(rootDir, 'data/uploads');
  if (path.isAbsolute(configured)) return configured;
  // Docker uses /data/uploads; local relative paths resolve from monorepo root
  if (configured.startsWith('/data')) return configured;
  return path.resolve(rootDir, configured.replace(/^\.\.\/\.\.\//, ''));
}

const chatbot = loadChatbotConfig(process.env);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  databaseUrl: required('DATABASE_URL', 'postgresql://tourism:tourism@localhost:5432/tourism?schema=public'),
  jwtSecret: required('JWT_SECRET', 'dev-only-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'admin_token',
  uploadDir: resolveUploadDir(),
  publicUploadUrl: process.env.PUBLIC_UPLOAD_URL || 'http://localhost:4000/uploads',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  sentryDsn: process.env.SENTRY_DSN || '',
  csrfCookieName: process.env.CSRF_COOKIE_NAME || 'csrf_token',
  csrfHeaderName: process.env.CSRF_HEADER_NAME || 'x-csrf-token',
  groqApiKey: chatbot.groqApiKey,
  groqModel: chatbot.groqModel,
  chatbotVectorDir: chatbot.vectorDir,
  appointmentsEnabled: String(process.env.APPOINTMENTS_ENABLED || 'true').toLowerCase() !== 'false',
  // Off by default: visitors never see trip or rental prices, admins always do (lib/publicPrices.js)
  showPublicPrices: String(process.env.SHOW_PUBLIC_PRICES || 'false').toLowerCase() === 'true',
  rentalsEnabled: String(process.env.RENTALS_ENABLED || 'true').toLowerCase() !== 'false',
};
