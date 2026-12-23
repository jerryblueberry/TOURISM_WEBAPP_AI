import { describe, it, expect, beforeEach } from 'vitest';
import { loadChatbotConfig, resetChatbotConfig } from './config.js';

describe('chatbot config', () => {
  beforeEach(() => resetChatbotConfig());

  it('loads defaults', () => {
    const cfg = loadChatbotConfig({});
    expect(cfg.topK).toBe(5);
    expect(cfg.embeddingDims).toBe(384);
    expect(cfg.mode).toBe('rag');
  });

  it('rejects invalid mode', () => {
    expect(() => loadChatbotConfig({ CHATBOT_MODE: 'nope' })).toThrow(/Invalid chatbot configuration/);
  });

  it('parses boolean rerank', () => {
    const cfg = loadChatbotConfig({ CHATBOT_RERANK: 'true' });
    expect(cfg.rerank).toBe(true);
  });
});
