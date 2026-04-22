import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  generateOwnerAcl,
  generatePrivateAcl,
  generateInboxAcl,
  generatePublicFolderAcl
} from '../src/acl.js';

const URL = 'https://example.com/alice/public/';
const WEBID = 'https://example.com/alice/profile/card.jsonld#me';

describe('generateOwnerAcl', () => {
  it('non-container: no acl:default', () => {
    const acl = generateOwnerAcl(URL + 'file', WEBID, false);
    const owner = acl['@graph'].find(a => a['@id'] === '#owner');
    assert.strictEqual(owner['acl:default'], undefined);
  });

  it('container: only owner gets acl:default', () => {
    const acl = generateOwnerAcl(URL, WEBID, true);
    const owner = acl['@graph'].find(a => a['@id'] === '#owner');
    const pub = acl['@graph'].find(a => a['@id'] === '#public');
    assert.strictEqual(owner['acl:default']['@id'], URL);
    assert.strictEqual(pub['acl:default'], undefined);
  });

  it('owner has Read/Write/Control', () => {
    const acl = generateOwnerAcl(URL, WEBID, false);
    const owner = acl['@graph'].find(a => a['@id'] === '#owner');
    const modeIds = owner['acl:mode'].map(m => m['@id']);
    assert.deepStrictEqual(modeIds, ['acl:Read', 'acl:Write', 'acl:Control']);
  });

  it('public has Read only', () => {
    const acl = generateOwnerAcl(URL, WEBID, false);
    const pub = acl['@graph'].find(a => a['@id'] === '#public');
    const modeIds = pub['acl:mode'].map(m => m['@id']);
    assert.deepStrictEqual(modeIds, ['acl:Read']);
  });
});

describe('generatePrivateAcl', () => {
  it('flat single subject — no @graph', () => {
    const acl = generatePrivateAcl(URL, WEBID);
    assert.strictEqual(acl['@graph'], undefined);
    assert.strictEqual(acl['@id'], '#owner');
    assert.strictEqual(acl['@type'], 'acl:Authorization');
  });

  it('owner has Read/Write/Control', () => {
    const acl = generatePrivateAcl(URL, WEBID);
    const modeIds = acl['acl:mode'].map(m => m['@id']);
    assert.deepStrictEqual(modeIds, ['acl:Read', 'acl:Write', 'acl:Control']);
  });

  it('container: includes acl:default', () => {
    const acl = generatePrivateAcl(URL, WEBID, true);
    assert.strictEqual(acl['acl:default']['@id'], URL);
  });

  it('non-container: no acl:default', () => {
    const acl = generatePrivateAcl(URL, WEBID, false);
    assert.strictEqual(acl['acl:default'], undefined);
  });
});

describe('generateInboxAcl', () => {
  it('owner full, public Append, both with acl:default', () => {
    const acl = generateInboxAcl(URL, WEBID);
    const pub = acl['@graph'].find(a => a['@id'] === '#public');
    assert.strictEqual(pub['acl:mode'][0]['@id'], 'acl:Append');
    assert.strictEqual(pub['acl:default']['@id'], URL);
  });
});

describe('generatePublicFolderAcl', () => {
  it('owner full inheriting, public Read inheriting', () => {
    const acl = generatePublicFolderAcl(URL, WEBID);
    const pub = acl['@graph'].find(a => a['@id'] === '#public');
    assert.strictEqual(pub['acl:mode'][0]['@id'], 'acl:Read');
    assert.strictEqual(pub['acl:default']['@id'], URL);
  });
});
