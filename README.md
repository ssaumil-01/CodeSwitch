# CodeSwitch

**Old Indian criminal law sections in, new ones out.**

On 1 July 2024 India replaced the IPC, CrPC and Indian Evidence Act with the BNS, BNSS and BSA, and almost every section number changed (IPC 302 is now BNS 103(1); IPC 420 is now BNS 318(4)). Law students now have to read old judgments in one numbering system and write exams in the other. CodeSwitch lets them look up any section, convert a whole pasted paragraph at once, and drill the new numbers with flashcards.

> **For study purposes only. Not legal advice. Always confirm with the official Gazette text.**
> Every seeded mapping is marked *Unverified* until it has been checked by hand against the official comparison tables.

## Features

- **Section lookup.** Search by old or new number (`420`, `498A`, `BNS 103`) or by keyword (`cheating`). Results show `IPC 420 → BNS 318(4)` with a change tag: *renumbered, modified, new, repealed, merged*.
- **Judgment annotator.** Paste a paragraph from a judgment or FIR. Every old-law reference (`u/s 302/34 IPC`, `Section 438 Cr.P.C.`, `S. 65B Evidence Act`…) is highlighted with its new equivalent. Hover or tap a highlight to see it, click to open the details, and copy the text with `[now BNS …]` appended.
- **Accounts and decks.** Sign up, log in, and save sections into named decks.
- **Flashcard practice.** Drill a deck with Leitner-box spaced repetition (cards come back after 1, 2, 4, 8 or 16 days).

## Screenshots

| Search | Annotator | Practice |
| --- | --- | --- |
| _screenshot here_ | _screenshot here_ | _screenshot here_ |

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 18, Vite, React Router, Tailwind CSS, axios |
| Backend | Node 20+, Express 5, Mongoose (MongoDB), zod, bcryptjs, jsonwebtoken, helmet, cors, express-rate-limit |
| Data | `server/data/sections.csv` → `npm run seed` → MongoDB |
| Tests | Jest + Supertest + mongodb-memory-server (server), Vitest (client) |
| Hosting | MongoDB Atlas, Render (API), Vercel (client) |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React app<br/>pages + AuthContext]
    LS[(localStorage<br/>JWT token)]
    UI <--> LS
  end
  subgraph Server[Express API]
    MW[helmet · cors · json · rate limit]
    R1[/api/sections/]
    R2[/api/annotate/]
    R3[/api/auth/]
    R4[/api/decks/]
    A[utils/annotate.js<br/>pure regex]
    L[utils/leitner.js<br/>pure scheduling]
    EH[central error handler]
    MW --> R1 & R2 & R3 & R4
    R2 --> A
    R4 --> L
  end
  CSV[(sections.csv)] -- npm run seed --> DB
  DB[(MongoDB<br/>sections · users · decks)]
  UI -- "axios + Authorization: Bearer" --> MW
  R1 & R2 & R3 & R4 --> DB
  R1 & R2 & R3 & R4 -. errors .-> EH
```

## Local setup

You need Node 20+ and a MongoDB database: either a local `mongod`, Docker (`docker run -d -p 27017:27017 mongo:7`), or a free MongoDB Atlas cluster (see [docs/DEPLOY.md](docs/DEPLOY.md)).

```bash
git clone <your-repo-url> codeswitch && cd codeswitch
npm run install:all                       # installs root, server and client packages

cp server/.env.example server/.env        # then edit MONGODB_URI and JWT_SECRET
cp client/.env.example client/.env        # default points at http://localhost:5000/api

npm run seed                              # loads server/data/sections.csv into MongoDB
npm run dev                               # API on :5000, React app on :5173
```

Open http://localhost:5173.

## API

All responses are JSON. Validation errors return `400 { error, details: [{ field, message }] }`.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | – | Health check |
| GET | `/api/sections?q=&code=&changeType=&page=&limit=` | – | Search by section number (old or new) or keyword, paginated |
| GET | `/api/sections/:id` | – | One section |
| GET | `/api/sections/lookup/:oldCode/:oldSection` | – | e.g. `/lookup/IPC/302` |
| POST | `/api/annotate` | – | `{ text }` (max 20,000 chars) → `{ segments, converted, stats }` |
| POST | `/api/auth/register` | – (rate-limited) | `{ name, email, password }` → `{ token, user }` |
| POST | `/api/auth/login` | – (rate-limited) | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | Bearer | Current user |
| GET | `/api/decks` | Bearer | Your decks with card and due counts |
| POST | `/api/decks` | Bearer | `{ name }` |
| GET | `/api/decks/:id` | Bearer | Deck with cards and their sections |
| PATCH | `/api/decks/:id` | Bearer | Rename: `{ name }` |
| DELETE | `/api/decks/:id` | Bearer | Delete deck |
| POST | `/api/decks/:id/cards` | Bearer | `{ sectionId }` (409 if already there) |
| DELETE | `/api/decks/:id/cards/:sectionId` | Bearer | Remove card |
| GET | `/api/decks/:id/due` | Bearer | Cards with `nextReviewAt <= now` |
| POST | `/api/decks/:id/review` | Bearer | `{ sectionId, correct }`, applies the Leitner rules |

Another user's deck always returns **404**, never 403.

## Tests

```bash
npm test                 # server (Jest) then client (Vitest)
npm test --prefix server # 91 tests: annotator (41), Leitner, auth, rate limit, decks, search, seed
```

Server tests start a throwaway in-memory MongoDB, so no database setup is needed. The first run downloads a MongoDB binary (about 100 MB).

## Project docs

- [docs/PROJECT_WALKTHROUGH.md](docs/PROJECT_WALKTHROUGH.md): the whole project explained from scratch in simple words.
- [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md): developer notes on auth, the annotator regex, Leitner, and interview talking points.
- [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md): the CSV format and how to verify and extend the data.
- [docs/DEPLOY.md](docs/DEPLOY.md): step-by-step deployment to Atlas, Render and Vercel.

## Disclaimer

For study purposes only. Not legal advice. Always confirm with the official Gazette text. Summaries are short paraphrases written for revision, not statutory text.

## Future work

- Expand CrPC → BNSS and IEA → BSA coverage (currently only a handful of sections each).
- PDF upload for the annotator.
- Community-suggested corrections, with a review queue before a mapping is marked verified.
- Sub-section-level mapping (e.g. IPC 376(2) → BNS 64(2)); today the annotator matches on the base section.
- Reverse annotation (BNS → IPC) for reading new FIRs against old case law.
