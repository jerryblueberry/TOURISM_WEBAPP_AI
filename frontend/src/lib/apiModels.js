/**
 * Thin API-backed stand-ins for former Mongoose models.
 * Supports common chains: find/findOne/findOneAndUpdate/findByIdAndUpdate/
 * sort/limit/select/populate/lean/exec + thenable, plus aggregate/countDocuments.
 *
 * View-count `$inc` updates are no-ops (public pages are unauthenticated).
 */
import { apiGet, withMongoId, itemFromResponse, listFromResponse } from './apiClient';

function getId(value) {
  if (value == null) return value;
  if (typeof value === 'object') return value._id ?? value.id ?? null;
  return value;
}

function statusMatches(docStatus, filterStatus) {
  const doc = String(docStatus ?? '').toUpperCase();
  const filter = String(filterStatus ?? '').toLowerCase();
  if (filter === 'active' || filter === 'published') {
    return doc === 'PUBLISHED' || doc === 'ACTIVE';
  }
  return String(docStatus) === String(filterStatus);
}

function compareOp(docValue, ops) {
  if (ops == null || typeof ops !== 'object' || Array.isArray(ops)) return false;
  if (Object.prototype.hasOwnProperty.call(ops, '$in')) {
    const list = ops.$in || [];
    const id = getId(docValue);
    return list.some((v) => v === docValue || getId(v) === id || String(getId(v)) === String(id));
  }
  if (Object.prototype.hasOwnProperty.call(ops, '$ne')) {
    const ne = ops.$ne;
    if (ne == null) return docValue != null;
    return getId(docValue) !== getId(ne) && docValue !== ne;
  }
  if (Object.prototype.hasOwnProperty.call(ops, '$exists')) {
    const exists = docValue !== undefined && docValue !== null;
    if (ops.$exists && !exists) return false;
    if (!ops.$exists && exists) return false;
  }
  if (Object.prototype.hasOwnProperty.call(ops, '$gte') && !(Number(docValue) >= Number(ops.$gte))) {
    return false;
  }
  if (Object.prototype.hasOwnProperty.call(ops, '$lte') && !(Number(docValue) <= Number(ops.$lte))) {
    return false;
  }
  if (Object.prototype.hasOwnProperty.call(ops, '$gt') && !(Number(docValue) > Number(ops.$gt))) {
    return false;
  }
  if (Object.prototype.hasOwnProperty.call(ops, '$lt') && !(Number(docValue) < Number(ops.$lt))) {
    return false;
  }
  return true;
}

function fieldEquals(doc, key, value) {
  if (key === 'status') return statusMatches(doc.status, value);

  // Older pages filter nested flags such as `settings.visible`.
  const raw = key.includes('.') ? resolvePath(doc, key) : doc[key];
  const docValue =
    key === 'countryId' || key === 'regionId' || key === '_id' || key === 'id'
      ? getId(raw ?? (key === '_id' ? doc.id : undefined))
      : raw;

  if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
    return compareOp(raw ?? docValue, value);
  }

  if (key === '_id' || key === 'id' || key === 'countryId' || key === 'regionId') {
    return (
      String(docValue) === String(value) ||
      String(getId(raw)) === String(getId(value))
    );
  }

  return docValue === value;
}

function matchesFilter(doc, filter = {}) {
  if (!doc) return false;
  if (!filter || Object.keys(filter).length === 0) return true;

  if (filter.$or && Array.isArray(filter.$or)) {
    if (!filter.$or.some((clause) => matchesFilter(doc, clause))) return false;
  }
  if (filter.$and && Array.isArray(filter.$and)) {
    if (!filter.$and.every((clause) => matchesFilter(doc, clause))) return false;
  }

  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or' || key === '$and' || key === '$text') return true;
    return fieldEquals(doc, key, value);
  });
}

function resolvePath(doc, path) {
  if (!path) return undefined;
  const clean = String(path).replace(/^\$/, '');
  return clean.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), doc);
}

