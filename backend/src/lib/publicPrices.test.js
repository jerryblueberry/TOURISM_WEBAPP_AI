import { describe, expect, it, vi } from 'vitest';
import { hidePublicPrices, withoutPriceLines, withoutPrices } from './publicPrices.js';

function call(req, body) {
  const sent = {};
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json: (b) => Object.assign(sent, { body: b }),
  };
  const next = vi.fn();
  hidePublicPrices({ query: {}, ...req }, res, next);
  expect(next).toHaveBeenCalled();
  res.json(body);
  return { status: res.statusCode, body: sent.body };
}

describe('withoutPrices', () => {
  it('removes prices at any depth and keeps what the trip covers', () => {
    const date = new Date();
    expect(
      withoutPrices({
        items: [{ title: 'EBC', priceFrom: 1450, date, price: { amount: 5 }, pricing: { priceFrom: 1450, priceIncludes: ['Guide'] } }],
      })
    ).toEqual({ items: [{ title: 'EBC', date, pricing: { priceIncludes: ['Guide'] } }] });
  });

  it('keeps visa and permit costs', () => {
    expect(withoutPrices({ permits: [{ name: 'TIMS', cost: '$20' }] })).toEqual({ permits: [{ name: 'TIMS', cost: '$20' }] });
  });
});

describe('hidePublicPrices', () => {
  const body = { item: { title: 'EBC', priceFrom: 1450 } };

  it('hides prices from visitors but not admins', () => {
    expect(call({}, body).body).toEqual({ item: { title: 'EBC' } });
    expect(call({ admin: { id: '1' }, query: { admin: 'true' } }, body).body).toEqual(body);
  });

  it('refuses an admin request whose login expired', () => {
    expect(call({ query: { admin: 'true' } }, body).status).toBe(401);
  });
});

describe('withoutPriceLines', () => {
  it('drops price lines only', () => {
    const text = [
      'Trek: EBC',
      'Price from: USD 1450',
      'Pricing priceFrom: 1450',
      'priceFrom: 89',
      'currency: USD',
      'Pricing priceIncludes: [0] Guide',
      'Rental price: USD 4 per day',
      'Refundable deposit: USD 50',
      'Departure 2027-03-01: 4/12 seats, USD 1450 (OPEN)',
      'Permit fee: USD 30',
    ].join('\n');
    expect(withoutPriceLines(text)).toBe(
      ['Trek: EBC', 'Pricing priceIncludes: [0] Guide', 'Departure 2027-03-01: 4/12 seats (OPEN)', 'Permit fee: USD 30'].join('\n')
    );
  });
});
