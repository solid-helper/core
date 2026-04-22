/**
 * WebID Profile and Preferences generators.
 *
 * Pure functions — no I/O. Callers write the returned JSON-LD wherever
 * they want (filesystem, HTTP PUT, test fixture).
 */

const FOAF = 'http://xmlns.com/foaf/0.1/';
const SOLID = 'http://www.w3.org/ns/solid/terms#';
const SCHEMA = 'http://schema.org/';
const LDP = 'http://www.w3.org/ns/ldp#';
const PIM = 'http://www.w3.org/ns/pim/space#';

/**
 * Generate a WebID profile as JSON-LD.
 *
 * The person subject (`#me`) is linked to the document via
 * `foaf:isPrimaryTopicOf` and `schema:mainEntityOfPage`, both as the
 * empty-string relative IRI `""` (resolves to the document itself).
 *
 * @param {object} options
 * @param {string} options.webId - Full WebID URI (e.g. https://x.example/alice/profile/card#me)
 * @param {string} options.name - Display name
 * @param {string} options.podUri - Pod root URI
 * @param {string} options.issuer - OIDC issuer URI
 * @returns {object} JSON-LD profile document
 */
export function generateProfile({ webId, name, podUri, issuer }) {
  const pod = podUri.endsWith('/') ? podUri : podUri + '/';

  return {
    '@context': {
      foaf: FOAF,
      solid: SOLID,
      schema: SCHEMA,
      pim: PIM,
      ldp: LDP,
      inbox: { '@id': 'ldp:inbox', '@type': '@id' },
      storage: { '@id': 'pim:storage', '@type': '@id' },
      oidcIssuer: { '@id': 'solid:oidcIssuer', '@type': '@id' },
      preferencesFile: { '@id': 'pim:preferencesFile', '@type': '@id' },
      publicTypeIndex: { '@id': 'solid:publicTypeIndex', '@type': '@id' },
      privateTypeIndex: { '@id': 'solid:privateTypeIndex', '@type': '@id' },
      isPrimaryTopicOf: { '@id': 'foaf:isPrimaryTopicOf', '@type': '@id' },
      mainEntityOfPage: { '@id': 'schema:mainEntityOfPage', '@type': '@id' }
    },
    '@id': webId,
    '@type': ['foaf:Person', 'schema:Person'],
    'foaf:name': name,
    isPrimaryTopicOf: '',
    mainEntityOfPage: '',
    inbox: `${pod}inbox/`,
    storage: pod,
    oidcIssuer: issuer,
    preferencesFile: `${pod}settings/prefs.jsonld`,
    publicTypeIndex: `${pod}settings/publicTypeIndex.jsonld`,
    privateTypeIndex: `${pod}settings/privateTypeIndex.jsonld`
  };
}

/**
 * Generate a preferences file.
 * @param {object} options
 * @param {string} options.webId
 * @param {string} options.podUri
 * @returns {object} JSON-LD preferences document
 */
export function generatePreferences({ webId, podUri }) {
  const pod = podUri.endsWith('/') ? podUri : podUri + '/';

  return {
    '@context': {
      solid: SOLID,
      pim: PIM,
      publicTypeIndex: { '@id': 'solid:publicTypeIndex', '@type': '@id' },
      privateTypeIndex: { '@id': 'solid:privateTypeIndex', '@type': '@id' }
    },
    '@id': `${pod}settings/prefs.jsonld`,
    publicTypeIndex: `${pod}settings/publicTypeIndex.jsonld`,
    privateTypeIndex: `${pod}settings/privateTypeIndex.jsonld`
  };
}