function applyGroup(items, groupStage) {
  const idExpr = groupStage._id;
  const buckets = new Map();

  for (const item of items) {
    let key;
    if (typeof idExpr === 'string' && idExpr.startsWith('$')) {
      key = getId(resolvePath(item, idExpr));
    } else if (idExpr && typeof idExpr === 'object') {
      key = JSON.stringify(idExpr);
    } else {
      key = idExpr;
    }
    const mapKey = key == null ? '__null__' : String(key);
    if (!buckets.has(mapKey)) buckets.set(mapKey, { _id: key, __items: [] });
    buckets.get(mapKey).__items.push(item);
  }

  return [...buckets.values()].map((bucket) => {
    const out = { _id: bucket._id };
    for (const [field, expr] of Object.entries(groupStage)) {
      if (field === '_id') continue;
      if (expr && typeof expr === 'object') {
        if (expr.$sum === 1) {
          out[field] = bucket.__items.length;
        } else if (typeof expr.$sum === 'object' && expr.$sum.$cond) {
          const [cond, pass, fail] = expr.$sum.$cond;
          out[field] = bucket.__items.reduce((acc, item) => {
            let ok = false;
            if (cond && cond.$eq) {
              const [left, right] = cond.$eq;
              ok = resolvePath(item, left) === right;
            }
            return acc + (ok ? (pass ?? 1) : (fail ?? 0));
          }, 0);
        } else if (typeof expr.$sum === 'number') {
          out[field] = bucket.__items.length * expr.$sum;
        } else if (expr.$avg) {
          const vals = bucket.__items
            .map((item) => Number(resolvePath(item, expr.$avg)))
            .filter((n) => !Number.isNaN(n));
          out[field] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
        } else if (expr.$max) {
          const vals = bucket.__items.map((item) => resolvePath(item, expr.$max));
          out[field] = vals.reduce((a, b) => (a == null || b > a ? b : a), null);
        } else if (expr.$min) {
          const vals = bucket.__items.map((item) => resolvePath(item, expr.$min));
          out[field] = vals.reduce((a, b) => (a == null || b < a ? b : a), null);
        } else {
          out[field] = null;
        }
      }
    }
    return out;
  });
}

function applySort(items, sortStage) {
  const entries = Object.entries(sortStage || {});
  return [...items].sort((a, b) => {
    for (const [field, dir] of entries) {
      const av = a[field];
      const bv = b[field];
      if (av === bv) continue;
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp = av > bv ? 1 : -1;
      return dir < 0 ? -cmp : cmp;
    }
    return 0;
  });
}

