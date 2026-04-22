import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  generateTypeIndex,
  parseRegistrations,
  findRegistrationsForClass,
  addRegistration,
  removeRegistration
} from '../src/type-index.js';

describe('generateTypeIndex', () => {
  const URI = 'https://example.com/alice/settings/publicTypeIndex.jsonld';

  it('with listed: true → TypeIndex + ListedDocument', () => {
    const ti = generateTypeIndex(URI, { listed: true });
    assert.deepStrictEqual(ti['@type'], ['solid:TypeIndex', 'solid:ListedDocument']);
    assert.strictEqual(ti['@id'], URI);
  });

  it('with listed: false → TypeIndex + UnlistedDocument', () => {
    const ti = generateTypeIndex(URI, { listed: false });
    assert.deepStrictEqual(ti['@type'], ['solid:TypeIndex', 'solid:UnlistedDocument']);
  });

  it('without opts → solid:TypeIndex only (back-compat)', () => {
    const ti = generateTypeIndex(URI);
    assert.strictEqual(ti['@type'], 'solid:TypeIndex');
  });
});

describe('addRegistration', () => {
  const emptyTi = generateTypeIndex(
    'https://example.com/alice/settings/publicTypeIndex.jsonld',
    { listed: true }
  );

  it('appends a registration with instance', () => {
    const { typeIndex, id } = addRegistration(emptyTi, {
      forClass: 'http://www.w3.org/2005/01/wf/flow#Tracker',
      instance: 'https://example.com/alice/public/trackers/work-data.jsonld#this'
    });
    const items = typeIndex['schema:itemListElement'];
    assert.strictEqual(items.length, 1);
    assert.strictEqual(items[0]['@type'], 'solid:TypeRegistration');
    assert.strictEqual(items[0]['@id'], id);
    assert.ok(id.startsWith('#reg-'));
  });

  it('appends a registration with instanceContainer', () => {
    const { typeIndex } = addRegistration(emptyTi, {
      forClass: 'http://example.org#Photo',
      instanceContainer: 'https://example.com/alice/public/photos/'
    });
    const entry = typeIndex['schema:itemListElement'][0];
    assert.strictEqual(entry['solid:instanceContainer']['@id'], 'https://example.com/alice/public/photos/');
  });

  it('does not mutate the input', () => {
    const original = JSON.stringify(emptyTi);
    addRegistration(emptyTi, {
      forClass: 'http://example.org#Foo',
      instance: 'https://example.com/alice/foo.jsonld'
    });
    assert.strictEqual(JSON.stringify(emptyTi), original);
  });

  it('uses the provided id when given', () => {
    const { id } = addRegistration(emptyTi, {
      id: '#my-id',
      forClass: 'http://example.org#X',
      instance: 'https://example.com/alice/x.jsonld'
    });
    assert.strictEqual(id, '#my-id');
  });

  it('throws if forClass is missing', () => {
    assert.throws(() => addRegistration(emptyTi, { instance: 'x' }));
  });

  it('throws if neither instance nor instanceContainer', () => {
    assert.throws(() => addRegistration(emptyTi, { forClass: 'x' }));
  });
});

describe('parseRegistrations', () => {
  it('extracts flat registrations', () => {
    const ti = {
      '@id': 'https://example.com/alice/settings/publicTypeIndex.jsonld',
      '@type': 'solid:TypeIndex',
      'schema:itemListElement': [
        {
          '@id': '#reg-a',
          '@type': 'solid:TypeRegistration',
          'solid:forClass': { '@id': 'http://example.org#Foo' },
          'solid:instance': { '@id': 'https://example.com/alice/foo.jsonld' }
        }
      ]
    };
    const regs = parseRegistrations(ti);
    assert.strictEqual(regs.length, 1);
    assert.strictEqual(regs[0].forClass, 'http://example.org#Foo');
    assert.strictEqual(regs[0].instance, 'https://example.com/alice/foo.jsonld');
  });

  it('handles @graph', () => {
    const ti = {
      '@graph': [
        {
          '@id': '#reg-g',
          'solid:forClass': { '@id': 'http://example.org#Bar' },
          'solid:instanceContainer': { '@id': 'https://example.com/alice/bars/' }
        }
      ]
    };
    const regs = parseRegistrations(ti);
    assert.strictEqual(regs.length, 1);
    assert.strictEqual(regs[0].instanceContainer, 'https://example.com/alice/bars/');
  });

  it('handles expanded IRI keys', () => {
    const ti = {
      '@graph': [
        {
          'http://www.w3.org/ns/solid/terms#forClass': { '@id': 'http://example.org#Expanded' },
          'http://www.w3.org/ns/solid/terms#instance': { '@id': 'https://example.com/alice/e.jsonld' }
        }
      ]
    };
    const regs = parseRegistrations(ti);
    assert.strictEqual(regs[0].forClass, 'http://example.org#Expanded');
  });
});

describe('findRegistrationsForClass', () => {
  it('filters by forClass', () => {
    const ti = addRegistration(
      addRegistration(generateTypeIndex('x'), {
        forClass: 'http://example.org#A',
        instance: 'https://example.com/a.jsonld'
      }).typeIndex,
      { forClass: 'http://example.org#B', instance: 'https://example.com/b.jsonld' }
    ).typeIndex;
    const regs = findRegistrationsForClass(ti, 'http://example.org#A');
    assert.strictEqual(regs.length, 1);
    assert.strictEqual(regs[0].instance, 'https://example.com/a.jsonld');
  });
});

describe('removeRegistration', () => {
  it('removes by instance URL', () => {
    const empty = generateTypeIndex('x');
    const ti1 = addRegistration(empty, {
      forClass: 'http://example.org#A',
      instance: 'https://example.com/a.jsonld'
    }).typeIndex;
    const { typeIndex, removed } = removeRegistration(ti1, { instance: 'https://example.com/a.jsonld' });
    assert.strictEqual(removed, 1);
    assert.strictEqual(typeIndex['schema:itemListElement'].length, 0);
  });

  it('does not remove anything for a non-matching URL', () => {
    const empty = generateTypeIndex('x');
    const ti1 = addRegistration(empty, {
      forClass: 'http://example.org#A',
      instance: 'https://example.com/a.jsonld'
    }).typeIndex;
    const { removed } = removeRegistration(ti1, { instance: 'https://example.com/other.jsonld' });
    assert.strictEqual(removed, 0);
  });
});
