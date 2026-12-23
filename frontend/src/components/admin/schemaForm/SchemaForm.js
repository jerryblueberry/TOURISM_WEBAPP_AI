'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Save, Languages, AlertCircle } from 'lucide-react';
import GalleryUpload from '@/app/components/GalleryUpload';
import { csrfHeadersAsync } from '@/lib/csrf';
import useEntityGallery, { describeApiError } from '@/hooks/useEntityGallery';
import {
  PageHeader,
  Breadcrumb,
  Button,
  FormTabs,
  TabPanel,
  AdminPageSkeleton,
  LanguageSwitch,
  TranslateActions,
  ErrorState,
} from '@/components/admin/ui';
import { FormLangProvider } from '@/components/admin/FormLang';
import FieldRenderer from './FieldRenderer';
import useSchemaTranslation, { countMissing, translatableTabIds } from './translation';
import { setAt, slugify, sanitizeSlug } from './paths';
import { revalidatePublic } from '@/lib/revalidateClient';

const GRID = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};
const FULL_TYPES = new Set(['rows', 'image', 'images', 'file', 'multiselect', 'custom']);
const useNoRefs = () => ({ refs: {} });

/**
 * One add / edit form for any schema-driven entity (regions, tours …).
 * Layout, English + French rendering, validation and translation are all driven by `config.tabs`.
 *
 * config = {
 *   singular, plural, apiPath, listHref, galleryEntity,
 *   engine,                 // from createSchemaEngine()
 *   validate(data)          // -> { path: message }
 *   nameField, slugField,   // the title field and the URL slug field (slug follows the title on create)
 *   describeNew, describeEdit(name), emptyHint,
 *   translationContext(formData, refs) -> string,
 *   useRefs({ formData, search, isEdit, setFormData }) -> { refs },   // option lists for ref/multiselect fields
 *   cascade(prev, next, path) -> next,                                  // reset dependent fields on change
 *   galleryImagesToValue(images) -> value stored in formData.gallery
 *   revalidate(formData, refs) -> { tags?, paths? }                         // public cache entries to refresh after a save
 *   Subnav                  // optional component ({ entityId, formData, dirty }) shown under the header when editing
 *   extraActions(formData, refs) -> node                                 // extra header buttons (e.g. "View on website")
 *   afterCreateHref(id) -> string                                        // where to go after creating (default: the list)
 *   noGallery               // the form has no gallery (skips the gallery load / save)
 *   savePath(id), saveMethod// override the save request (default PATCH `${apiPath}/${id}`; POST `apiPath` when creating)
 *   stay                    // after a successful update stay on the page and reload (instead of returning to the list)
 *   editTitle, saveLabelEdit// header title and save button text when editing (default "Edit <singular>" / "Update <singular>")
 *   leaveHref               // where "Cancel" goes when editing (default: the list)
 * }
 */
