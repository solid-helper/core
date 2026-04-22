import { describe, it } from 'node:test';
import assert from 'node:assert';
import { generateProfile, generatePreferences } from '../src/profile.js';

describe('generateProfile', () => {
  const opts = {
    webId: 'https://example.com/alice/profile/card.jsonld#me',
    name: 'Alice',
    podUri: 'https://example.com/alice/',
    issuer: 'https://example.com/'
  };

  it('returns JSON-LD with expected predicates', () => {
    const p = generateProfile(opts);
    assert.strictEqual(p['@id'], opts.webId);
    assert.ok(p['@type'].includes('foaf:Person'));
    assert.ok(p['@type'].includes('schema:Person'));
    assert.strictEqual(p['foaf:name'], 'Alice');
    assert.strictEqual(p['storage'], 'https://example.com/alice/');
    assert.strictEqual(p['oidcIssuer'], 'https://example.com/');
    assert.strictEqual(p['publicTypeIndex'], 'https://example.com/alice/settings/publicTypeIndex.jsonld');
    assert.strictEqual(p['privateTypeIndex'], 'https://example.com/alice/settings/privateTypeIndex.jsonld');
  });

  it('uses "" relative IRI for isPrimaryTopicOf and mainEntityOfPage', () => {
    const p = generateProfile(opts);
    assert.strictEqual(p['isPrimaryTopicOf'], '');
    assert.strictEqual(p['mainEntityOfPage'], '');
  });

  it('normalises podUri to end with /', () => {
    const p = generateProfile({ ...opts, podUri: 'https://example.com/alice' });
    assert.ok(p['storage'].endsWith('/'));
    assert.ok(p['preferencesFile'].startsWith('https://example.com/alice/settings/'));
  });
});

describe('generatePreferences', () => {
  it('returns preferences JSON-LD with type index pointers', () => {
    const p = generatePreferences({
      webId: 'https://example.com/alice/profile/card.jsonld#me',
      podUri: 'https://example.com/alice/'
    });
    assert.strictEqual(p['@id'], 'https://example.com/alice/settings/prefs.jsonld');
    assert.strictEqual(p['publicTypeIndex'], 'https://example.com/alice/settings/publicTypeIndex.jsonld');
    assert.strictEqual(p['privateTypeIndex'], 'https://example.com/alice/settings/privateTypeIndex.jsonld');
  });
});
