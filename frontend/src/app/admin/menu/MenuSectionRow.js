'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronRight,
  Plus,
  ExternalLink,
  Lock,
  Sparkles,
  Settings2,
} from 'lucide-react';
import { StatusPill, Switch, IconButton, Button } from '@/components/admin/ui';

const MANAGE = {
  destinations: { href: '/admin/countries', label: 'Manage countries' },
  styles: { href: '/admin/menu/styles', label: 'Organize styles', primary: true },
  'travel-info': { href: '/admin/travel-info', label: 'Manage guides' },
};

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function sectionSummary(s) {
  if (s.type === 'destinations' && s.feed) {
    const { countries, regions, treks } = s.feed.destinations || s.feed;
    return `${plural(countries, 'country', 'countries')} · ${plural(regions, 'region')} · ${plural(treks, 'trek')}`;
  }
  if (s.type === 'styles' && s.feed) return `${s.feed.inMenu} of ${plural(s.feed.total, 'style')} shown in the dropdown`;
  if (s.type === 'travel-info' && s.feed) return `${s.feed.inMenu} of ${plural(s.feed.total, 'guide')} shown in the dropdown`;
  if (s.type === 'company' || s.type === 'dropdown') {
    const shown = s.children.filter((c) => c.visible).length;
    return s.children.length ? `${plural(shown, 'link')} shown${shown < s.children.length ? `, ${s.children.length - shown} hidden` : ''}` : 'No links yet';
  }
  return s.href || 'No address';
}

const AUTO_NOTE = {
  destinations: 'Fills itself from Countries, Regions and Treks.',
  styles: 'Fills itself from Travel Styles.',
  'travel-info': 'Fills itself from Travel Info guides.',
};

function kindLabel(s) {
  if (s.auto) return { tone: 'accent', text: 'Automatic' };
  if (s.type === 'company' || s.type === 'dropdown') return { tone: 'info', text: 'Dropdown' };
  return { tone: 'neutral', text: 'Link' };
}

