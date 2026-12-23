export const ChatbotErrorCode = {
  RATE_LIMITED: 'RATE_LIMITED',
  LLM_UNAVAILABLE: 'LLM_UNAVAILABLE',
  INDEX_EMPTY: 'INDEX_EMPTY',
  BAD_REQUEST: 'BAD_REQUEST',
  GUARDRAIL: 'GUARDRAIL',
  INTERNAL: 'INTERNAL',
};

export class ChatbotError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.name = 'ChatbotError';
    this.code = code;
    this.status = status;
  }
}
