import { describe, expect, it } from 'vitest';
import { thumbPathOf, thumbUrlOf } from './mediaThumb.js';

describe('thumb paths', () => {
  it('names the preview beside the original', () => {
    expect(thumbPathOf('treks/everest/gallery/abc.webp')).toBe('treks/everest/gallery/abc-thumb.webp');
    expect(thumbPathOf('2026/12/photo.jpg')).toBe('2026/12/photo-thumb.webp');
  });

  it('rejects empty or unsafe paths', () => {
    expect(thumbPathOf('')).toBe('');
    expect(thumbPathOf('../secret.jpg')).toBe('');
    expect(thumbPathOf('treks/abc-thumb.webp')).toBe('');
  });

  it('keeps the original host on the preview address', () => {
    expect(
      thumbUrlOf({
        path: 'treks/x/abc.webp',
        url: 'http://localhost:4000/uploads/treks/x/abc.webp',
      })
    ).toBe('http://localhost:4000/uploads/treks/x/abc-thumb.webp');
  });
});
