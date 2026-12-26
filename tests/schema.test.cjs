const assert = require('assert');
const s = require('../docs/schema.js');

let n = 0;
function ok(name, fn) { fn(); n++; console.log('ok ' + n + ' - ' + name); }

const SAMPLE = {
  user: { id: 42, name: 'Nour Haddad', email: 'nour@example.com', roles: ['admin', 'editor'], active: true },
  orders: [{ id: 1, total: 19.5, items: [{ sku: 'A-1', qty: 2 }] }]
};

ok('a string becomes type string', () => assert.deepStrictEqual(s.infer('x'), { type: 'string' }));
ok('a whole number becomes integer', () => assert.strictEqual(s.infer(3).type, 'integer'));
ok('a decimal becomes number', () => assert.strictEqual(s.infer(1.5).type, 'number'));
ok('true becomes boolean', () => assert.strictEqual(s.infer(true).type, 'boolean'));
ok('null becomes null', () => assert.strictEqual(s.infer(null).type, 'null'));
ok('an empty object has no required list', () => assert.deepStrictEqual(s.infer({}), { type: 'object', properties: {} }));
ok('object keys are all required in a single sample', () => {
  assert.deepStrictEqual(s.infer({ a: 1, b: 2 }).required, ['a', 'b']);
});
ok('nested objects nest', () => {
  const schema = s.infer(SAMPLE);
  assert.strictEqual(schema.properties.user.type, 'object');
  assert.deepStrictEqual(schema.properties.user.required, ['id', 'name', 'email', 'roles', 'active']);
});
ok('array items are inferred', () => {
  const schema = s.infer(SAMPLE);
  assert.strictEqual(schema.properties.orders.type, 'array');
  assert.strictEqual(schema.properties.orders.items.type, 'object');
});
ok('array of strings', () => {
  assert.deepStrictEqual(s.infer(['a', 'b']), { type: 'array', items: { type: 'string' } });
});
ok('an empty array has empty items', () => assert.deepStrictEqual(s.infer([]), { type: 'array', items: {} }));
ok('mixed numbers merge into number', () => {
  assert.strictEqual(s.infer([1, 2.5]).items.type, 'number');
});
ok('integer only stays integer', () => assert.strictEqual(s.infer([1, 2, 3]).items.type, 'integer'));
ok('mixed types become a union', () => {
  assert.deepStrictEqual(s.infer([1, 'a']).items.type, ['integer', 'string']);
});
ok('null in a list joins the union', () => {
  assert.deepStrictEqual(s.infer(['a', null]).items.type, ['string', 'null']);
});
ok('required across array objects is the intersection', () => {
  const schema = s.infer([{ a: 1, b: 2 }, { a: 3 }]);
  assert.deepStrictEqual(schema.items.required, ['a']);
});
ok('missing keys still appear as properties', () => {
  const schema = s.infer([{ a: 1, b: 2 }, { a: 3 }]);
  assert.deepStrictEqual(Object.keys(schema.items.properties).sort(), ['a', 'b']);
});
ok('the schema carries the draft version', () => {
  assert.strictEqual(s.toSchema({ a: 1 }).$schema, 'https://json-schema.org/draft/2020-12/schema');
});
ok('pascal case handles separators', () => {
  assert.strictEqual(s.pascal('user_profile'), 'UserProfile');
  assert.strictEqual(s.pascal('order-items'), 'OrderItems');
  assert.strictEqual(s.pascal('2fa'), 'N2fa');
});
ok('typescript names the root type', () => {
  const ts = s.toTypeScript(SAMPLE, 'Response');
  assert.ok(ts.includes('export interface Response'));
  assert.ok(ts.includes('user: User;'));
  assert.ok(ts.includes('orders: Order[];'));
});
ok('typescript names the item type from the plural key', () => {
  const ts = s.toTypeScript(SAMPLE, 'Response');
  assert.ok(ts.includes('export interface Order'));
});
ok('typescript marks an optional key from a merged object', () => {
  const ts = s.toTypeScript([{ a: 1, b: 2 }, { a: 3 }], 'Row');
  assert.ok(/a: number;/.test(ts));
  assert.ok(/b\?: number;/.test(ts));
});
ok('typescript handles a nullable value', () => {
  const ts = s.toTypeScript({ note: null }, 'Thing');
  assert.ok(/note: null;/.test(ts));
});
ok('typescript quotes an awkward key', () => {
  const ts = s.toTypeScript({ 'first name': 'Nour' }, 'Person');
  assert.ok(ts.includes('"first name": string;'));
});
ok('a top level array gets a type alias', () => {
  const ts = s.toTypeScript([{ id: 1 }], 'Rows');
  assert.ok(ts.includes('export type Rows = Row[];'));
});
ok('parse reports a bad document', () => {
  const r = s.parse('{nope}');
  assert.strictEqual(r.ok, false);
  assert.ok(r.error);
});
ok('parse returns the value', () => assert.deepStrictEqual(s.parse('{"a":1}').value, { a: 1 }));

console.log('\n' + n + ' checks passed');