export default function SchemaForm({ config, entityId = null }) {
  const {
    singular,
    plural,
    apiPath,
    listHref,
    galleryEntity,
    engine,
    validate,
    nameField = 'name',
    slugField = 'slug',
    describeNew,
    describeEdit,
    emptyHint,
    translationContext,
    useRefs,
    cascade,
    galleryImagesToValue = (images) => images.map((i) => i.url),
    maxGalleryImages = 30,
    revalidate,
    Subnav,
    extraActions,
    afterCreateHref,
    noGallery = false,
    savePath,
    saveMethod,
    stay = false,
    editTitle,
    saveLabelEdit,
    leaveHref,
  } = config;
  const tabs = engine.tabs;
  const translatableIds = useMemo(() => translatableTabIds(tabs), [tabs]);

  const router = useRouter();
  const search = useSearchParams();
  const isEdit = Boolean(entityId);

  const [formData, setFormData] = useState(() => engine.buildInitialData());
  const [snapshot, setSnapshot] = useState(null); // JSON of what is saved on the server
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState(tabs[0].id);
  const [lang, setLang] = useState('en');
  const [errors, setErrors] = useState({});
  const slugTouched = useRef(isEdit);
  const gallery = useEntityGallery(galleryEntity);
  // `useRefs` is a static part of the config, so the hook order never changes between renders.
  const useRefsHook = useRefs || useNoRefs;
  const { refs = {} } = useRefsHook({ formData, search, isEdit, setFormData });
  const Capitalised = singular.charAt(0).toUpperCase() + singular.slice(1);

  /* ------------------------------- loading ------------------------------- */

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!entityId) return;
    if (!silent) setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`${apiPath}/${entityId}?admin=true`, { credentials: 'include' });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || !result.success) {
        throw new Error(res.status === 404 ? `This ${singular} no longer exists.` : describeApiError(result, `Could not load the ${singular}`));
      }
      const data = engine.buildFormData(result.data);
      setFormData(data);
      setSnapshot(JSON.stringify(engine.toPayload(data)));
      if (!noGallery) await gallery.load(entityId);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityId]);

  useEffect(() => {
    load();
  }, [load]);

  /* ------------------------------- editing ------------------------------- */

  const change = useCallback(
    (path, value) => {
      setErrors((prev) => {
        // Editing the title also fills the slug automatically, so clear both.
        const drop = path === nameField && !slugTouched.current ? [path, slugField] : [path];
        if (!drop.some((k) => prev[k])) return prev;
        const rest = { ...prev };
        drop.forEach((k) => delete rest[k]);
        return rest;
      });
      setFormData((prev) => {
        let v = value;
        if (path === slugField) {
          v = sanitizeSlug(value);
          slugTouched.current = true;
        }
        let next = setAt(prev, path, v);
        if (path === nameField && !slugTouched.current) next = setAt(next, slugField, slugify(value));
        return cascade ? cascade(prev, next, path) : next;
      });
    },
    [nameField, slugField, cascade]
  );

  const dirty = useMemo(() => {
    if (isEdit) return snapshot !== null && JSON.stringify(engine.toPayload(formData)) !== snapshot;
    return JSON.stringify(engine.toPayload(formData)) !== JSON.stringify(engine.toPayload(engine.buildInitialData()));
  }, [formData, snapshot, isEdit, engine]);

  // Warn before closing / reloading the tab with unsaved work.
  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  /* -------------------------------- saving -------------------------------- */

  const submit = useCallback(async () => {
    if (saving) return;
    const found = validate(formData);
    if (Object.keys(found).length) {
      setErrors(found);
      setLang('en');
      setActiveTab(engine.tabOfPath(Object.keys(found)[0]));
      toast.error(`Please fix: ${[...new Set(Object.values(found))].slice(0, 3).join('; ')}`);
      return;
    }
    setErrors({});
    setSaving(true);

    try {
      const payload = engine.toPayload(formData);
      const res = await fetch(isEdit ? (savePath ? savePath(entityId) : `${apiPath}/${entityId}`) : apiPath, {
        method: isEdit ? saveMethod || 'PATCH' : 'POST',
        credentials: 'include',
        headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => ({}));

      if (!res.ok || !result.success) {
        const fields = result.details?.fields;
        if (fields && typeof fields === 'object') {
          setErrors(fields);
          setLang('en');
          setActiveTab(engine.tabOfPath(Object.keys(fields)[0]));
        }
        toast.error(`Could not ${isEdit ? 'update' : 'create'} ${singular}: ${describeApiError(result, `Request failed (${res.status})`)}`);
        return;
      }

      const savedId = result.data?.id || result.item?.id || entityId;
      if (revalidate) revalidatePublic(revalidate(formData, refs));
      const galleryResult = noGallery ? { ok: true } : await gallery.save(savedId, formData[nameField]);
      if (!galleryResult.ok) {
        toast.error(`${Capitalised} saved, but the gallery could not be saved: ${galleryResult.error}`);
        if (!isEdit) router.replace(`${listHref}/${savedId}/edit`);
        else setSnapshot(JSON.stringify(payload));
        return;
      }

      setSnapshot(JSON.stringify(payload));
      toast.success(`${Capitalised} "${formData[nameField]}" ${isEdit ? 'updated' : 'created'}`);
      if (isEdit && stay) {
        // Reload so new rows get their ids and the saved state becomes the new baseline
        await load({ silent: true });
        return;
      }
      router.push(!isEdit && afterCreateHref ? afterCreateHref(savedId) : listHref);
    } catch (err) {
      toast.error(`Could not ${isEdit ? 'update' : 'create'} ${singular}: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }, [saving, formData, isEdit, entityId, gallery, router, validate, engine, apiPath, listHref, singular, Capitalised, nameField, revalidate, afterCreateHref, refs, noGallery, savePath, saveMethod, stay, load]);

  // Cmd/Ctrl + S saves.
  const submitRef = useRef(submit);
  submitRef.current = submit;
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        submitRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ------------------------------ translation ------------------------------ */

  const context = translationContext ? translationContext(formData, refs) : undefined;
  const translation = useSchemaTranslation({ tabs, formData, setFormData, context });
  const totalMissing = translatableIds.reduce((n, id) => n + countMissing(tabs, formData, id), 0);

  const tabErrors = useMemo(() => {
    const counts = {};
    for (const path of Object.keys(errors)) {
      const id = engine.tabOfPath(path);
      counts[id] = (counts[id] || 0) + 1;
    }
    return counts;
  }, [errors, engine]);

  const tabItems = tabs.map((t) => {
    let badge;
    if (tabErrors[t.id]) badge = `${tabErrors[t.id]} to fix`;
    else if (lang === 'fr' && translatableIds.includes(t.id)) {
      const missing = countMissing(tabs, formData, t.id);
      if (missing) badge = String(missing);
    }
    return { id: t.id, label: t.label, icon: t.icon, badge };
  });

  const tabActions = (id) =>
    lang === 'fr' && translatableIds.includes(id) ? (
      <TranslateActions
        busy={translation.busyTab === id || translation.busyTab === 'all'}
        missing={countMissing(tabs, formData, id)}
        onTranslate={() => translation.translateTab(id)}
        onOverwrite={() => translation.translateTab(id, { overwrite: true })}
      />
    ) : null;

  /* -------------------------------- render -------------------------------- */

  if (loading) return <AdminPageSkeleton />;
  if (loadError) {
    return (
      <div>
        <PageHeader breadcrumb={<Breadcrumb items={[{ label: plural, href: listHref }, { label: 'Edit' }]} />} title={`Edit ${singular}`} />
        <ErrorState message={loadError} onRetry={isEdit ? () => load() : undefined} />
      </div>
    );
  }

  const leave = (e) => {
    if (dirty && !window.confirm('You have unsaved changes. Leave without saving?')) e.preventDefault();
  };
  const saveLabel = saving ? 'Saving…' : isEdit ? saveLabelEdit || `Update ${singular}` : `Create ${singular}`;
  const name = formData[nameField];

  return (
    <div>
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ label: plural, href: listHref }, { label: isEdit ? name || 'Edit' : `New ${singular}` }]} />}
        title={isEdit ? editTitle || `Edit ${singular}` : `Add ${singular}`}
        description={isEdit ? describeEdit(name) : describeNew}
        actions={
          <>
            {extraActions?.(formData, refs)}
            <Link href={isEdit && leaveHref ? leaveHref(entityId) : listHref} onClick={leave} className="admin-btn admin-btn-secondary">
              Cancel
            </Link>
            <Button onClick={submit} loading={saving}>
              {!saving && <Save className="h-4 w-4" aria-hidden />}
              {saveLabel}
            </Button>
          </>
        }
      />

      {Subnav && isEdit && <Subnav entityId={entityId} formData={formData} dirty={dirty} />}

      <FormTabs tabs={tabItems} active={activeTab} onChange={setActiveTab} toolbar={<LanguageSwitch value={lang} onChange={setLang} />} />

      {lang === 'fr' && (
        <div className="admin-callout mb-4 flex flex-wrap items-center gap-3 p-3">
          <Languages className="h-5 w-5 shrink-0 text-[color:var(--admin-accent)]" aria-hidden />
          <p className="min-w-0 flex-1 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            <strong className="text-[color:var(--admin-fg)]">Editing the French version.</strong> The English text is not changed. Let
            the AI draft the French from your English fields, then review and edit it.
          </p>
          <TranslateActions
            label="Translate all tabs"
            overwriteLabel="Re-translate everything"
            busy={translation.busyTab === 'all'}
            missing={totalMissing}
            onTranslate={() => translation.translateAll()}
            onOverwrite={() => translation.translateAll({ overwrite: true })}
          />
        </div>
      )}

      <FormLangProvider value={lang}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          noValidate
          className="space-y-4"
        >
          {tabs.map((tab) => (
            <TabPanel
              key={tab.id}
              id={tab.id}
              active={activeTab === tab.id}
              title={tab.title}
              icon={tab.icon}
              description={tab.description}
              badge={tab.badge}
              languageNeutral={Boolean(tab.neutral)}
              actions={tabActions(tab.id)}
            >
              {tab.kind === 'gallery' ? (
                <div>
                  <GalleryUpload
                    entityType={galleryEntity}
                    entityName={name || ''}
                    category="gallery"
                    title={gallery.existing ? `Edit ${singular} gallery` : `Create ${singular} gallery`}
                    maxImages={maxGalleryImages}
                    initialImages={gallery.images}
                    onGalleryUpdate={(images) => {
                      gallery.setImages(images);
                      change('gallery', galleryImagesToValue(images));
                    }}
                    skipDatabaseSave
                  />
                  <p className="mt-3 flex items-center gap-2 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
                    {gallery.images.length
                      ? `${gallery.images.length} image${gallery.images.length === 1 ? '' : 's'} will be saved with the ${singular}.`
                      : `Images are saved when you press "${isEdit ? `Update ${singular}` : `Create ${singular}`}".`}
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {tab.sections.map((section, i) => {
                    const fields = section.fields.filter((fl) => lang === 'en' || fl.translate);
                    if (!fields.length) return null;
                    return (
                      <div key={i} className={section.title ? 'pt-3' : undefined}>
                        {section.title && (
                          <h3 className="mb-3 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
                            {section.title}
                          </h3>
                        )}
                        <div className={`grid gap-x-6 gap-y-5 ${GRID[section.columns || 1]}`}>
                          {fields.map((field) => (
                            <div
                              key={field.path}
                              className={
                                FULL_TYPES.has(field.type) || (field.type === 'list' && !section.columns)
                                  ? 'col-span-full'
                                  : field.span === 2
                                    ? 'md:col-span-2'
                                    : undefined
                              }
                            >
                              <FieldRenderer field={field} data={formData} lang={lang} errors={errors} onChange={change} refs={refs} />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </TabPanel>
          ))}
        </form>
      </FormLangProvider>

      {/* Sticky save bar: long forms stay one click away from saving */}
      <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-between gap-3 border-t border-[color:var(--admin-border)] bg-[color:var(--admin-bg)]/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <p className="min-w-0 truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }} aria-live="polite">
          {dirty ? 'You have unsaved changes' : isEdit ? 'All changes saved' : emptyHint}
        </p>
        <Button onClick={submit} loading={saving} disabled={isEdit && !dirty}>
          {!saving && <Save className="h-4 w-4" aria-hidden />}
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}
