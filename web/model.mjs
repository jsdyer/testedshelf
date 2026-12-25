export const labels = {
  n: ['No action listed', '–'],
  r: ['Recall', '↺'],
  a: ['Alert', '!'],
  o: ['Other action', '+'],
};
export function category(v) {
  return /^none$/i.test(v)
    ? 'n'
    : /recall/i.test(v)
      ? 'r'
      : /alert/i.test(v)
        ? 'a'
        : 'o';
}
const clean = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
export function normalize(data) {
  return data.rows.map(
    ([
      report,
      row,
      brand,
      product,
      source,
      country,
      finding,
      response,
      links,
    ]) => {
      const project = data.reports[report],
        code = category(response);
      return {
        report,
        row,
        brand,
        product,
        source,
        country,
        finding,
        response,
        links,
        project,
        code,
        key: [brand, product, source, country, project.name]
          .map(clean)
          .join(' '),
      };
    },
  );
}
export function find(all, q, report) {
  const words = q.split(/\s+/).map(clean).filter(Boolean);
  return all.filter(
    (r) =>
      (report === '' || r.report === Number(report)) &&
      words.every((w) => r.key.includes(w)),
  );
}

// A shelf can also include projects added to presets.json in a later edition.
export function rounds(presets, reports, all) {
  const seen = new Set();
  const result = [];
  for (const [title, slug] of presets) {
    const id = reports.findIndex((r) => r.url.includes(slug));
    if (id === -1 || seen.has(id)) continue;
    const rows = find(all, '', id);
    if (!rows.length) continue;
    seen.add(id);
    const totals = Object.fromEntries(Object.keys(labels).map((k) => [k, 0]));
    for (const r of rows) totals[r.code]++;
    const n = rows.length;
    // Guesses are invented, bounded whole numbers. Always include the observed total.
    const guesses = [
      totals.r,
      id % 3 ? Math.round(n / 12) : 0,
      Math.round(n / 3),
      Math.round(n / 2),
      0,
      n,
    ];
    const choices = [...new Set(guesses)].slice(0, 3).sort((a, b) => a - b);
    const name =
      slug === '2024-2025-children-jewellery' ? 'Children’s jewellery' : title;
    result.push({
      title,
      name,
      slug,
      id,
      rows,
      totals,
      choices,
      report: reports[id],
    });
  }
  return result;
}

// Only explain a finding if it still matches the selected table on refresh.
export function findingNote(rows) {
  const actions = rows.filter((r) => r.code !== 'n');
  if (
    !actions.length &&
    rows.length &&
    rows.every((r) => r.finding === 'No compliance issues detected')
  )
    return 'Inspectors reported no compliance issues in this sample group.';
  if (!actions.length) return '';
  const match = (pattern) => actions.every((r) => pattern.test(r.finding));
  if (match(/^Did not meet .*small parts requirement/))
    return 'Every action here involved a toy that failed the small parts test.';
  if (match(/^Did not meet .*entrapment requirement/))
    return 'Every action here involved an entrapment issue.';
  if (match(/^Did not meet the allowable lead concentration requirement/))
    return 'The same lead requirement appears in every finding that led to action.';
  if (match(/^Failed to meet the (electric strength|blade retention)/)) {
    const both = actions.filter(
      (r) =>
        r.code === 'r' &&
        r.finding.includes('electric strength and blade retention'),
    );
    if (both.length)
      return (
        both.length +
        ' recalled ' +
        (both.length === 1 ? 'sample failed' : 'samples failed') +
        ' both the electric strength test and the plug blade retention test.'
      );
  }
  return '';
}
