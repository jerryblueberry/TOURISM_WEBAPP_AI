-- Public gallery pages list published collections and pick one cover photo.
CREATE INDEX "Gallery_status_visible_idx" ON "Gallery"("status", "visible");
CREATE INDEX "GalleryImage_galleryId_isPrimary_sortOrder_idx" ON "GalleryImage"("galleryId", "isPrimary", "sortOrder");
