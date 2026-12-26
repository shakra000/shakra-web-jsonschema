# JSON sample to schema and TypeScript

من عيّنة JSON وحدة: بتاخد JSON Schema تتحقق فيها وTypeScript types تشتغل عليها، مبنيين على الشكل اللي بالعيّنة.

Paste one JSON sample and get the shape written down: a JSON Schema to validate the next reply with, and TypeScript types to compile against. Useful when the sample is what an AI chat handed you and you need to know what you are dealing with.

**[Try it in the browser](https://shakra000.github.io/shakra-web-jsonschema/)** — nothing is uploaded, no account, no key.

## What it does

- Reads the sample and infers a type for every field: `string`, `integer`, `number`, `boolean`, `null`, `object`, `array`.
- An array of objects is merged: a key is `required` only if every element had it, and a key some elements lacked is still listed, so you can see it exists.
- Mixed numbers (`1` and `2.5`) become `number`; mixed types become a union (`["integer", "string"]`); `null` in a list joins the union.
- Writes a JSON Schema (draft 2020-12) and TypeScript interfaces, naming nested types from their keys (`orders` becomes `Order`).

## What it does not do

- One sample is not a specification. A field that happened to be missing is not marked required anywhere; a field that was `null` this time is typed `null`; a number today could be a string tomorrow.
- No formats, patterns, enums or limits: no `format: email`, no `maxLength`, no "one of these values". Those are decisions about your data.
- Empty arrays and empty objects come out as `{}` because there was nothing inside to describe.
- The page uses the browser's JSON parser, so integers above 2^53 lose precision.

## Tests

```bash
node tests/schema.test.cjs
```

## Licence

MIT. Copyright (c) 2026 Majida Shakra.
