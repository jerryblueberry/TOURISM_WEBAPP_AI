import { describe, expect, it, vi } from 'vitest';
import { loadPageDocs, pageSections } from './companyPages.js';

const html = `<nav>Menu</nav><h1 class="x">Our <b>team</b></h1><p>We are &amp; stay local.</p><script>var a = "<h2>no</h2>"</script>
<h2>Guides</h2><ul><li>Arjun &#8211; Lead guide</li><li>Indra</li></ul><button>Call</button><footer>Footer</footer>`;

describe('company pages', () => {
  it('reads the text between the main heading and the footer, by section', () => {
    expect(pageSections(html)).toEqual([
      { heading: 'Our team', text: 'We are & stay local.' },
      { heading: 'Guides', text: '- Arjun – Lead guide\n- Indra' },
    ]);
    expect(pageSections('<p>Loading</p>')).toEqual([]);
  });
  it('gives an error when a page is down, so nothing is forgotten', async () => {
    const pages = [{ path: '/about/team', title: 'Our team' }];
    await expect(loadPageDocs({ pages, fetchPage: vi.fn(async () => ({ ok: false, status: 502 })) })).rejects.toThrow('502');
    const docs = await loadPageDocs({ pages, fetchPage: vi.fn(async () => ({ ok: true, text: async () => html })) });
    expect(docs[1]).toMatchObject({ entityType: 'page', entityId: '/about/team', href: '/about/team', section: 'Guides' });
  });
});
