# home-ledger

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Andri172/home-ledger/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Andri172/home-ledger/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

HomeLedger is a working household budget site for one family — the Harpers — built as plain static files with no build step and no network requests. Five pages, each reached from the navigation:

- **Dashboard** — money in, money out, what's left and the savings rate for the month; a six-month cash-flow chart; a spending donut by category; December's upcoming bills; recent activity.
- **Transactions** — every transaction for the month, with live search, a category filter, an add form and delete buttons.
- **Budgets** — a monthly limit per category with progress bars and over/near-limit states; every limit is editable and saved.
- **Goals** — three savings goals with progress, remaining amounts and working contribution forms.
- **Reports** — an income-vs-spending trend, a category table against last month, and insights computed from the data (biggest category, biggest change, most-visited merchant, best month).

Every number on the site is computed from one seeded six-month transaction history (`app/data.js`), so the dashboard, the budgets and the reports always agree with each other. Edits made on the site persist in the browser's localStorage as an overlay on the seed data, and the footer's "Reset demo data" button clears them. On a phone the layout stacks and the navigation becomes a bottom bar.

The hand-in program, `main.ts`, copies `app/` and `screenshots/` to the output directory and writes the dossier with the vendored `vendor/makefun-frontend.ts` library, unchanged.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=tv86zvxh&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
