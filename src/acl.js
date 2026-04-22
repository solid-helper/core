/**
 * Web Access Control (WAC) ACL generators.
 *
 * Pure functions — return JSON-LD ACL documents. Callers write them
 * to `.acl` resources (filesystem, HTTP PUT, etc.).
 */

const ACL = 'http://www.w3.org/ns/auth/acl#';
const FOAF = 'http://xmlns.com/foaf/0.1/';

const modes = (...names) => names.map(n => ({ '@id': `acl:${n}` }));

/**
 * Owner has full control; public has read. For containers, only owner gets
 * `acl:default` (children don't inherit public read by default).
 *
 * @param {string} resourceUrl
 * @param {string} ownerWebId
 * @param {boolean} [isContainer=false]
 * @returns {object}
 */
export function generateOwnerAcl(resourceUrl, ownerWebId, isContainer = false) {
  const graph = [
    {
      '@id': '#owner',
      '@type': 'acl:Authorization',
      'acl:agent': { '@id': ownerWebId },
      'acl:accessTo': { '@id': resourceUrl },
      'acl:mode': modes('Read', 'Write', 'Control')
    },
    {
      '@id': '#public',
      '@type': 'acl:Authorization',
      'acl:agentClass': { '@id': 'foaf:Agent' },
      'acl:accessTo': { '@id': resourceUrl },
      'acl:mode': modes('Read')
    }
  ];
  if (isContainer) graph[0]['acl:default'] = { '@id': resourceUrl };
  return { '@context': { acl: ACL, foaf: FOAF }, '@graph': graph };
}

/**
 * Owner-only (no public). For containers, `acl:default` propagates.
 * Single-subject — no @graph wrapper needed.
 * @param {string} resourceUrl
 * @param {string} ownerWebId
 * @param {boolean} [isContainer=true]
 * @returns {object}
 */
export function generatePrivateAcl(resourceUrl, ownerWebId, isContainer = true) {
  const auth = {
    '@context': { acl: ACL, foaf: FOAF },
    '@id': '#owner',
    '@type': 'acl:Authorization',
    'acl:agent': { '@id': ownerWebId },
    'acl:accessTo': { '@id': resourceUrl },
    'acl:mode': modes('Read', 'Write', 'Control')
  };
  if (isContainer) auth['acl:default'] = { '@id': resourceUrl };
  return auth;
}

/**
 * Inbox: owner full control, public append. Always a container; default
 * propagates so contents inherit the same rules.
 * @param {string} resourceUrl
 * @param {string} ownerWebId
 * @returns {object}
 */
export function generateInboxAcl(resourceUrl, ownerWebId) {
  return {
    '@context': { acl: ACL, foaf: FOAF },
    '@graph': [
      {
        '@id': '#owner',
        '@type': 'acl:Authorization',
        'acl:agent': { '@id': ownerWebId },
        'acl:accessTo': { '@id': resourceUrl },
        'acl:default': { '@id': resourceUrl },
        'acl:mode': modes('Read', 'Write', 'Control')
      },
      {
        '@id': '#public',
        '@type': 'acl:Authorization',
        'acl:agentClass': { '@id': 'foaf:Agent' },
        'acl:accessTo': { '@id': resourceUrl },
        'acl:default': { '@id': resourceUrl },
        'acl:mode': modes('Append')
      }
    ]
  };
}

/**
 * Public folder: owner full control, public read with inheritance.
 * Used for `/public/` folders where contents are publicly readable.
 * @param {string} resourceUrl
 * @param {string} ownerWebId
 * @returns {object}
 */
export function generatePublicFolderAcl(resourceUrl, ownerWebId) {
  return {
    '@context': { acl: ACL, foaf: FOAF },
    '@graph': [
      {
        '@id': '#owner',
        '@type': 'acl:Authorization',
        'acl:agent': { '@id': ownerWebId },
        'acl:accessTo': { '@id': resourceUrl },
        'acl:default': { '@id': resourceUrl },
        'acl:mode': modes('Read', 'Write', 'Control')
      },
      {
        '@id': '#public',
        '@type': 'acl:Authorization',
        'acl:agentClass': { '@id': 'foaf:Agent' },
        'acl:accessTo': { '@id': resourceUrl },
        'acl:default': { '@id': resourceUrl },
        'acl:mode': modes('Read')
      }
    ]
  };
}
