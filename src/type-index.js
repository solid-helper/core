/**
 * Solid Type Index helpers.
 *
 * Two groups of functions:
 *   1. Generators — create empty type index documents (write side)
 *   2. Mutators    — add/remove registrations in an existing JSON-LD
 *                    type index (pure, no I/O)
 *
 * Mutators take and return plain JSON-LD objects. Callers do the
 * HTTP GET/PUT (or fs read/write).
 */

const SOLID = 'http://www.w3.org/ns/solid/terms#';
const SOLID_FOR_CLASS_FULL = 'http://www.w3.org/ns/solid/terms#forClass';
const SOLID_INSTANCE_FULL = 'http://www.w3.org/ns/solid/terms#instance';
const SOLID_INSTANCE_CONTAINER_FULL = 'http://www.w3.org/ns/solid/terms#instanceContainer';

/**
 * Generate an empty type index.
 * @param {string} uri - URI of the type index document
 * @param {object} [opts]
 * @param {boolean} [opts.listed] - true for publicTypeIndex (solid:ListedDocument),
 *                                  false for privateTypeIndex (solid:UnlistedDocument),
 *                                  undefined for solid:TypeIndex only.
 * @returns {object} JSON-LD type index
 */
export function generateTypeIndex(uri, opts = {}) {
  const types = ['solid:TypeIndex'];
  if (opts.listed === true) types.push('solid:ListedDocument');
  else if (opts.listed === false) types.push('solid:UnlistedDocument');
  return {
    '@context': { solid: SOLID },
    '@id': uri,
    '@type': types.length === 1 ? types[0] : types
  };
}

/**
 * Extract the IRI string from a JSON-LD value that may be a string or
 * { '@id': ... } object, or a compact IRI.
 * @param {*} v
 * @returns {string|null}
 */
function idOf(v) {
  if (!v) return null;
  if (typeof v === 'string') return v;
  if (typeof v === 'object' && v['@id']) return v['@id'];
  return null;
}

/**
 * Find all registration nodes inside a type index document.
 * Accepts either a flat/compact doc or one with @graph, and handles
 * both compact ('solid:forClass') and expanded IRI keys.
 * @param {object} typeIndex - JSON-LD type index document
 * @returns {Array<{id: string|null, forClass: string|null, instance: string|null, instanceContainer: string|null}>}
 */
export function parseRegistrations(typeIndex) {
  if (!typeIndex) return [];
  const nodes = [];
  const collect = (obj) => {
    if (!obj || typeof obj !== 'object') return;
    if (obj['solid:forClass'] || obj[SOLID_FOR_CLASS_FULL]) nodes.push(obj);
  };
  if (Array.isArray(typeIndex['@graph'])) typeIndex['@graph'].forEach(collect);
  // Some serializers place registrations directly in a top-level array field
  // (e.g. 'schema:itemListElement'). Walk any array values of the root object.
  for (const key of Object.keys(typeIndex)) {
    const v = typeIndex[key];
    if (Array.isArray(v)) v.forEach(collect);
  }
  collect(typeIndex);

  // Dedupe
  const seen = new Set();
  const out = [];
  for (const n of nodes) {
    const key = n['@id'] || JSON.stringify(n);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: n['@id'] || null,
      forClass: idOf(n['solid:forClass'] || n[SOLID_FOR_CLASS_FULL]),
      instance: idOf(n['solid:instance'] || n[SOLID_INSTANCE_FULL]),
      instanceContainer: idOf(n['solid:instanceContainer'] || n[SOLID_INSTANCE_CONTAINER_FULL])
    });
  }
  return out;
}

/**
 * Filter parsed registrations to those matching a specific forClass IRI.
 * @param {object} typeIndex
 * @param {string} classIri
 * @returns {Array}
 */
export function findRegistrationsForClass(typeIndex, classIri) {
  return parseRegistrations(typeIndex).filter(r => r.forClass === classIri);
}

/**
 * Add a type registration to a JSON-LD type index document.
 * Returns a new document; input is not mutated.
 *
 * Registrations are appended to `schema:itemListElement` (pilot's
 * convention); if that array does not exist it is created. This keeps
 * the document flat and avoids requiring @graph.
 *
 * @param {object} typeIndex
 * @param {object} registration
 * @param {string} registration.forClass - Full IRI of the class
 * @param {string} [registration.instance] - Full IRI of an instance document
 * @param {string} [registration.instanceContainer] - Full IRI of a container
 * @param {string} [registration.id] - Optional fragment id (e.g. '#reg-foo')
 * @returns {{typeIndex: object, id: string}}
 */
export function addRegistration(typeIndex, { forClass, instance, instanceContainer, id } = {}) {
  if (!forClass) throw new Error('forClass is required');
  if (!instance && !instanceContainer) throw new Error('instance or instanceContainer is required');

  // Deep clone to keep the function pure.
  const ti = JSON.parse(JSON.stringify(typeIndex));

  // Ensure @context has solid namespace.
  const ctx = (typeof ti['@context'] === 'object' && !Array.isArray(ti['@context'])) ? ti['@context'] : {};
  if (!Array.isArray(ti['@context'])) ti['@context'] = ctx;
  if (!Object.values(ctx).includes(SOLID)) ctx.solid = SOLID;

  const items = Array.isArray(ti['schema:itemListElement']) ? ti['schema:itemListElement'] : (ti['schema:itemListElement'] = []);

  // Derive a fragment id if not provided.
  let regId = id;
  if (!regId) {
    const src = instance || instanceContainer;
    const stem = ((src.split('#')[0].split('/').filter(Boolean).pop() || '')
                    .replace(/\.jsonld$/, '').replace(/\.ttl$/, '').replace(/[^\w-]/g, '')) || 'reg';
    const base = '#reg-' + stem;
    regId = base;
    let i = 2;
    while (items.some(e => e && e['@id'] === regId)) regId = `${base}-${i++}`;
  }

  const entry = {
    '@id': regId,
    '@type': 'solid:TypeRegistration',
    'solid:forClass': { '@id': forClass }
  };
  if (instance) entry['solid:instance'] = { '@id': instance };
  if (instanceContainer) entry['solid:instanceContainer'] = { '@id': instanceContainer };
  items.push(entry);

  return { typeIndex: ti, id: regId };
}

/**
 * Remove a type registration by its instance or instanceContainer IRI.
 * Returns a new document; input is not mutated.
 * @param {object} typeIndex
 * @param {object} match
 * @param {string} [match.instance]
 * @param {string} [match.instanceContainer]
 * @returns {{typeIndex: object, removed: number}}
 */
export function removeRegistration(typeIndex, { instance, instanceContainer } = {}) {
  if (!instance && !instanceContainer) throw new Error('instance or instanceContainer is required');
  const ti = JSON.parse(JSON.stringify(typeIndex));
  let removed = 0;
  const matches = (entry) => {
    if (!entry) return false;
    if (instance && idOf(entry['solid:instance'] || entry[SOLID_INSTANCE_FULL]) === instance) return true;
    if (instanceContainer && idOf(entry['solid:instanceContainer'] || entry[SOLID_INSTANCE_CONTAINER_FULL]) === instanceContainer) return true;
    return false;
  };

  for (const key of Object.keys(ti)) {
    const v = ti[key];
    if (Array.isArray(v)) {
      const filtered = v.filter(e => {
        if (matches(e)) { removed++; return false; }
        return true;
      });
      ti[key] = filtered;
    }
  }

  return { typeIndex: ti, removed };
}
