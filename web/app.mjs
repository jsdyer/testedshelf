import {
  $,
  count,
  el,
  link,
  action,
  options,
  share,
  params,
  route,
  start,
} from './ui.mjs';
import { labels, normalize, find, rounds } from './model.mjs';
import { shelf } from './shelf.mjs';
start(async (data) => {
  const presets = await fetch('./presets.json').then((r) => r.json());
  const all = normalize(data),
    p = params(),
    ids = presets.map(([, slug]) =>
      data.reports.findIndex((d) => d.url.includes(slug)),
    );
  const report = $('report'),
    query = $('find');
  let code = '',
    limit = 12;
  options(report, [
    ['', 'All projects'],
    ...data.reports.map((r, i) => [i, r.period + ' · ' + r.name]),
  ]);
  function readSearch(input) {
    code = Object.hasOwn(labels, input.get('action'))
      ? input.get('action')
      : '';
    report.value = input.get('project') ?? '';
    if (report.selectedIndex === -1) report.value = '';
    query.value = input.get('q') || '';
  }
  report.value = '';
  document.querySelector('.skip').onclick = (event) => {
    event.preventDefault();
    $('main').tabIndex = -1;
    $('main').focus();
    $('main').scrollIntoView();
  };
  function choose(id) {
    report.value = id;
    query.value = '';
    code = '';
    draw();
  }
  for (const [i, [title]] of presets.entries()) {
    if (ids[i] === -1) continue;
    const b = action(title, () => choose(ids[i]));
    b.dataset.report = ids[i];
    $('quick').append(b);
  }
  $('reset').onclick = () => choose('');
  query.oninput = () => {
    code = '';
    draw();
  };
  report.onchange = () => {
    code = '';
    draw();
  };
  $('more').onclick = () => {
    limit += 12;
    draw(false);
  };
  share($('share'));
  function card(r) {
    const item = el('article', 'card ' + r.code),
      top = el('div', 'row'),
      indicator = el('div', 'indicator ' + r.code);
    indicator.append(el('span', 'sw', labels[r.code][1]), labels[r.code][0]);
    top.append(indicator, el('small', 'mute', r.project.period));
    item.append(
      top,
      el('h3', '', r.brand),
      el('p', '', r.product),
      el('p', 'finding', r.finding),
      el(
        'p',
        '',
        r.response === 'None' ? 'No corrective action recorded.' : r.response,
      ),
    );
    const dl = el('dl');
    for (const [k, v] of [
      ['Sample from', r.source],
      ['Origin', r.country],
      ['Project', r.project.name],
    ]) {
      dl.append(el('dt', '', k), el('dd', '', v || 'Not stated'));
    }
    const links = el('div', 'links');
    r.links.forEach((url, i) =>
      links.append(
        link(
          url,
          'Official notice' + (r.links.length > 1 ? ' ' + (i + 1) : ''),
        ),
      ),
    );
    links.append(link(r.project.url, 'Report · row ' + r.row));
    item.append(dl, links);
    return item;
  }
  function draw(reset = true) {
    if (reset) limit = 12;
    const project = report.value === '' ? null : data.reports[+report.value],
      samples = find(all, query.value, report.value);
    const filtered = samples.filter((r) => !code || r.code === code);
    route({ project: report.value, q: query.value, action: code });
    for (const b of $('quick').children)
      b.setAttribute('aria-pressed', b.dataset.report === report.value);
    $('title').textContent = project?.name || 'All inspection projects';
    $('original').hidden = !project;
    if (project) $('original').href = project.url;
    $('subset').textContent =
      (project ? project.period : data.reports.length + ' selected reports') +
      ' · ' +
      count(samples.length) +
      ' of ' +
      count(project?.count || all.length) +
      ' samples' +
      (query.value ? ' match your search' : '');
    $('dots').replaceChildren();
    $('dots').className = samples.length > 80 ? 'dense' : '';
    $('actions').replaceChildren();
    for (const [key, [label, icon]] of Object.entries(labels)) {
      const group = samples.filter((r) => r.code === key);
      for (const r of group)
        $('dots').append(
          el(
            'span',
            'dot ' + key + (code && code !== key ? ' faded' : ''),
            icon,
          ),
        );
      const b = action(
        '',
        () => {
          code = key === code ? '' : key;
          draw();
          $('actions')
            .querySelector('.' + key)
            .focus({ preventScroll: true });
        },
        key,
      );
      b.append(
        el('span', 'sw', icon),
        label,
        el('strong', '', count(group.length)),
      );
      b.setAttribute('aria-pressed', code === key);
      b.disabled = !group.length && code !== key;
      $('actions').append(b);
    }
    $('dots').hidden = !samples.length;
    $('dotnote').textContent = samples.length
      ? 'One mark per sample. ' +
        (code
          ? 'Choose the active action again to show all.'
          : 'Select an action to narrow the list.')
      : 'Try a model number or search all projects.';
    $('total').textContent =
      count(filtered.length) +
      (filtered.length === 1 ? ' result' : ' results') +
      (code ? ' · ' + labels[code][0] : '');
    $('cards').replaceChildren(...filtered.slice(0, limit).map(card));
    $('more').hidden = filtered.length <= limit;
    if (!filtered.length) {
      const empty = el(
        'div',
        'bad',
        'No matching sample in this selection. A missing record tells us nothing about safety. ',
      );
      empty.append(
        action(
          'Search all projects',
          () => {
            report.value = '';
            code = '';
            draw();
          },
          'btn',
        ),
      );
      $('cards').append(empty);
    }
  }
  const open = shelf(
    rounds(presets, data.reports, all),
    card,
    (id, filter, search) => {
      if (search) readSearch(search);
      if (id != null) {
        report.value = id;
        query.value = '';
        code = filter;
      }
      draw();
      if (id != null) {
        const target = filter ? $('total') : $('title');
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start' });
      }
    },
  );
  open(p);
  window.addEventListener('hashchange', () => {
    const incoming = params();
    if (['q', 'shelf', 'project', 'action'].some((key) => incoming.has(key)))
      open(incoming);
  });
});
