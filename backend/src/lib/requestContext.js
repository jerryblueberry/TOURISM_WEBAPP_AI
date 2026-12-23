import { AsyncLocalStorage } from 'async_hooks';
import { randomUUID } from 'crypto';

export const requestContext = new AsyncLocalStorage();

export function withRequestContext(req, res, next) {
  const requestId = req.get('x-request-id') || randomUUID();
  res.setHeader('x-request-id', requestId);
  req.requestId = requestId;
  requestContext.run({ requestId, userId: null }, () => next());
}

export function setContext(partial) {
  const store = requestContext.getStore();
  if (store) Object.assign(store, partial);
}

export function getContext() {
  return requestContext.getStore() || {};
}
