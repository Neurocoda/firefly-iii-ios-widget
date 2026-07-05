# Firefly III iOS Widgets

Minimal iOS home screen widgets for [Firefly III](https://www.firefly-iii.org/), built with [Scriptable](https://scriptable.app/).

The widgets are plain JavaScript files. Each file is standalone, uses the Firefly III HTTP API directly, and keeps a small local cache in Scriptable Keychain for offline fallback.

## Preview

Light mode screenshots from Scriptable:

| Monthly Spending | Monthly Balance |
|---|---|
| ![Monthly spending widget](assets/monthly-spending-screenshot.png) | ![Monthly balance widget](assets/monthly-balance-screenshot.png) |

| Daily Spending | Daily Balance |
|---|---|
| ![Daily spending widget](assets/daily-spending-screenshot.png) | ![Daily balance widget](assets/daily-balance-screenshot.png) |

| Category Breakdown | Cashflow Trend |
|---|---|
| ![Category breakdown widget](assets/category-breakdown-screenshot.png) | ![Cashflow trend widget](assets/cashflow-trend-screenshot.png) |

| Account Balances | Uncategorized Alert |
|---|---|
| ![Account balances widget](assets/account-balances-screenshot.png) | ![Uncategorized alert widget](assets/uncategorized-alert-screenshot.png) |

## Widgets

| File | Purpose |
|---|---|
| `widgets/daily-spending.js` | Today's spending total and top spending categories. |
| `widgets/monthly-spending.js` | Current month spending total and top spending categories. |
| `widgets/yearly-spending.js` | Current year spending total and top spending categories. |
| `widgets/daily-balance.js` | Today's income, spending, and net balance. |
| `widgets/monthly-balance.js` | Current month income, spending, and net balance. |
| `widgets/yearly-balance.js` | Current year income, spending, and net balance. |
| `widgets/category-breakdown.js` | Current month category breakdown with percentages. |
| `widgets/account-balances.js` | Active asset account balances and total assets. |
| `widgets/uncategorized-alert.js` | Recent uncategorized transaction count and amount. |
| `widgets/cashflow-trend.js` | This month versus last month spending trend. |

## Requirements

- An iPhone or iPad with Scriptable installed.
- A self-hosted Firefly III instance reachable from the device over HTTPS.
- A Firefly III Personal Access Token.

## Create a Firefly III Personal Access Token

1. Open your Firefly III instance in a browser.
2. Sign in.
3. Go to `Options` -> `Profile` -> `OAuth`.
4. Find `Personal Access Tokens`.
5. Create a token, for example named `Scriptable Widgets`.
6. Copy the token immediately. Firefly III may only show it once.

Keep the token private. Anyone with the token can access your Firefly III API with your permissions.

## Configure a Widget

Open any file in `widgets/` and edit the configuration block at the top:

```js
const fireflyBaseUrl = "https://your-firefly.example.com"
const personalAccessToken = "YOUR_FIREFLY_PERSONAL_ACCESS_TOKEN"
const currencySymbol = "$"
const locale = "en-US"
```

Optional display settings are also near the top of each file:

```js
const refreshMinutes = 360
const failedRefreshMinutes = 30
```

The widgets follow the iOS system appearance by default:

```js
const themeMode = "system"
```

You can force either appearance when needed:

```js
const themeMode = "dark"
const themeMode = "light"
```

For category-focused widgets, edit the category names if needed:

```js
const targetCategoryNames = [
  "Food",
  "Transport",
  "Shopping"
]
```

The category names must match your Firefly III category names exactly.

## Install in Scriptable

1. Install Scriptable from the App Store.
2. Open Scriptable.
3. Create a new script.
4. Copy the contents of one widget file, for example `widgets/monthly-spending.js`.
5. Paste it into the new Scriptable script.
6. Edit the configuration block.
7. Run the script once inside Scriptable to verify it loads.
8. Add a Scriptable widget to the home screen.
9. Tap the widget while editing the home screen and choose the script.

Recommended widget sizes:

| Widget | Recommended Size |
|---|---|
| Spending, balance, account, uncategorized | Medium |
| Category breakdown | Large |
| Cashflow trend | Medium or Large |

## Design

The visual style is intentionally quiet:

- system light and dark appearance
- compact typography
- subtle separators
- restrained semantic colors
- no icons or decorative elements
- readable at a glance on the home screen

## Data Model Notes

Firefly III represents transaction direction using transaction type:

- `withdrawal` means spending
- `deposit` means income
- `transfer` is ignored by spending and income totals

Amounts are read as decimal values from the Firefly III API. The widgets do not create, update, or delete transactions.

## Offline Cache

Each widget stores its last successful response in Scriptable Keychain. If the API is unavailable, the widget shows cached data and shortens the refresh interval.

## Security

These scripts contain your Personal Access Token after configuration. Avoid committing configured widget files to a public repository. Commit only placeholder versions.

## Credits

Inspired by [TaylorJns/Actual-Budget-iOS-Widget](https://github.com/TaylorJns/Actual-Budget-iOS-Widget/blob/main/actual-budget-widget.js). Thank you to the original author for the Scriptable widget structure and caching idea.

## License

MIT