async function safeGet(path, query) {
  try {
    return await apiGet(path, query);
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

const CARD_LISTS = new Set(['/countries', '/regions', '/treks', '/tours', '/blog', '/travel-info', '/travel-styles']);

/** Card rows keep the fields older list pages still read (`settings.featured`, object `regionId`). */
function asListItem(item, map) {
  const next = map(item);
  if (!next || typeof next !== 'object') return next;
  if (next.region && typeof next.region === 'object' && next.regionId == null) next.regionId = next.region;
  if (next.settings == null && (next.featured !== undefined || next.visible !== undefined)) {
    next.settings = {
      featured: Boolean(next.featured),
      visible: next.visible !== false,
      status: 'active',
    };
  }
  // Public card rows omit status. Older list pages still ask for published records.
  if (next.status == null && next.visible !== false) next.status = 'PUBLISHED';
  return next;
}

function createModel(resourcePath, { listKey = 'items', mapItem } = {}) {
  const map = mapItem || ((x) => withMongoId(x));
  const listView = CARD_LISTS.has(resourcePath) ? 'card' : undefined;

  function query(initial = {}) {
    const state = {
      filter: { ...initial },
      sort: null,
      limitN: null,
      one: false,
      populateFields: [],
    };

    const api = {
      find(filter = {}) {
        state.filter = { ...state.filter, ...filter };
        return api;
      },
      findOne(filter = {}) {
        state.filter = { ...state.filter, ...filter };
        state.one = true;
        return api;
      },
      findById(id) {
        state.filter = { ...state.filter, _id: id };
        state.one = true;
        return api;
      },
      sort(spec) {
        state.sort = spec || null;
        return api;
      },
      limit(n) {
        state.limitN = n;
        return api;
      },
      select() {
        return api;
      },
      populate(field) {
        if (field) state.populateFields.push(field);
        return api;
      },
      lean() {
        return api;
      },
      async exec() {
        const applyPopulate = (item) => {
          if (!item) return item;
          let next = item;
          for (const field of state.populateFields) {
            if (field === 'countryId' && next.countryRef) {
              next = {
                ...next,
                countryId: {
                  ...next.countryRef,
                  _id: next.countryRef.id || next.countryRef._id,
                  flag: next.countryRef.flag || next.flag,
                },
              };
            }
            if (field === 'regionId' && next.regionRef) {
              next = {
                ...next,
                regionId: {
                  ...next.regionRef,
                  _id: next.regionRef.id || next.regionRef._id,
                },
              };
            }
          }
          return next;
        };

        // Prefer slug/id direct fetch when possible
        if (state.one && state.filter.slug && !state.filter.$or) {
          const data = await safeGet(`${resourcePath}/${state.filter.slug}`);
          const raw = itemFromResponse(data);
          if (!raw) return null;
          const item = applyPopulate(map(raw));
          if (!matchesFilter(item, state.filter)) return null;
          return item;
        }
        if (state.one && (state.filter._id || state.filter.id)) {
          const id = state.filter._id || state.filter.id;
          const data = await safeGet(`${resourcePath}/${id}`);
          const raw = itemFromResponse(data);
          if (!raw) return null;
          return applyPopulate(map(raw));
        }

        const queryParams = {
          limit: state.limitN || 100,
          featured: state.filter.featured === true ? 'true' : undefined,
          countryId:
            typeof state.filter.countryId === 'string' || typeof state.filter.countryId === 'number'
              ? state.filter.countryId
              : getId(state.filter.countryId),
          regionId:
            typeof state.filter.regionId === 'string' || typeof state.filter.regionId === 'number'
              ? state.filter.regionId
              : getId(state.filter.regionId),
          q: state.filter.$text?.$search,
        };
        const data = await apiGet(resourcePath, { ...queryParams, view: listView });
        let items = listFromResponse(data, listKey).map((item) => asListItem(item, map)).map(applyPopulate);
        items = items.filter((d) => matchesFilter(d, state.filter));
        if (state.sort) items = applySort(items, state.sort);
        if (state.limitN) items = items.slice(0, state.limitN);
        return state.one ? items[0] || null : items;
      },
      then(resolve, reject) {
        return api.exec().then(resolve, reject);
      },
    };

    return api;
  }

  return {
    find: (filter) => query(filter),
    findOne: (filter) => query(filter).findOne(filter),
    findById: (id) => query().findById(id),
    /** Fetch + return doc; `$inc` view updates are intentionally ignored. */
    findOneAndUpdate: (filter = {}) => query(filter).findOne(filter),
    findByIdAndUpdate: (id) => query().findById(id),
    countDocuments: async (filter = {}) => {
      const rows = await query(filter).exec();
      return Array.isArray(rows) ? rows.length : rows ? 1 : 0;
    },
    aggregate: async (pipeline = []) => {
      const data = await apiGet(resourcePath, { limit: 100, view: listView });
      let items = listFromResponse(data, listKey).map((item) => asListItem(item, map));
      let result = items;

      for (const stage of pipeline) {
        if (stage.$match) {
          result = result.filter((d) => matchesFilter(d, stage.$match));
        } else if (stage.$group) {
          result = applyGroup(result, stage.$group);
        } else if (stage.$sort) {
          result = applySort(result, stage.$sort);
        } else if (stage.$limit) {
          result = result.slice(0, stage.$limit);
        } else if (stage.$project) {
          // no-op projection for public listings
        }
      }
      return result;
    },
  };
}

export const CountryModel = createModel('/countries');
export const RegionModel = createModel('/regions');
export const TrekModel = createModel('/treks');
export const TourModel = createModel('/tours');
export const GalleryModel = createModel('/gallery');
export const TravelStyleModel = createModel('/travel-styles');
export const TravelInfoModel = createModel('/travel-info');
export const BlogModel = createModel('/blog');
export const CategoryModel = createModel('/categories');
export const ActivityModel = createModel('/activities');
export const MenuItemModel = createModel('/menu/items');
