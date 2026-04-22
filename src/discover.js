/**
 * Discovery helpers — extract pointers from a WebID profile document.
 *
 * All functions are pure and accept a JSON-LD profile as input.
 * They tolerate the three shapes commonly seen in the wild:
 *   - compact ("publicTypeIndex": "url")
 *   - prefixed ("solid:publicTypeIndex": ...)
 *   - expanded ("http://www.w3.org/ns/solid/terms#publicTypeIndex": ...)
 */

const SOLID = 'http://www.w3.org/ns/solid/terms#';
const PIM = 'http://www.w3.org/ns/pim/space#';
const LDP = 'http://www.w3.org/ns/ldp#';

function idOf(v) {
  if (!v) return null;
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return idOf(v[0]);
  if (typeof v === 'object' && v['@id']) return v['@id'];
  return null;
}

function pickMe(profile, webId) {
  if (!profile) return null;
  if (Array.isArray(profile['@graph'])) {
    return profile['@graph'].find(n => n['@id'] === webId) || profile;
  }
  return profile;
}

function getOne(node, ...keys) {
  if (!node) return null;
  for (const k of keys) {
    if (node[k] !== undefined) return idOf(node[k]);
  }
  return null;
}

/**
 * Find the publicTypeIndex URL on a WebID profile.
 * @param {object} profile - Parsed WebID JSON-LD
 * @param {string} webId - Full WebID URI
 * @returns {string|null}
 */
export function findPublicTypeIndex(profile, webId) {
  const me = pickMe(profile, webId);
  return getOne(me,
    'publicTypeIndex',
    'solid:publicTypeIndex',
    `${SOLID}publicTypeIndex`
  );
}

/**
 * Find the privateTypeIndex URL on a WebID profile.
 */
export function findPrivateTypeIndex(profile, webId) {
  const me = pickMe(profile, webId);
  return getOne(me,
    'privateTypeIndex',
    'solid:privateTypeIndex',
    `${SOLID}privateTypeIndex`
  );
}

/**
 * Find the pim:storage URL (pod root).
 */
export function findStorage(profile, webId) {
  const me = pickMe(profile, webId);
  return getOne(me, 'storage', 'pim:storage', `${PIM}storage`);
}

/**
 * Find the ldp:inbox URL.
 */
export function findInbox(profile, webId) {
  const me = pickMe(profile, webId);
  return getOne(me, 'inbox', 'ldp:inbox', `${LDP}inbox`);
}

/**
 * Find the pim:preferencesFile URL.
 */
export function findPreferencesFile(profile, webId) {
  const me = pickMe(profile, webId);
  return getOne(me, 'preferencesFile', 'pim:preferencesFile', `${PIM}preferencesFile`);
}

/**
 * Find the solid:oidcIssuer URL.
 */
export function findOidcIssuer(profile, webId) {
  const me = pickMe(profile, webId);
  return getOne(me, 'oidcIssuer', 'solid:oidcIssuer', `${SOLID}oidcIssuer`);
}
