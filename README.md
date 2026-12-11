# Meridian Commerce: sales dashboard built on Mazer

A customised version of [Mazer](https://github.com/zuramai/mazer) (MIT), a Bootstrap 5 admin template.
The demo profile dashboard is replaced by a sales operations dashboard in which every
figure comes from a JSON data source. The store and all its data are fictional.

The original template README is in [README_MAZER.md](README_MAZER.md).

## Setup

Requires Node 18 or newer and Yarn 1.

```bash
yarn install
yarn dev       # development server, http://localhost:5173
yarn build     # production build into dist/
yarn preview   # serve the production build
yarn test      # unit tests (Node's built-in test runner)
```

Serve the pages over HTTP. Opening them with `file://` will not work because the browser
blocks `fetch` and ES modules there.

## What changed

| Area | Change |
| --- | --- |
| Theme | Primary colour changed to teal in the SCSS variables, light and dark |
| Dashboard (`src/index.html`) | KPI cards, revenue chart, channel donut, orders table, top products, activity feed |
| Interactions | 3/6/12 month range, search, status filter, sorting, pagination, order modal, CSV export, refresh |
| States | Loading placeholders, error with retry, empty results |
| Responsive | Order rows become cards below 768px |
| Navigation and brand | Section links in the sidebar, new logo and footer |

The other Mazer pages are kept under "Template reference" in the sidebar.

## How it works

```
data.json ─▶ data.js ─▶ main.js (state + events) ─▶ logic.js  (calculations)
             fetch,                              ├▶ render.js (HTML)
             validate                            └▶ charts.js (ApexCharts)
```

Files are in `src/assets/static/js/dashboard/`; `format.js` handles escaping and
locale-aware formatting. Page styles are in `src/assets/scss/pages/meridian.scss`.

- **Revenue** is the sum of the channel values of each month in the selected range.
- **Average order value** is revenue divided by orders.
- **Conversion rate** is orders divided by visitors.
- **Trends** compare the selected months with the same number of months before them.
  If there is not enough history, the card says so instead of showing a percentage.
- **Recent orders** is a sample list, separate from the monthly totals. The date range
  does not filter it, and the two are not expected to add up.
- **Stock** shows "Out of stock" at 0 and "Low" under 25 units.
- Values from the data are HTML-escaped before rendering, and CSV cells that could run
  as spreadsheet formulas are neutralised.

## Data source

The page reads the URL in `data-source` on `#dashboard` in `src/index.html`. By default that
is `src/assets/static/data/data.json`, which acts as a mocked endpoint. To use a real API,
change the URL to one that returns this shape (a different origin must allow CORS):

```json
{
  "meta": { "store": "", "currency": "INR", "locale": "en-IN", "updatedAt": "ISO date-time" },
  "user": { "name": "", "role": "", "avatar": "url" },
  "monthly": [{ "month": "YYYY-MM", "channels": { "name": 0 }, "orders": 0, "visitors": 0 }],
  "orders": [{ "id": "", "date": "YYYY-MM-DD", "customer": "", "city": "", "channel": "",
               "product": "", "quantity": 1, "amount": 0, "status": "" }],
  "products": [{ "name": "", "category": "", "price": 0, "unitsSold": 0, "stock": 0 }],
  "activity": [{ "type": "order | stock | refund", "text": "", "time": "ISO date-time" }]
}
```

`monthly` must be in date order, oldest first. Validation checks that the top-level
sections exist; it does not check every field.

## Limitations

- Filtering and pagination happen in the browser. A large order history would need
  server-side paging.
- There is no authentication or write-back; the dashboard is read-only.
- The unit tests cover calculations and validation, not the DOM.

## Credits

[Mazer](https://github.com/zuramai/mazer) by Saugi, MIT licensed. See [LICENSE](LICENSE).
