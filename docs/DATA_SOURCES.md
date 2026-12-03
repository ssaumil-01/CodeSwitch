# Data sources: the section table

All section mappings live in **`server/data/sections.csv`**. It is the single source of truth: edit it in Excel, Google Sheets or LibreOffice, then run `npm run seed` to push it into MongoDB.

## Where the current data came from

The 83 seed rows (66 IPC sections, 4 brand-new BNS offences, 10 CrPC and 3 Evidence Act sections) were drafted from widely known correspondences between the old and new codes. They were written conservatively: if a mapping was uncertain, it was left out.

**Every row ships with `verified = false`.** None of them have been checked against the official text yet. That is your job before relying on them (see below).

## Columns

| Column | Required | Example | Notes |
| --- | --- | --- | --- |
| `oldCode` | yes | `IPC` | One of `IPC`, `CrPC`, `IEA` (exact spelling). |
| `oldSection` | yes, except for new offences | `498A` | Section number as written, letters allowed. Blank only when `changeType` is `new`. Stored in upper case. |
| `newCode` | yes | `BNS` | One of `BNS`, `BNSS`, `BSA`. |
| `newSection` | yes, except when repealed | `318(4)` | Include the sub-section in brackets when the old section maps to one. Blank when `changeType` is `repealed`. |
| `title` | yes | `Cheating (definition)` | Short name of the offence or provision. |
| `oldSummary` | yes | | 1–2 plain-English sentences in your own words. **Not** statutory text. |
| `newSummary` | yes | | 1–2 sentences on the new provision. |
| `changeNote` | yes | `Renumbered.` | What changed: renumbered only, punishment changed, merged, etc. |
| `changeType` | yes | `renumbered` | One of `renumbered`, `modified`, `new`, `repealed`, `merged`. See below. |
| `keywords` | yes | `cheating;fraud;deception` | Separated by **semicolons**. Used for keyword search. Lower case is fine. |
| `verified` | yes | `false` | `true` only after you have checked the row yourself. |
| `source` | yes | `MHA comparison table, p. 12` | Where you verified it. Replace the placeholder text when you verify. |

### Choosing a `changeType`

- **renumbered**: same offence, new number, no meaningful change in substance.
- **modified**: same core offence, but something real changed (punishment, scope, a new sub-clause).
- **merged**: two or more old sections now live in one new section (e.g. IPC 120A + 120B → BNS 61).
- **repealed**: the old section has no equivalent in the new code (`newSection` blank).
- **new**: a new offence with no old equivalent (`oldSection` blank; `oldCode` is still the act it replaces, e.g. `IPC` for BNS offences).

## How to verify a row

1. Open an official old-to-new correspondence table for the act (government bodies have circulated IPC↔BNS, CrPC↔BNSS and IEA↔BSA comparison tables; use the one your college or court relies on) **and** the Gazette text of the new act. The Gazette text wins if they disagree.
2. Find the old section and confirm the new section number, **including the sub-section**.
3. Read both provisions and check that the `changeType`, summaries and `changeNote` are fair.
4. Set `verified` to `true` and replace `source` with the exact document and page you used.
5. Save the CSV (keep it as CSV, UTF-8) and run `npm run seed`.

The "Unverified" badge disappears from that row in the app automatically.

## How to add a row

1. Add a line to the CSV following the column rules above. Wrap any text that contains commas in double quotes (spreadsheet apps do this for you).
2. Run `npm run seed`. The script **upserts**: rows are matched on `oldCode + oldSection` (or `newCode + newSection` for new offences), so existing rows are updated and new rows are inserted. Running it twice never creates duplicates.
3. Run `npm test --prefix server`. The seed tests check that every row parses, that repealed rows have no new section, and so on.

## Removing a row

Deleting a line from the CSV does **not** delete it from MongoDB (upserts only add or update). To remove a row, delete it from the CSV and from the database, e.g. in MongoDB Atlas → Browse Collections → `sections`, or with `mongosh`:

```js
db.sections.deleteOne({ oldCode: 'IPC', oldSection: '999' })
```

## Rows deliberately left out

These were considered and **left out** because the exact new sub-section could not be stated with high confidence. Add them once you have checked the official table:

- IPC 382 (theft after preparation for causing death or hurt)
- IPC 427 and the other mischief sections (426–440), which were consolidated in BNS 324–326
- IPC 467, 468, 471 (aggravated forgery and using forged documents)
- IEA 113A, 113B and 114 (presumptions)
- IEA 24–27 (confessions to police; BSA 22–23 restructures these)
- CrPC 156(3), 167, 200, 207 and most procedural sections

When in doubt, leave it out. The annotator still highlights unknown sections and shows "No mapping found".
