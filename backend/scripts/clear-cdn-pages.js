/** Removes the page copies Cloudflare keeps. Run by docker/deploy.sh after every release. */
import { clearCdnPages } from '../src/lib/cdnCache.js';

try {
  console.log((await clearCdnPages()) ? 'Cloudflare pages cleared' : 'Cloudflare page clearing is not set up');
} catch (error) {
  console.error('Could not clear Cloudflare pages:', error.message);
  process.exitCode = 1;
}