function LinkRow({ link, index, count, busy, onMove, onToggle, onEdit, onDelete }) {
  return (
    <li className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:px-4 ${link.visible ? '' : 'opacity-60'}`}>
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {link.title}
          {link.settings?.group && (
            <span className="ml-2 font-normal text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
              {link.settings.group}
            </span>
          )}
        </p>
        <p className="flex items-center gap-1 truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {link.href || 'No address'}
          {link.settings?.openInNewTab && <ExternalLink className="h-3 w-3 shrink-0" aria-label="Opens in a new tab" />}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Switch checked={link.visible} disabled={busy} onChange={(v) => onToggle(link, v)} label={link.visible ? `Hide ${link.title}` : `Show ${link.title}`} />
        <IconButton label={`Move ${link.title} up`} disabled={busy || index === 0} onClick={() => onMove(index, -1)}>
          <ArrowUp className="h-4 w-4" />
        </IconButton>
        <IconButton label={`Move ${link.title} down`} disabled={busy || index === count - 1} onClick={() => onMove(index, 1)}>
          <ArrowDown className="h-4 w-4" />
        </IconButton>
        <IconButton label={`Edit ${link.title}`} onClick={() => onEdit(link)}>
          <Pencil className="h-4 w-4" />
        </IconButton>
        <IconButton label={`Delete ${link.title}`} onClick={() => onDelete(link)}>
          <Trash2 className="h-4 w-4 text-[color:var(--admin-danger)]" />
        </IconButton>
      </div>
    </li>
  );
}

export default function MenuSectionRow({
  section,
  index,
  count,
  busy,
  linkLimit,
  onMove,
  onToggle,
  onEdit,
  onDelete,
  onAddLink,
  onMoveLink,
  onToggleLink,
  onEditLink,
  onDeleteLink,
}) {
  const [open, setOpen] = useState(false);
  const kind = kindLabel(section);
  const manage = MANAGE[section.type];
  const holdsLinks = section.acceptsLinks;
  const atLimit = section.children.length >= linkLimit;

  return (
    <li className={section.visible ? '' : 'bg-[color:var(--admin-bg-muted)]/50'}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3 sm:px-4">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[color:var(--admin-bg-muted)] font-semibold tabular-nums text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {index + 1}
        </span>

        <div className={`min-w-0 flex-1 basis-56 ${section.visible ? '' : 'opacity-60'}`}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
              {section.title}
            </h3>
            <StatusPill tone={kind.tone}>
              {section.auto && <Sparkles className="mr-1 h-3 w-3" aria-hidden />}
              {kind.text}
            </StatusPill>
            {section.builtin && !section.auto && (
              <span title="Built-in sections can be renamed, hidden and moved, but not deleted" className="text-[color:var(--admin-fg-muted)]">
                <Lock className="h-3.5 w-3.5" aria-label="Built-in" />
              </span>
            )}
            {!section.visible && <StatusPill>Hidden</StatusPill>}
          </div>
          <p className="mt-0.5 truncate text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {sectionSummary(section)}
          </p>
          {AUTO_NOTE[section.type] && (
            <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
              {AUTO_NOTE[section.type]}
            </p>
          )}
        </div>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
          {manage && (
            <Link href={manage.href} className={`admin-btn admin-btn-sm ${manage.primary ? 'admin-btn-primary' : 'admin-btn-secondary'}`}>
              <Settings2 className="h-3.5 w-3.5" aria-hidden />
              {manage.label}
            </Link>
          )}
          {holdsLinks && (
            <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {open ? <ChevronDown className="h-3.5 w-3.5" aria-hidden /> : <ChevronRight className="h-3.5 w-3.5" aria-hidden />}
              Links ({section.children.length})
            </button>
          )}
          <Switch checked={section.visible} disabled={busy} onChange={(v) => onToggle(section, v)} label={section.visible ? `Hide ${section.title} from the site` : `Show ${section.title} on the site`} />
          <IconButton label={`Move ${section.title} up`} disabled={busy || index === 0} onClick={() => onMove(index, -1)}>
            <ArrowUp className="h-4 w-4" />
          </IconButton>
          <IconButton label={`Move ${section.title} down`} disabled={busy || index === count - 1} onClick={() => onMove(index, 1)}>
            <ArrowDown className="h-4 w-4" />
          </IconButton>
          <IconButton label={`Edit ${section.title}`} onClick={() => onEdit(section)}>
            <Pencil className="h-4 w-4" />
          </IconButton>
          {!section.builtin && (
            <IconButton label={`Delete ${section.title}`} onClick={() => onDelete(section)}>
              <Trash2 className="h-4 w-4 text-[color:var(--admin-danger)]" />
            </IconButton>
          )}
        </div>
      </div>

      {holdsLinks && open && (
        <div className="border-t border-[color:var(--admin-border)] bg-[color:var(--admin-bg-muted)]/40 px-3 py-3 sm:px-4">
          <div className="overflow-hidden rounded-lg border border-[color:var(--admin-border)] bg-[color:var(--admin-bg-elevated)]">
            {section.children.length === 0 ? (
              <p className="px-4 py-6 text-center text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                No links in this dropdown yet.
              </p>
            ) : (
              <ul className="divide-y divide-[color:var(--admin-border)]">
                {section.children.map((link, i) => (
                  <LinkRow
                    key={link.id}
                    link={link}
                    index={i}
                    count={section.children.length}
                    busy={busy}
                    onMove={(from, dir) => onMoveLink(section, from, dir)}
                    onToggle={(l, v) => onToggleLink(section, l, v)}
                    onEdit={(l) => onEditLink(section, l)}
                    onDelete={(l) => onDeleteLink(section, l)}
                  />
                ))}
              </ul>
            )}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
              Links with the same column heading are grouped together on the site.
            </p>
            <Button size="sm" variant="secondary" disabled={atLimit} onClick={() => onAddLink(section)} title={atLimit ? `Up to ${linkLimit} links per dropdown` : undefined}>
              <Plus className="h-4 w-4" aria-hidden />
              Add link
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
