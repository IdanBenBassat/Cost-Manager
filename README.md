# Cost Manager

Final project in Front-End Development. A small web app for tracking personal costs in
USD, ILS, GBP and EURO, with monthly reports and charts.

## Running it
The exchange rates are loaded with `fetch`, so the project has to be served over HTTP
(opening `index.html` straight from the disk will not load `rates.json`).

With the Live Server extension in VS Code: right click `index.html` and choose
"Open with Live Server". Or, from the project folder (needs Node.js):

```
npx serve
```

and open the address it prints.

## Deploying
The site is static and has no build step. On Render create a Static Site from this
repository, leave the build command empty and publish the root folder. Then add the
header `Access-Control-Allow-Origin: *` for `/rates.json`, so that the file can also
be used as a rates URL from another origin.

## Files
| File | What it does |
|------|--------------|
| `js/db.js` | Saving costs in LocalStorage, reports and currency conversion |
| `js/exchangeService.js` | Fetching and validating exchange rates |
| `js/app.js` | Shared helpers of the screens and the navigation between them |
| `js/addCost.js` | The add cost screen |
| `js/reports.js` | Detailed monthly report |
| `js/charts.js` | Pie chart and bar chart (Chart.js) |
| `js/settings.js` | The settings screen and loading the rates when the page opens |
| `rates.json` | Default exchange rates |

The code follows The Professional JavaScript Style Guide by Haim Michael, with `//`
and `/* */` comments only, as the project document asks.
