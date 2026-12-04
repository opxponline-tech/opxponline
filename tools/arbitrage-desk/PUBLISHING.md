# Publishing a new scan to the Arbitrage Desk

The line **"Market data as of YYYY-MM-DD (N cards)"** is generated at runtime from the
snapshot file. It is not typed into `index.html`, so there is only one value to update:
`as_of` inside `tools/arbitrage-desk/data/latest.js`.

## What reads the date

- `data/latest.js` sets `window.OPXP_SNAPSHOT` with `as_of`, `scan_id`, and `card_count`.
- `app.js` calls `showDataBanner()` and prints:
  `Market data as of <as_of> (<card_count> cards). Last completed scan, not live, not a prediction.`
- `sw.js` fetches with `cache: no-store`, so a new `latest.js` is used on the next load instead of a copy cached for up to ten minutes.

If the banner is stale, the new snapshot was not committed to `data/latest.js`, or GitHub Pages
has not finished publishing the commit. There is no other date field to edit.

## One command after a scan finishes

```sh
node tools/arbitrage-desk/publish-scan.mjs /path/to/generated/latest.js
```

The script evaluates the generated file in a sandbox, checks that `as_of` is `YYYY-MM-DD`
and that `card_count` is a number, copies it over `data/latest.js`, and prints the date that
will appear on the page. Then commit and push:

```sh
git add tools/arbitrage-desk/data/latest.js
git commit -m "Publish card scan $(date +%F)"
git push origin main
```

## If the scan runs in n8n or CI

Add two steps after the snapshot file is generated:

1. Run `node tools/arbitrage-desk/publish-scan.mjs <generated file>` in the repository checkout.
2. Commit and push `tools/arbitrage-desk/data/latest.js` to `main`.

A GitHub Actions job can do the same with a scheduled workflow and a checkout of
`opxponline-tech/opxponline`. The repository's `GITHUB_TOKEN` can push the commit.

## Verify

1. Open https://opxp.online/tools/arbitrage-desk/ in a normal tab and reload once.
2. Confirm the banner shows the new date and card count.
3. Open the card lookup and search a card that changed in the new scan.

If you changed any shell file (`app.js`, `fee-engine.js`, `index.html`, `tokens.css`),
bump `CACHE_NAME` in `sw.js` (currently `opxp-arbitrage-desk-v4`) so installed copies
replace the old cache.
