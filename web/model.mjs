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
