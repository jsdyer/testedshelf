import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const data = JSON.parse(
  readFileSync(new URL('../web/records.json', import.meta.url), 'utf8'),
);

import {
  find,
  normalize,
  category,
  rounds,
  findingNote,
} from '../web/model.mjs';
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

const presets = JSON.parse(
  readFileSync(new URL('../web/presets.json', import.meta.url), 'utf8'),
);
const games = rounds(presets, data.reports, all);

test('shelf choices are plausible and resolve to the source rows', () => {
  assert.equal(games.length, presets.length);
  const expected = [
    [50, 17, 1],
    [27, 0, 0],
    [27, 5, 0],
    [25, 9, 0],
    [18, 0, 0],
    [38, 3, 2],
  ];
  assert.deepEqual(
    games.map((g) => [g.rows.length, g.totals.r, g.totals.a]),
    expected,
  );
  for (const { id, choices, rows, totals } of games) {
    assert.deepEqual(rows, find(all, '', id));
    assert.equal(new Set(choices).size, 3);
    assert.ok(
      choices.every((x) => Number.isInteger(x) && x >= 0 && x <= rows.length),
    );
    assert.ok(choices.includes(totals.r));
    assert.equal(
      rows.length,
      Object.values(totals).reduce((a, b) => a + b, 0),
    );
    assert.ok(findingNote(rows));
  }
  assert.match(findingNote(games[0].rows), /^4 recalled samples/);
  assert.equal(games[0].rows[38].row, 39);
  assert.equal(games[0].rows[38].code, 'a');
  assert.equal(games[0].rows[38].brand, 'Power 7');
});

test('unknown findings never inherit current narratives', () => {
  assert.equal(findingNote([{ code: 'a', finding: 'Other reason' }]), '');
  assert.equal(findingNote([{ code: 'n', finding: 'Not available' }]), '');
  assert.equal(findingNote([]), '');
});

test('new, repeated and missing presets never fabricate projects', () => {
  const extra = ['Additional', data.reports[0].url];
  const more = rounds(
    [...presets, extra, extra, ['Missing', 'never-matches']],
    data.reports,
    all,
  );
  assert.equal(more.length, presets.length + 1);
  assert.deepEqual(more.at(-1).totals, { r: 3, a: 4, n: 0, o: 11 });
  const one = rounds([extra], data.reports, [{ report: 0, code: 'r' }]);
  assert.deepEqual(one[0].choices, [0, 1]);
});
