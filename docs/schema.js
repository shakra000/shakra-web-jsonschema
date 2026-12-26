/* schema.js: turn one JSON sample into a JSON Schema and TypeScript types.
   Pure functions, no DOM: the same file runs in the page and in the tests. */
(function (root) {
  function typeOf(value) {
    if (value === null) return 'null';
    if (Array.isArray(value)) return 'array';
    if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'number';
    return typeof value;
  }

  function mergeInto(target, source) {
    // merge two schemas for the same position (used for array items)
    if (!target) return source;
    function typeList(t) { return Array.isArray(t) ? t.slice() : (t ? [t] : []); }
    var types = {};
    typeList(target.type).forEach(function (t) { types[t] = true; });
    typeList(source.type).forEach(function (t) { types[t] = true; });
    var mergedTypes = Object.keys(types);

    var out = { type: mergedTypes.length === 1 ? mergedTypes[0] : mergedTypes };

    if (types.object) {
      var props = {};
      var targetProps = target.properties || {};
      var sourceProps = source.properties || {};
      var keys = {};
      Object.keys(targetProps).forEach(function (k) { keys[k] = true; });
      Object.keys(sourceProps).forEach(function (k) { keys[k] = true; });
      Object.keys(keys).forEach(function (k) {
        if (targetProps[k] && sourceProps[k]) props[k] = mergeInto(targetProps[k], sourceProps[k]);
        else props[k] = targetProps[k] || sourceProps[k];
      });
      out.properties = props;
      // a key is required only if it was in every object we saw
      var targetReq = target.required || [];
      var sourceReq = source.required || [];
      var both = targetReq.filter(function (k) { return sourceReq.indexOf(k) !== -1; });
      if (both.length) out.required = both;
    }

    if (types.array) {
      out.items = mergeInto(target.items || null, source.items || null) || {};
    }

    if (types.integer && types.number) {
      out.type = 'number';
    }

    return out;
  }

  function infer(value) {
    var type = typeOf(value);

    if (type === 'object') {
      var properties = {};
      var keys = Object.keys(value);
      keys.forEach(function (key) { properties[key] = infer(value[key]); });
      var schema = { type: 'object', properties: properties };
      if (keys.length) schema.required = keys.slice();
      return schema;
    }

    if (type === 'array') {
      var items = null;
      value.forEach(function (item) { items = mergeInto(items, infer(item)); });
      return { type: 'array', items: items || {} };
    }

    if (type === 'null') return { type: 'null' };

    return { type: type };
  }

  function toSchema(value) {
    var schema = infer(value);
    return Object.assign({ $schema: 'https://json-schema.org/draft/2020-12/schema' }, schema);
  }

  function pascal(name) {
    var parts = String(name).replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\s+/);
    var out = parts.map(function (p) {
      return p.charAt(0).toUpperCase() + p.slice(1);
    }).join('');
    if (!out) out = 'Value';
    if (/^[0-9]/.test(out)) out = 'N' + out;
    return out;
  }

  function singular(name) {
    var s = String(name);
    if (/ies$/.test(s)) return s.replace(/ies$/, 'y');
    if (/(ses|xes|ches|shes)$/.test(s)) return s.replace(/es$/, '');
    if (/s$/.test(s) && !/ss$/.test(s)) return s.slice(0, -1);
    return s;
  }

  function tsType(schema, name, collected) {
    var type = schema.type;
    if (Array.isArray(type)) {
      var nonNull = type.filter(function (t) { return t !== 'null'; });
      var inner = tsType({ type: nonNull.length === 1 ? nonNull[0] : nonNull, items: schema.items, properties: schema.properties, required: schema.required }, name, collected);
      return type.indexOf('null') !== -1 ? inner + ' | null' : inner;
    }

    if (type === 'object') {
      var interfaceName = pascal(name);
      var lines = [];
      var required = schema.required || [];
      Object.keys(schema.properties || {}).forEach(function (key) {
        var prop = schema.properties[key];
        var optional = required.indexOf(key) === -1 ? '?' : '';
        var safeKey = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
        lines.push('  ' + safeKey + optional + ': ' + tsType(prop, key, collected) + ';');
      });
      collected.push('export interface ' + interfaceName + ' {\n' + lines.join('\n') + '\n}');
      return interfaceName;
    }

    if (type === 'array') {
      var items = schema.items || {};
      var itemName = singular(name);
      var inner = tsType(items, itemName, collected);
      return inner + '[]';
    }

    if (type === 'integer' || type === 'number') return 'number';
    if (type === 'string') return 'string';
    if (type === 'boolean') return 'boolean';
    if (type === 'null') return 'null';
    return 'unknown';
  }

  function toTypeScript(value, rootName) {
    var schema = infer(value);
    var collected = [];
    var rootType = tsType(schema, rootName || 'Root', collected);
    var head = collected.reverse();
    var out = head.join('\n\n');
    if (rootType !== pascal(rootName || 'Root')) {
      out += (out ? '\n\n' : '') + 'export type ' + pascal(rootName || 'Root') + ' = ' + rootType + ';';
    }
    return out + '\n';
  }

  function parse(text) {
    try {
      return { ok: true, value: JSON.parse(text) };
    } catch (e) {
      return { ok: false, error: e && e.message ? e.message : String(e) };
    }
  }

  var api = { infer: infer, toSchema: toSchema, toTypeScript: toTypeScript, parse: parse, pascal: pascal };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Jsonschema = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
