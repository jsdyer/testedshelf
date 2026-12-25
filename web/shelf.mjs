import { $, el, action, route, share } from './ui.mjs';
import { labels, findingNote } from './model.mjs';

const art = new Set([
  'usb-chargers',
  'kettles-regulations',
  'high-chairs',
  'plush',
  '2025-2026-pacifiers',
  '2024-2025-children-jewellery',
]);

function illustration(slug) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const img = document.createElementNS(ns, 'use');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 96 86');
  img.setAttribute('href', './goods.svg#' + (art.has(slug) ? slug : 'box'));
  svg.append(img);
  return svg;
}

function centreWhenNeeded(node) {
  const box = node.getBoundingClientRect();
  if (box.top < 0 || box.bottom > window.innerHeight)
    node.scrollIntoView({ block: 'center' });
}

export function shelf(games, card, browse) {
  // Keep the keyboard sequence in the same order as the visible controls.
  const narrow = matchMedia('(max-width: 550px)');
  const ticket = $('round').parentElement;
  function arrange() {
    const shop = ticket.parentElement;
    if (narrow.matches) shop.prepend(ticket);
    else shop.append(ticket);
  }
  arrange();
  narrow.addEventListener('change', arrange);
  const answers = new Map();
  let round = games[0];
  let selected;
  const lastRow = new Map();
  const revealed = () => answers.has(round.id);

  function setView(play) {
    $('playMode').setAttribute('aria-pressed', play);
    $('searchMode').setAttribute('aria-pressed', !play);
    $('explorer').hidden = play;
    $('game').hidden = !play;
  }

  function showSearch(id, code, search) {
    $('backToShelf').hidden = !answers.size;
    setView(false);
    browse(id, code, search);
  }

  $('searchMode').onclick = () => showSearch();
  $('backToShelf').onclick = $('playMode').onclick = () => begin(round);
  $('viewAll').onclick = () => showSearch(round.id, '');
  share($('copySample'), () => {
    const target = new URL(location.href);
    const state = new URLSearchParams(target.hash.slice(1));
    state.set('row', round.rows[selected].row);
    target.hash = state;
    return target.href;
  });
  if (!games.length) {
    $('playMode').hidden = true;
    return (p) => showSearch(null, null, p);
  }

  for (const g of games) {
    const b = action('', () => begin(g));
    b.append(
      illustration(g.slug),
      el('span', '', g.title),
      el('span', 'stamp', '✓'),
    );

    $('shelves').append(b);
  }

  function url(row) {
    const state = { project: round.id, shelf: revealed() ? 'reveal' : 'play' };
    if (row != null) state.row = row;
    route(state);
  }

  function select(index, focus = false, save = true) {
    const grid = $('inspect');
    selected = index;
    for (const [i, b] of Array.from(grid.children).entries()) {
      b.setAttribute('aria-pressed', i === index);
      b.tabIndex = i === index ? 0 : -1;
    }
    if (focus) grid.children[index].focus();
    $('position').textContent = index + 1 + ' / ' + round.rows.length;
    const record = round.rows[index];
    $('sample').replaceChildren(card(record));
    if (save) lastRow.set(round.id, record.row);
    url(lastRow.get(round.id));
  }

  function step(offset, focus) {
    const n = round.rows.length;
    select((selected + offset + n) % n, focus);
  }
  $('prevSample').onclick = () => step(-1);
  $('nextSample').onclick = () => step(1);
  $('inspect').onkeydown = (ev) => {
    const cols = getComputedStyle($('inspect')).gridTemplateColumns.split(
      ' ',
    ).length;
    const offset = {
      ArrowUp: -cols,
      ArrowDown: cols,
      ArrowLeft: -1,
      ArrowRight: 1,
    }[ev.key];
    if (!offset) return;
    ev.preventDefault();
    step(offset, true);
  };

  function populate(index) {
    const { name, rows, totals, report, id } = round;
    const guess = answers.get(id);
    const lead =
      guess == null
        ? ''
        : guess === totals.r
          ? 'You got it! '
          : 'You picked ' + guess + '. ';
    $('verdict').textContent =
      lead +
      totals.r +
      ' of ' +
      rows.length +
      (totals.r === 1 ? ' led to a recall.' : ' led to recalls.');
    const example = rows.findIndex((r) => r.code === 'a' || r.code === 'r');
    const note = findingNote(rows);
    $('takeaway').textContent = note;
    $('takeaway').hidden = !note;
    $('evidence').href = report.url;
    $('breakdown').replaceChildren();
    // In the reveal, each action goes directly to the matching data rows.
    for (const key of ['r', 'a', 'o', 'n']) {
      const num = totals[key];
      if (!num) continue;
      const [label, icon] = labels[key];
      const b = action('', () => showSearch(id, key), key);
      const bar = el('span', 'meter');
      bar.style.setProperty('--amount', (100 * num) / rows.length + '%');
      b.append(el('span', 'sw', icon), label, bar, el('strong', '', num), ' →');
      $('breakdown').append(b);
    }
    $('sampleTitle').textContent =
      name + ' · ' + report.period.replace('-', '–');
    $('inspect').replaceChildren(
      ...rows.map((r, i) => {
        const [name, icon] = labels[r.code];
        const b = action(
          icon,
          () => {
            select(i);
            if (
              $('sample').getBoundingClientRect().top >
              window.innerHeight - 150
            )
              $('sample').scrollIntoView({ block: 'center' });
          },
          'dot ' + r.code,
        );
        b.title = 'Row ' + r.row + ' · ' + r.brand + ' · ' + name;
        b.setAttribute('aria-label', b.title);
        return b;
      }),
    );
    select(index < 0 ? Math.max(example, 0) : index, false, index >= 0);
    const next = games.find((g) => !answers.has(g.id));
    $('next').textContent = next
      ? 'Next · ' + next.title + ' →'
      : 'Play again ↻';
    $('next').onclick = () => {
      if (!next) {
        answers.clear();
        lastRow.clear();
      }
      begin(next || games[0]);
    };
  }

  function begin(g, focus = true, row = null) {
    setView(true);
    round = g;
    for (const [i, b] of Array.from($('shelves').children).entries()) {
      const { id } = games[i];
      b.setAttribute('aria-pressed', id === g.id);
      b.querySelector('.stamp').hidden = !answers.has(id);
      b.setAttribute(
        'aria-label',
        games[i].title + (answers.has(id) ? ', answer revealed' : ''),
      );
    }
    $('progress').textContent =
      answers.size + ' of ' + games.length + ' revealed';
    $('period').textContent =
      'Health Canada · ' + g.report.period.replace('-', '–');
    $('round').textContent = g.name;
    $('answer').hidden = $('samples').hidden = !revealed();
    $('guess').hidden = revealed();
    if (revealed()) {
      populate(
        g.rows.findIndex(
          (r) => String(r.row) === (row ?? String(lastRow.get(g.id))),
        ),
      );
    } else {
      $('question').textContent =
        'Of the ' +
        g.rows.length +
        ' samples inspectors checked, how many led to recalls?';
      $('choices').replaceChildren(
        ...g.choices.map((n) => action(n, () => reveal(n))),
      );
      url();
    }
    if (focus) {
      $('round').focus({ preventScroll: true });
      centreWhenNeeded($('round').parentElement);
    }
  }

  function reveal(n) {
    answers.set(round.id, n);
    begin(round);
  }
  $('skipGuess').onclick = () => reveal(null);
  return (params) => {
    const mode = params.get('shelf');
    const target = games.find((g) => String(g.id) === params.get('project'));
    if (
      mode === 'play' ||
      (mode === 'reveal' && target) ||
      !['q', 'project', 'action'].some((name) => params.has(name))
    ) {
      const game = target ?? games[0];
      lastRow.delete(game.id);
      if (mode === 'reveal' && target) answers.set(game.id, null);
      else answers.delete(game.id);
      begin(game, false, params.get('row'));
      if (lastRow.has(game.id))
        requestAnimationFrame(() => {
          $('samples').scrollIntoView({ block: 'start' });
        });
    } else showSearch(null, null, params);
  };
}
