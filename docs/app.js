(function () {
  var input = document.getElementById('input');
  var schemaOut = document.getElementById('schema');
  var typesOut = document.getElementById('types');
  var rootNameEl = document.getElementById('rootname');
  var summaryEl = document.getElementById('summary');
  var statusEl = document.getElementById('status');
  var schemaPrint = document.getElementById('schema-print');
  var typesPrint = document.getElementById('types-print');
  var copySchema = document.getElementById('copy-schema');
  var copyTypes = document.getElementById('copy-types');

  var SAMPLE = JSON.stringify({
    user: {
      id: 42,
      name: 'Nour Haddad',
      email: 'nour@example.com',
      roles: ['admin', 'editor'],
      active: true
    },
    orders: [
      { id: 1, total: 19.5, items: [{ sku: 'A-1', qty: 2 }] },
      { id: 2, total: 4, items: [{ sku: 'B-7', qty: 1 }] }
    ],
    note: null
  }, null, 2);

  function typeLabel(schema) {
    if (!schema || typeof schema !== 'object') return 'unknown';
    if (Array.isArray(schema.type)) return schema.type.join(' | ');
    if (schema.type === 'array') return typeLabel(schema.items || {}) + '[]';
    return schema.type || 'unknown';
  }

  function pathList(schema, prefix, out) {
    if (!schema || typeof schema !== 'object') return out;
    var type = schema.type;
    if (type === 'object') {
      var required = schema.required || [];
      Object.keys(schema.properties || {}).forEach(function (key) {
        var path = prefix ? prefix + '.' + key : key;
        var prop = schema.properties[key];
        if (prop.type === 'object') {
          pathList(prop, path, out);
        } else if (prop.type === 'array' && prop.items && prop.items.type === 'object') {
          out.push(path + '[]  object');
          pathList(prop.items, path + '[]', out);
        } else {
          out.push(path + '  ' + typeLabel(prop) + (required.indexOf(key) === -1 ? '  (optional)' : ''));
        }
      });
      return out;
    }
    if (type === 'array') {
      out.push((prefix || 'items') + '  ' + typeLabel(schema));
      return out;
    }
    out.push((prefix || 'value') + '  ' + typeLabel(schema));
    return out;
  }

  function countKeys(schema) {
    if (!schema || typeof schema !== 'object') return 0;
    if (schema.type === 'object') {
      return Object.keys(schema.properties || {}).reduce(function (sum, key) {
        return sum + 1 + countKeys(schema.properties[key]);
      }, 0);
    }
    if (schema.type === 'array') return countKeys(schema.items);
    return 0;
  }

  function render() {
    var text = input.value;
    if (!text.trim()) {
      summaryEl.textContent = 'Nothing pasted yet.';
      schemaOut.value = '';
      typesOut.value = '';
      schemaPrint.textContent = '';
      typesPrint.textContent = '';
      statusEl.textContent = '';
      copySchema.disabled = true;
      copyTypes.disabled = true;
      return;
    }

    var parsed = Jsonschema.parse(text);
    if (!parsed.ok) {
      summaryEl.textContent = 'That is not valid JSON yet.';
      schemaOut.value = '';
      typesOut.value = '';
      schemaPrint.textContent = '';
      typesPrint.textContent = '';
      statusEl.textContent = 'The parser says: ' + parsed.error + '. This page reads valid JSON only; if the JSON came out of a chat with a code fence or single quotes, fix it first.';
      copySchema.disabled = true;
      copyTypes.disabled = true;
      return;
    }

    var rootName = (rootNameEl.value || 'Root').trim() || 'Root';
    var schema = Jsonschema.toSchema(parsed.value);
    var types = Jsonschema.toTypeScript(parsed.value, rootName);

    schemaOut.value = JSON.stringify(schema, null, 2);
    typesOut.value = types;
    schemaPrint.textContent = pathList(schema, '', []).join('\n');
    typesPrint.textContent = types;
    copySchema.disabled = false;
    copyTypes.disabled = false;

    var keys = countKeys(schema);
    var kind = Array.isArray(parsed.value) ? 'array' : (parsed.value === null ? 'null' : typeof parsed.value);
    var top = Array.isArray(parsed.value) ? parsed.value.length + ' items' : (kind === 'object' ? Object.keys(parsed.value).length + ' keys' : 'one value');
    summaryEl.textContent = kind + ' · ' + top + ' · ' + keys + ' fields written down';
    statusEl.textContent = 'Built from this one sample: required means it was present here, not that it is always there.';
  }

  function wireCopy(button, field) {
    button.addEventListener('click', function () {
      if (!field.value) return;
      function done() {
        var old = button.textContent;
        button.textContent = 'Copied';
        setTimeout(function () { button.textContent = old; }, 1600);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(field.value).then(done, function () { field.select(); });
      } else {
        field.select();
      }
    });
  }

  document.getElementById('sample').addEventListener('click', function () {
    input.value = SAMPLE;
    input.scrollTop = 0;
    schemaOut.scrollTop = 0;
    typesOut.scrollTop = 0;
    render();
    input.focus();
  });

  document.getElementById('clear').addEventListener('click', function () {
    input.value = '';
    render();
    input.focus();
  });

  wireCopy(copySchema, schemaOut);
  wireCopy(copyTypes, typesOut);

  input.addEventListener('input', render);
  rootNameEl.addEventListener('input', render);
  render();
})();
