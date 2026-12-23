import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const data = JSON.parse(
  readFileSync(new URL('../web/records.json', import.meta.url), 'utf8'),
);

import { find, normalize, category } from '../web/model.mjs';
const all = normalize(data);
test('project and response counts reconcile', () => {
  for (const [i, p] of data.reports.entries())
    assert.equal(find(all, '', i).length, p.count);
  const usb = find(
    all,
    '',
    data.reports.findIndex((x) => x.name === 'USB Chargers'),
  );
  assert.equal(usb.length, 50);
  assert.equal(usb.filter((x) => x.code === 'r').length, 17);
  assert.equal(usb.filter((x) => x.code === 'n').length, 32);
  const r = find(usb, 'us-2018', '')[0];
  assert.equal(r.code, 'a');
  assert.match(r.links[0], /^https:\/\/recalls-rappels.canada.ca/);
  assert.equal(category('Stop sale'), 'o');
});
test('an additional product remains searchable across projects', () => {
  const x = normalize({
    ...data,
    rows: [
      ...data.rows,
      [0, 1000, 'Ëxample', 'ZX-9000', '', '', '', 'None', []],
    ],
  });
  assert.equal(find(x, 'example zx9000', '').length, 1);
});
