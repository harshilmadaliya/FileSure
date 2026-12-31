# FileSure

FileSure is a company directory built with the Next.js App Router, TypeScript and Tailwind CSS. It uses the 600 fictional companies in `companies.csv`.

## Run locally

Use Node.js 22.14 or later and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The dev and build scripts use Webpack.

- `npm test` runs search and CSV checks.
- `npm run build` creates the production build.
- `npm start` serves that build.

## Try a search

Type a few letters for up to five suggestions. Blue highlights show matching characters. Yellow highlights show words that distinguish similar names. Use the arrow keys and Enter to choose a suggestion, or Escape to hide the list.

When the query has no relevant matches, FileSure suggests the closest companies within your filters while you type. Press Enter without selecting a suggestion or click Search to submit the typed query. If nothing matches, the results explain how to refine the search.

| Query | What it demonstrates |
| --- | --- |
| `Kaveriya Trading Pvt Ltd` | Several companies share a name. Compare their CINs and states. |
| `Harbuorly Electricals` | A spelling mistake in a former name. |
| `U52577TN2024PLC110413` | A mistyped CIN. Check the similar number against the original. |
| `110412` | A partial CIN. |

The app reads the CSV during the production build. Rebuild after changing the data. All records are sent to the browser for local search. Use this design only for data that can be shared with every visitor.

Search normalizes punctuation and common company suffixes. It ranks current and former names by exact matches, prefixes, substrings and word similarity. The edit distance allows adjacent letter swaps. Company numbers are scored separately. State and status filters must both match when set.

Bookmarks are stored in this browser's local storage. Opening a result shows all available registry fields, including paid-up capital in INR.
