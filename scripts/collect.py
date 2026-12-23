"""Re-create a pinned release. Network access is optional with --cache."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


def read_source(item, cache):
    if cache:
        content = (cache / item['file']).read_bytes()
    else:
        with urllib.request.urlopen(item['url'], timeout=90) as response:
            content = response.read(50_000_000)
    if hashlib.sha256(content).hexdigest() != item['sha256']:
        raise ValueError(f"Changed source. Review the edition and checksum for {item['url']}")
    return content


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    manifest = json.loads((ROOT / 'sources.json').read_text())
    items = manifest['sources']
    results = prepare(items, args.cache)
    results['edition'] = manifest['edition']
    args.output.write_text(json.dumps(results, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n')


def prepare(items, cache):
    from lxml import html
    from urllib.parse import urljoin
    reports, rows = [], []
    for num, item in enumerate(items):
        doc = html.fromstring(read_source(item, cache).decode('utf-8-sig'))
        table = doc.xpath('//table')[0]
        for tag in table.xpath('.//sup | .//tfoot'):
            tag.drop_tree()
        entries = table.xpath('.//tr')
        if 'corrective action' not in ' '.join(entries[0].text_content().lower().split()):
            raise ValueError('Unexpected project fields')
        count = 0
        for row in entries[1:]:
            cells = row.xpath('./th | ./td')
            if len(cells) == 1:
                continue
            if len(cells) != 6:
                raise ValueError('Missing cells')
            count += 1
            fields = [' '.join(cell.text_content().split()) for cell in cells]
            links = [urljoin(item['url'], href) for href in row.xpath('.//a/@href') if not href.startswith('#')]
            links = list(dict.fromkeys(h for h in links if h.startswith(('https://recalls-rappels.canada.ca/', 'https://www.canada.ca/', 'https://healthycanadians.gc.ca/'))))
            rows.append([num, count, *fields, links])
        if count != item['count'] or not count:
            raise ValueError(f"Review coverage for {item['url']}")
        reports.append({k: item[k] for k in ('period','name','url','count')})
    return dict(rows=rows, reports=reports)


if __name__ == '__main__':
    main()
