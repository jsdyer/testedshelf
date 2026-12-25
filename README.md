# Tested Shelf

[Tested Shelf on CoolCode](https://coolcode.ca/testedshelf/) · [Sources and method](https://coolcode.ca/testedshelf/#method)

Guess how many samples led to recalls, then explore Health Canada’s inspection results by brand, model or product.

<!-- coolcode:guide -->
Pick USB chargers and guess how many of 50 samples led to recalls. Choose Alert to see why model US2018 had a different outcome. Look up a product searches across projects. These targeted checks cannot establish market failure rates or confirm that a particular item is safe.
<!-- /coolcode:guide -->

## Play the shelf

[Try the charger question](https://coolcode.ca/testedshelf/#project=21&shelf=play) or [open the result](https://coolcode.ca/testedshelf/#project=21&shelf=reveal). The [2023–24 USB Chargers table](https://www.canada.ca/en/health-canada/services/consumer-product-safety/reports-publications/industry-professionals/enforcement-summary-report/compliance-verification-project-2023-2024-usb-chargers.html) includes 50 samples. Count rows whose Corrective Action mentions a recall to get 17. Among those 17, four determinations mention failures of both electric strength and blade retention. One other sample has an alert, and 32 have no compliance issues identified.

Each shelf item opens a different inspection project. The other choices are invented whole numbers. Answer a question or skip to the result, then choose an action to see matching records. On the sample grid, select a mark or use the arrow keys to see the model, finding, action and agency links. Marks follow table order starting at row one. [Row 39](https://coolcode.ca/testedshelf/#project=21&shelf=reveal&row=39) is the alert for Power 7. The illustrations represent categories and say nothing about the appearance or safety of a particular model.

Switch to Look up a product for the full index. Choose All samples to clear the current project and search. Earlier project, search and action links still open the lookup directly.

## What the records mean

Selected Health Canada product enforcement tables span 2022–23 to 2025–26. The index covers 41 selected reports. Each mark counts a reported sample. Action labels summarize the response column, while the product card preserves the wording and any notice links from the table.

The footer shows the date the inputs were checked. This is a reviewed snapshot. The date does not imply continuous monitoring. The publisher links, file names and SHA-256 checksums are in [sources.json](sources.json).

## Privacy and navigation

Search, selection and guesses run locally. Reloading clears guesses. The tool uses no cookies or browser storage. A copied link can include the selected sample or your search terms. It omits guesses. The shared CoolCode counter identifies the tool. Following a source link opens the publisher’s site. Fonts are self-hosted with their licences in web/. Use relative paths for assets and keep the final navigation pass in scripts/build.py after generating all pages.

## Expand or customize

1. Edit [web/presets.json](web/presets.json). Append a label and unique matching fragment from the official report URL as a two-element array. The first matching entry opens by default. For example, append `["Mattresses", "2023-2024-mattresses"]` after confirming the report link. New entries use the box illustration unless you add a matching symbol in web/goods.svg and register the slug in web/shelf.mjs. Each question uses the selected report rows, so review the action wording and update fixtures for new choices. Visitors can use the complete index.
2. A preset change needs no network refresh. For a source change, download the official files, check their layout and coverage, calculate each digest with `sha256sum` and edit the URL, file name and digest in sources.json. Advance edition to the actual review date. Install lxml for collection. Check the column headings and action links for each added project. Recheck the fields and validation in scripts/collect.py for a new edition.
3. Run `python3 scripts/collect.py --output /tmp/testedshelf-review.json`. Add `--cache /path/to/files` to read the named files offline. Review changes in counts, any missing values, the worked examples and exact source references before copying the result to web/records.json. Keep earlier releases available in Git. Update dates and examples in web/index.html, tool.json, this guide and the tests as needed.
4. Run the checks below. Preview with `python3 -m http.server 8000 --directory dist`. Check the selected examples and the sources on desktop and mobile. Commit only reviewed inputs, source, tests and documentation. Verify both Git email fields and run `git push origin main`. The Pages workflow builds offline and publishes after tests pass.
5. Verify the live page, then follow the [CoolCode release checklist](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) including guide, metadata and operations checks.

## Checks

The build requires Python 3. Browser checks use Playwright and Chromium.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```
