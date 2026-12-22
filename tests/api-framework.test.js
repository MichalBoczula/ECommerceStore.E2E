import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { compareResponse, comparisonTable, responseField } from '../support/api-checks.js';
import { apiProjects } from '../support/api-projects.js';
import { observeCatalog } from '../support/catalog-network.js';

function row(Field, Check, Expected = '') {
  return { Field, Check, Expected };
}

test('existing Users comparisons keep JSON types, escaped pointers and scenario variables', () => {
  const response = {
    status: 200, mediaType: 'application/json',
    body: { id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', name: 'Alex', 'a/b': { '~key': null }, items: [] },
  };
  const checks = compareResponse(response, [
    row('status', 'equals', '200'), row('mediaType', 'equals', '"application/json"'),
    row('/name', 'equals', '"{{name}}"'), row('/id', 'uuid'), row('/name', 'non-empty'),
    row('/a~1b/~0key', 'equals', 'null'), row('/items', 'equals', '[]'),
    row('/missing', 'equals', 'null'), row('status', 'equals', '"200"'),
  ], value => value.replace('{{name}}', 'Alex'));
  assert.deepEqual(checks.map(c => c.passed), [true, true, true, true, true, true, true, false, false]);
  assert.match(comparisonTable(checks), /\[missing\]\tfailed/);
  assert.match(comparisonTable(checks), /200\t200\tpassed/);
  assert.equal(responseField(response, '/id'), response.body.id);
});

test('compare root and nested arrays, including empty and invalid shapes', () => {
  const check = (body, op, expected) => compareResponse({ body }, [row('body', op, expected)])[0].passed;
  assert.equal(check([], 'equals', '[]'), true);
  assert.equal(check(null, 'equals', '[]'), false);
  assert.equal(check(['a'], 'length', '1'), true);
  assert.equal(check([], 'length', '1'), false);
  assert.equal(check('a', 'length', '1'), false);
  assert.equal(check([1, 2], 'max-length', '2'), true);
  assert.equal(check([1, 2, 3], 'max-length', '2'), false);
  assert.equal(check([], 'max-length', '2'), true);
  assert.throws(() => check([], 'length', '-1'), /nonnegative/);
  assert.throws(() => check([], 'max-length', '"2"'), /nonnegative/);
  assert.throws(() => compareResponse({}, []), /at least one/);
  assert.equal(compareResponse({ body: { list: [] } }, [row('/list', 'length', '0')])[0].passed, true);
});

test('sequence compares the complete ordered projection with exact types and tie breakers', () => {
  const first = { name: 'A', id: 1, extra: true };
  const second = { name: 'A', id: 2 };
  const expected = '{"fields":["/name","/id"],"rows":[["A",1],["A",2]]}';
  const matches = body => compareResponse({ body }, [row('body', 'sequence', expected)])[0].passed;
  assert.ok(matches([first, second]));
  for (const invalid of [[second, first], [first], [], null, [first, { name: 'A' }], [first, first]]) {
    assert.equal(matches(invalid), false);
  }
  assert.throws(() => compareResponse({ body: [] }, [row('body', 'sequence', '{"fields":["/id"],"rows":[[]]}')]), /tuples/);
});

test('each API project selects its own service directory and origin', () => {
  const [users, products] = apiProjects({ E2E_USERS_API_URL: 'https://users.example' });
  assert.equal(users.use.baseURL, 'https://users.example');
  assert.equal(products.use.baseURL, undefined);
  assert.equal(products.metadata.apiUrlVariable, 'E2E_PRODUCTS_API_URL');
  assert.equal(products.testMatch, '**/features/products/**/*.feature.spec.js');
  assert.ok(products.grep.test('@api @products'));
  assert.ok(!products.grep.test('@catalog'));
});

test('catalog evidence only contains safe route labels and outcomes', () => {
  const page = new EventEmitter();
  const finish = observeCatalog(page);
  const request = () => ({ resourceType: () => 'fetch', url: () => 'https://private.example/api/mobile-phones?private=1' });
  const a = request(), b = request(), c = request();
  for (const req of [a, b, c]) page.emit('request', req);
  page.emit('response', { request: () => a, status: () => 503 });
  page.emit('requestfailed', b);
  assert.deepEqual(finish(), [
    { route: 'mobile-phones', status: 503 },
    { route: 'mobile-phones', status: 'failed' },
    { route: 'mobile-phones', status: 'pending' },
  ]);
  assert.equal(page.listenerCount('request'), 0);
});
