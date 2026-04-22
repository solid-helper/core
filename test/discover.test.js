import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  findPublicTypeIndex,
  findPrivateTypeIndex,
  findStorage,
  findInbox,
  findPreferencesFile,
  findOidcIssuer
} from '../src/discover.js';

const WEBID = 'https://example.com/alice/profile/card.jsonld#me';

describe('discover — compact form', () => {
  const profile = {
    '@id': WEBID,
    publicTypeIndex: 'https://example.com/alice/settings/publicTypeIndex.jsonld',
    privateTypeIndex: 'https://example.com/alice/settings/privateTypeIndex.jsonld',
    storage: 'https://example.com/alice/',
    inbox: 'https://example.com/alice/inbox/',
    preferencesFile: 'https://example.com/alice/settings/prefs.jsonld',
    oidcIssuer: 'https://example.com/'
  };

  it('finds publicTypeIndex', () => {
    assert.strictEqual(findPublicTypeIndex(profile, WEBID), profile.publicTypeIndex);
  });
  it('finds privateTypeIndex', () => {
    assert.strictEqual(findPrivateTypeIndex(profile, WEBID), profile.privateTypeIndex);
  });
  it('finds storage', () => {
    assert.strictEqual(findStorage(profile, WEBID), profile.storage);
  });
  it('finds inbox', () => {
    assert.strictEqual(findInbox(profile, WEBID), profile.inbox);
  });
  it('finds preferencesFile', () => {
    assert.strictEqual(findPreferencesFile(profile, WEBID), profile.preferencesFile);
  });
  it('finds oidcIssuer', () => {
    assert.strictEqual(findOidcIssuer(profile, WEBID), profile.oidcIssuer);
  });
});

describe('discover — prefixed form', () => {
  const profile = {
    '@id': WEBID,
    'solid:publicTypeIndex': { '@id': 'https://example.com/alice/settings/publicTypeIndex.jsonld' },
    'pim:storage': { '@id': 'https://example.com/alice/' }
  };

  it('finds predicate with solid: prefix', () => {
    assert.strictEqual(findPublicTypeIndex(profile, WEBID), 'https://example.com/alice/settings/publicTypeIndex.jsonld');
  });
  it('finds pim:storage', () => {
    assert.strictEqual(findStorage(profile, WEBID), 'https://example.com/alice/');
  });
});

describe('discover — expanded IRI form', () => {
  const profile = {
    '@id': WEBID,
    'http://www.w3.org/ns/solid/terms#publicTypeIndex': {
      '@id': 'https://example.com/alice/settings/publicTypeIndex.jsonld'
    }
  };

  it('finds expanded IRI key', () => {
    assert.strictEqual(findPublicTypeIndex(profile, WEBID), 'https://example.com/alice/settings/publicTypeIndex.jsonld');
  });
});

describe('discover — @graph form', () => {
  const profile = {
    '@graph': [
      { '@id': 'https://example.com/alice/profile/card.jsonld', foaf: 'stuff' },
      { '@id': WEBID, publicTypeIndex: 'https://example.com/alice/settings/publicTypeIndex.jsonld' }
    ]
  };

  it('finds the #me node inside @graph', () => {
    assert.strictEqual(findPublicTypeIndex(profile, WEBID), 'https://example.com/alice/settings/publicTypeIndex.jsonld');
  });
});

describe('discover — missing predicate', () => {
  it('returns null', () => {
    assert.strictEqual(findPublicTypeIndex({ '@id': WEBID }, WEBID), null);
  });
});
