import { EventEmitter } from 'events';
import { describe, it, expect, vi } from 'vitest';
import { autoLearnMiddleware, createAutoLearner, typeForPath } from './autoLearn.js';

describe('typeForPath', () => {
  it('maps content routes to the kind the chatbot reads', () => {
    expect(typeForPath('/treks')).toBe('trek');
    expect(typeForPath('/treks/abc')).toBe('trek');
    expect(typeForPath('/treks/abc/itinerary')).toBe('trek');
    expect(typeForPath('/travel-info/x?lang=fr')).toBe('travelInfo');
    expect(typeForPath('/travel-styles/x')).toBe('style');
    expect(typeForPath('/rentals/admin/gear/g1')).toBe('gear');
    expect(typeForPath('/blog/hello')).toBe('blog');
  });
  it('ignores everything else', () => {
    expect(typeForPath('/chatbot/ask')).toBeNull();
    expect(typeForPath('/rentals/admin/requests/1')).toBeNull();
    expect(typeForPath('/trekking')).toBeNull();
    expect(typeForPath('/')).toBeNull();
  });
});

describe('auto learner', () => {
  function setup() {
    const timers = [];
    const ingest = vi.fn(async () => ({}));
    const learner = createAutoLearner({
      ingest,
      log: { error: vi.fn() },
      setTimer: (fn) => {
        const t = { fn, cleared: false, unref() {} };
        timers.push(t);
        return t;
      },
      clearTimer: (t) => {
        t.cleared = true;
      },
    });
    const fire = async () => {
      const live = timers.filter((t) => !t.cleared).pop();
      if (live) {
        live.cleared = true;
        await live.fn();
      }
    };
    return { learner, ingest, fire };
  }

  it('combines quick edits into one update of just the kinds that changed', async () => {
    const { learner, ingest, fire } = setup();
    learner.schedule('trek');
    learner.schedule('blog');
    learner.schedule('trek');
    expect(learner.pending().sort()).toEqual(['blog', 'trek']);
    await fire();
    expect(ingest).toHaveBeenCalledTimes(1);
    expect(ingest).toHaveBeenCalledWith({ entityTypes: expect.arrayContaining(['trek', 'blog']) });
    expect(learner.pending()).toEqual([]);
  });
  it('ignores unknown kinds and survives a failing update', async () => {
    const { learner, ingest, fire } = setup();
    learner.schedule(null);
    expect(learner.pending()).toEqual([]);
    ingest.mockRejectedValueOnce(new Error('db down'));
    learner.schedule('gear');
    await fire();
    expect(learner.isRunning()).toBe(false);
    learner.schedule('gear');
    await fire();
    expect(ingest).toHaveBeenCalledTimes(2);
  });
});

describe('autoLearnMiddleware', () => {
  it('skips a trek tab draft and still learns from a trek save', () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    try {
      const learner = { schedule: vi.fn() };
      const finish = (originalUrl) => {
        const res = Object.assign(new EventEmitter(), { statusCode: 200 });
        const req = { method: 'POST', originalUrl, admin: { id: '1' } };
        autoLearnMiddleware(learner)(req, res, () => {});
        res.emit('finish');
      };
      finish('/api/treks/admin/fill-tab');
      expect(learner.schedule).not.toHaveBeenCalled();
      finish('/api/treks/abc');
      expect(learner.schedule).toHaveBeenCalledWith('trek');
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});
