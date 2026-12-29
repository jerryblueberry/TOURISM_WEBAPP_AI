'use client';

import { Camera } from 'lucide-react';
import { TabPanel } from '@/components/admin/ui';
import GalleryPanel from '@/components/admin/GalleryPanel';
import { PhotoDisplaySettings } from '@/components/admin/MediaDisplaySettings';
import { slugify } from '@/components/admin/schemaForm/paths';
import { COUNTRY_TAB_INFO } from './formTabs';

/** Gallery tab of the Add and Edit country forms. `photos` comes from `useCountryPhotos`. */
export default function CountryGalleryTab({ active, photos, name, slug, countryId }) {
  return (
    <TabPanel title="Photo gallery" icon={Camera} id="gallery" active={active} description={COUNTRY_TAB_INFO.gallery} languageNeutral>
      <GalleryPanel
        gallery={photos.gallery}
        entityId={countryId}
        folder={`country/${slug || slugify(name || '')}/gallery`}
        onBusyChange={photos.setUploading}
      >
        <PhotoDisplaySettings data={{ ...photos.display, title: name }} onChange={photos.changeDisplay} gallery={photos.gallery} />
      </GalleryPanel>
    </TabPanel>
  );
}
