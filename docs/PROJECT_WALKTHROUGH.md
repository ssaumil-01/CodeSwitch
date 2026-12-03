# CodeSwitch: The Complete Project Walkthrough

This document explains the **whole** CodeSwitch project from start to finish, in simple words. You don't need to be an expert. If you know a little about websites, you can follow along. Read it top to bottom once, and you'll know what the project does, how it is built, why it is built that way, and how all the pieces talk to each other.

**Contents**

1. [What is CodeSwitch?](#1-what-is-codeswitch)
2. [Words you need to know first](#2-words-you-need-to-know-first)
3. [The big picture](#3-the-big-picture)
4. [The tools we used, and why](#4-the-tools-we-used-and-why)
5. [A tour of the folders](#5-a-tour-of-the-folders)
6. [The data: where the section mappings come from](#6-the-data-where-the-section-mappings-come-from)
7. [The database: what we store](#7-the-database-what-we-store)
8. [How the backend handles a request](#8-how-the-backend-handles-a-request)
9. [Feature by feature: what happens when you click](#9-feature-by-feature-what-happens-when-you-click)
10. [Keeping things safe (security)](#10-keeping-things-safe-security)
11. [Testing: how we know it works](#11-testing-how-we-know-it-works)
12. [How the project was built, step by step](#12-how-the-project-was-built-step-by-step)
13. [Why we made the choices we made](#13-why-we-made-the-choices-we-made)
14. [Putting it on the internet (deployment)](#14-putting-it-on-the-internet-deployment)
15. [Running it on your own computer](#15-running-it-on-your-own-computer)
16. [What it can't do yet](#16-what-it-cant-do-yet)
17. [Quick revision sheet](#17-quick-revision-sheet)

---

## 1. What is CodeSwitch?

### The problem

India has three big laws for crimes:

- the **Indian Penal Code (IPC)**, which says what counts as a crime and what the punishment is,
- the **Code of Criminal Procedure (CrPC)**, which says how police and courts handle a case,
- the **Indian Evidence Act (IEA)**, which says what proof a court can accept.

On **1 July 2024**, all three were replaced by new laws:

| Old law | New law |
| --- | --- |
| Indian Penal Code (IPC) | Bharatiya Nyaya Sanhita (BNS) |
| Code of Criminal Procedure (CrPC) | Bharatiya Nagarik Suraksha Sanhita (BNSS) |
| Indian Evidence Act (IEA) | Bharatiya Sakshya Adhiniyam (BSA) |

The trouble is that **almost every section number changed**. For example:

- Murder was **IPC 302**. Now it is **BNS 103(1)**.
- Cheating was **IPC 420**. Now it is **BNS 318(4)**.

Law students now need both numbers in their heads. Old judgments and textbooks use the old numbers; new police reports (FIRs) and exams use the new ones. Today, students flip through long PDF tables to translate between them. It's slow and boring.

### The solution

CodeSwitch is a website that does this translation for you. It has four features:

1. **Section lookup.** Type "420" or "cheating" and see the old and new sections side by side.
2. **Judgment annotator.** Paste a paragraph from a court judgment. The website finds every old section mentioned and shows the new one next to it. This is the star feature.
3. **Accounts and decks.** Make an account and save sections into named groups called "decks".
4. **Flashcard practice.** Test yourself on a deck ("IPC 420 is now…?"). The website remembers which cards you find hard and shows those more often.

---

## 2. Words you need to know first

Here are the words used in this document, explained simply.

| Word | Simple meaning |
| --- | --- |
| **Frontend** | The part of the website you see and click: buttons, pages, colours. It runs inside your browser. |
| **Backend** | The part that runs on a server computer somewhere else. It stores data and answers questions from the frontend. You never see it directly. |
| **Server** | A computer that is always on and waiting for requests. |
| **Request / Response** | The frontend sends a **request** ("give me section 420"), and the backend sends back a **response** (the section's data). Like ordering food and getting it delivered. |
| **API** | The list of requests the backend understands, like a restaurant menu. Example: `GET /api/sections/lookup/IPC/302`. |
| **HTTP method** | The type of request. **GET** = read something, **POST** = create or send something, **PATCH** = change something, **DELETE** = remove something. |
| **Status code** | A number in every response saying how it went. **200** = OK, **201** = created, **400** = you sent bad data, **401** = you're not logged in, **404** = not found, **409** = already exists, **429** = too many tries, **500** = the server broke. |
| **JSON** | The text format the frontend and backend use to send data: `{ "oldSection": "420", "newSection": "318(4)" }`. |
| **Database** | A place where data is stored permanently, like a very organised filing cabinet. |
| **MongoDB** | The database we use. It stores data as "documents" that look like JSON. |
| **Collection** | A group of similar documents in MongoDB, like a table. We have three: `sections`, `users`, `decks`. |
| **Schema / Model** | The rules for what a document looks like (which fields it has, which are required). |
| **Route** | One item on the API "menu", plus the code that runs when someone requests it. |
| **Middleware** | Code that runs on every request *before* it reaches its route, like a security guard at a building entrance. |
| **Validation** | Checking that incoming data makes sense (is this really an email address?) before using it. |
| **Component** | A reusable piece of the frontend, like a button or a card. React apps are built from components. |
| **State** | Data a component remembers while you use it (what you typed, whether a popup is open). |
| **Token (JWT)** | A signed "entry pass" the server gives you when you log in. You show it with every request to prove who you are. |
| **Hashing** | Turning a password into scrambled text that can't be turned back. We store the scrambled version, never the real password. |
| **Regex (regular expression)** | A mini-language for describing text patterns, like "the word Section, then a number, then IPC". |
| **Environment variable** | A setting given to the program from outside (like a password or a web address), so secrets aren't written in the code. |
| **Repository (repo)** | The project folder tracked by **git**, which records every change as a "commit". |
| **Deploy** | Putting the website on the internet so anyone can use it. |

---

## 3. The big picture

CodeSwitch has **three main parts** that talk to each other:

```
 ┌──────────────────────────┐        requests (JSON)        ┌──────────────────────────┐        ┌──────────────┐
 │        FRONTEND          │  ───────────────────────────▶ │         BACKEND          │ ─────▶ │   DATABASE   │
 │  React app in your       │                               │  Express server          │        │   MongoDB    │
 │  browser (the "client")  │  ◀─────────────────────────── │  (Node.js)               │ ◀───── │              │
 │                          │       responses (JSON)        │                          │        │  sections    │
 │  Pages: Search, Annotate,│                               │  Checks, rules, logic:   │        │  users       │
 │  Decks, Practice, Login  │                               │  search, annotate, auth, │        │  decks       │
 └──────────────────────────┘                               │  decks, Leitner          │        └──────────────┘
                                                            └──────────────────────────┘               ▲
                                                                                                       │ npm run seed
                                                                                          ┌────────────┴───────────┐
                                                                                          │  sections.csv          │
                                                                                          │  (spreadsheet of laws) │
                                                                                          └────────────────────────┘
```

Here is one example, start to finish, of you searching for "420":

1. You type "420" in the search box (**frontend**).
2. The frontend sends a request: `GET /api/sections?q=420` (**request**).
3. The backend receives it, checks the input, and asks MongoDB for sections numbered 420 (**backend → database**).
4. MongoDB returns the IPC 420 document (**database → backend**).
5. The backend sends it back as JSON (**response**).
6. The frontend shows a card: **IPC 420 → BNS 318(4)** (**frontend**).

Every feature in the app follows this same pattern: click → request → backend logic → database → response → screen updates.

### Why are the frontend and backend separate?

They are two separate programs, and even live on two different hosting websites (Vercel for the frontend, Render for the backend). This is a very common way to build web apps because:

- each part can be built, tested and deployed on its own,
- the backend API could later be used by a mobile app or a browser extension too,
- it's the standard **MERN** setup: **M**ongoDB, **E**xpress, **R**eact, **N**ode.js.

---

## 4. The tools we used, and why

### Backend (the server)

| Tool | What it is | Why we used it |
| --- | --- | --- |
| **Node.js** | Lets JavaScript run on a server, not just in a browser. | One language (JavaScript) for the whole project. |
| **Express** | A small library for building web servers and APIs. | It's the most common, simplest way to build an API in Node. We used version 5, which handles errors in async code automatically. |
| **MongoDB** | A database that stores JSON-like documents. | Our data (sections, decks with cards inside) fits naturally as documents. Free hosting is available (Atlas). |
| **Mongoose** | A helper library for talking to MongoDB from Node. | Lets us define schemas (rules) and gives easy functions like `Section.find()`. |
| **zod** | A validation library. | Checks every incoming request ("is the email valid? is the text under 20,000 characters?") and produces readable error messages. |
| **bcryptjs** | A password-hashing library. | Safely scrambles passwords before storing them. |
| **jsonwebtoken** | Creates and checks JWT tokens. | Our login system. |
| **helmet** | Adds security headers to every response. | Protects against some common browser attacks with one line of code. |
| **cors** | Controls which websites may call our API. | Our frontend lives on a different web address, so we must allow it explicitly (and only it). |
| **express-rate-limit** | Limits how many requests one person can make. | Stops someone from guessing passwords thousands of times. |
| **dotenv** | Reads settings from a `.env` file. | Keeps secrets (database password, JWT secret) out of the code. |
| **csv-parse** | Reads CSV (spreadsheet) files. | Used by the seed script to load our section data. |

### Frontend (what you see)

| Tool | What it is | Why we used it |
| --- | --- | --- |
| **React** | A library for building user interfaces from components. | The "R" in MERN; very popular and in demand for jobs. |
| **Vite** | A tool that runs the React app during development and bundles it for production. | Very fast and simple to set up. |
| **React Router** | Handles different pages (`/`, `/annotate`, `/decks`…) without reloading the browser. | Makes the app feel quick, like a mobile app. |
| **Tailwind CSS** | A styling system where you add small class names like `text-lg` or `bg-navy-800`. | Fast to style and easy to make mobile-friendly, without writing big CSS files. |
| **axios** | A library for sending requests to the backend. | Lets us automatically attach the login token to every request in one place. |

### Testing

| Tool | Why |
| --- | --- |
| **Jest** | Runs the backend tests. |
| **Supertest** | Sends fake requests to our API inside tests, with no real browser needed. |
| **mongodb-memory-server** | Starts a temporary, throwaway MongoDB just for tests, so tests never touch real data. |
| **Vitest** | Runs the frontend tests (same idea as Jest, built for Vite). |

### Why plain JavaScript and not TypeScript?

TypeScript adds type labels to code. It's useful in big teams, but it adds extra syntax and setup. For a portfolio project that the author must be able to explain line by line, plain JavaScript is easier to read and talk about.

---

## 5. A tour of the folders

The project is a **monorepo**: one repository that holds both the frontend and the backend.

```
codeswitch/
├── package.json            ← root scripts: "npm run dev" starts both apps, "npm test" tests both
├── README.md               ← the project's front page
├── docs/                   ← documentation (you are reading one of these files)
│
├── server/                 ← THE BACKEND
│   ├── .env.example        ← list of settings the server needs (copy to .env)
│   ├── data/
│   │   └── sections.csv    ← the spreadsheet of old → new section mappings
│   ├── src/
│   │   ├── index.js        ← starts the server: connects to MongoDB, then listens for requests
│   │   ├── app.js          ← builds the Express app: middleware + routes + error handler
│   │   ├── config.js       ← reads environment variables in one place
│   │   ├── models/         ← database rules: Section.js, User.js, Deck.js
│   │   ├── routes/         ← API endpoints: sections.js, annotate.js, auth.js, decks.js
│   │   ├── middleware/     ← auth.js (checks the login token), errorHandler.js (turns errors into JSON)
│   │   ├── utils/          ← pure logic: annotate.js (finds citations), leitner.js (flashcard scheduling)
│   │   └── scripts/
│   │       └── seed.js     ← loads sections.csv into MongoDB
│   └── tests/              ← backend tests (Jest)
│
└── client/                 ← THE FRONTEND
    ├── .env.example        ← the API address setting
    ├── vercel.json         ← makes page links work after deploying to Vercel
    ├── index.html          ← the single HTML page React draws into
    ├── public/favicon.svg  ← the little icon in the browser tab
    └── src/
        ├── main.jsx        ← starting point: wraps the app in the router and the login context
        ├── App.jsx         ← the list of pages (routes)
        ├── index.css       ← Tailwind setup and shared button/input styles
        ├── lib/            ← helpers: api.js (axios setup), hooks.js, format.js
        ├── context/        ← AuthContext.jsx (remembers who is logged in)
        ├── components/     ← reusable pieces: Layout, SectionCard, AddToDeck, ProtectedRoute, ui
        └── pages/          ← one file per page: Search, Section, Annotate, Auth, Decks, Deck, Practice, About, NotFound
```

**A simple rule to remember:** on the backend, **models** describe the data, **routes** handle requests, **middleware** guards the door, and **utils** hold the clever logic. On the frontend, **pages** are full screens, **components** are the pieces they're built from, and **lib** holds small helpers.

---

## 6. The data: where the section mappings come from

### Accuracy comes first

This is a **legal** tool. A wrong section number could seriously mislead a student. So we followed strict rules:

1. **Never invent a mapping.** Only sections we were highly confident about were included. Anything uncertain was left out (the list is in `docs/DATA_SOURCES.md`).
2. **Every row starts as "unverified".** Each row has a `verified` field, set to `false`. The project owner checks each one against the official government tables and changes it to `true`.
3. **The app shows the uncertainty.** Any unverified row shows a yellow **"Unverified"** badge, and every page has a footer that says: *"For study purposes only. Not legal advice. Always confirm with the official Gazette text."*
4. **Summaries are short and in our own words**, not copied legal text.

### Why a CSV file?

The data lives in `server/data/sections.csv`. A CSV is a simple spreadsheet file that opens in Excel or Google Sheets. We chose it because:

- the person checking the data is a law student, not a programmer, and spreadsheets are familiar,
- git tracks every change to it, so you can see exactly who fixed what,
- it is easy to add new rows.

Each row looks like this (simplified):

| oldCode | oldSection | newCode | newSection | title | changeType | verified |
| --- | --- | --- | --- | --- | --- | --- |
| IPC | 420 | BNS | 318(4) | Cheating and dishonestly inducing delivery of property | renumbered | false |

The **change type** tells you what kind of change happened:

- **renumbered**: same law, new number.
- **modified**: same idea, but something real changed (e.g. a bigger punishment).
- **merged**: two old sections became one new section (IPC 120A + 120B → BNS 61).
- **repealed**: the old section was removed with no replacement (e.g. IPC 377, IPC 497).
- **new**: a brand-new crime with no old section (e.g. BNS 111, organised crime).

Right now the file has **83 rows**: 66 IPC sections, 4 brand-new BNS offences, 10 CrPC sections and 3 Evidence Act sections.

### The seed script: CSV → database

The website reads from MongoDB, not from the CSV directly. So we need a way to copy the CSV into the database. That's the **seed script** (`server/src/scripts/seed.js`), which you run with `npm run seed`.

What it does, step by step:

1. Reads `sections.csv` and turns each row into an object.
2. Cleans the values: trims spaces, upper-cases section numbers (`498a` → `498A`), splits keywords on `;`, and turns blank cells into `null`.
3. For each row, does an **upsert**, which means "update it if it already exists, insert it if it doesn't". A row counts as "the same" if it has the same `oldCode` + `oldSection`.

Because of the upsert, the script is **idempotent**: a fancy word meaning *running it many times gives the same result as running it once*. You can fix a typo in the CSV, run the seed again, and the row is updated without creating a duplicate.

---

## 7. The database: what we store

We have three collections. Think of each as a table.

### `sections`: the law mappings

| Field | Example | Meaning |
| --- | --- | --- |
| `oldCode` | `"IPC"` | Old law: IPC, CrPC or IEA |
| `oldSection` | `"420"` | Old section number (empty for brand-new offences) |
| `newCode` | `"BNS"` | New law: BNS, BNSS or BSA |
| `newSection` | `"318(4)"` | New section number (empty if repealed) |
| `title` | `"Cheating…"` | Short name |
| `oldSummary`, `newSummary`, `changeNote` | text | Plain-English explanations |
| `changeType` | `"renumbered"` | One of the five types above |
| `keywords` | `["cheating", "fraud"]` | Words for keyword search |
| `verified` | `false` | Has a human checked it? |
| `source` | text | Where it was checked |

**Indexes** are like the index at the back of a book: they help the database find things quickly. We have two:

- a **unique index** on `oldCode + oldSection`, so the same old section can never be stored twice,
- a **text index** on `title + keywords`, which powers keyword search ("murder", "cheating").

### `users`: people with accounts

| Field | Meaning |
| --- | --- |
| `name` | The person's name |
| `email` | Unique and stored in lower case, so `Alice@Mail.com` and `alice@mail.com` count as the same person |
| `passwordHash` | The **scrambled** password, never the real one |
| `createdAt` | When they signed up |

### `decks`: saved groups of sections

| Field | Meaning |
| --- | --- |
| `userId` | Who owns the deck |
| `name` | e.g. "Offences against property" |
| `cards` | A list of cards **inside** the deck. Each card has `sectionId` (which section), `box` (1–5, for flashcards) and `nextReviewAt` (when it should be practised next) |
| `createdAt`, `updatedAt` | Timestamps |

The cards are stored **inside** the deck document, rather than in their own collection. Section 13 explains why.

---

## 8. How the backend handles a request

Every request to the backend travels through the same "assembly line" in `server/src/app.js`:

```
 Request arrives
      │
      ▼
 helmet ─────────── adds security headers
      │
      ▼
 cors ───────────── is this request coming from our own frontend? if not, the browser blocks it
      │
      ▼
 express.json ───── reads the JSON body (max 100 KB)
      │
      ▼
 router ─────────── picks the right route based on the URL
      │               /api/sections → sections.js
      │               /api/annotate → annotate.js
      │               /api/auth     → auth.js
      │               /api/decks    → decks.js  (guarded by the login check)
      ▼
 route code ─────── 1. validate input with zod
      │             2. do the work (database, annotate, Leitner…)
      │             3. send a JSON response
      │
      ▼ (if anything goes wrong at any step)
 error handler ──── turns the error into a clean JSON message with the right status code
```

### Validation with zod

Before a route uses any input, it checks it with a zod **schema**. For example, the deck name rule:

```js
z.object({ name: z.string().trim().min(1, 'Deck name is required').max(60, 'Deck name must be at most 60 characters') })
```

If the input breaks a rule, zod throws an error, and the error handler sends back:

```json
{ "error": "Validation failed", "details": [{ "field": "name", "message": "Deck name is required" }] }
```

The frontend shows that message right next to the input box.

### The central error handler

Instead of writing error-handling code in every route, routes just **throw** an error when something is wrong, e.g. `throw httpError(404, 'Deck not found')`. One file, `middleware/errorHandler.js`, catches every error and decides the response:

- a zod error → **400** with field messages,
- a badly formed ID → **404**,
- our own `httpError(…)` → its status code,
- anything unexpected → **500** with a generic message. The real error is logged on the server but **never** shown to the user, because it could reveal internal details.

---

## 9. Feature by feature: what happens when you click

### 9.1 Searching for a section

**Files:** `client/src/pages/SearchPage.jsx`, `server/src/routes/sections.js`

1. You start typing "cheating".
2. The page **waits 300 milliseconds** after you stop typing before sending anything. This is called **debouncing**. Without it, typing "cheating" would send 8 requests, one per letter.
3. The frontend sends `GET /api/sections?q=cheating`.
4. The backend decides what kind of search this is:
   - **Does it look like a section number** (`420`, `498A`, `103(1)`)? Then it looks for an **exact match** on the old *or* new section number. Typing `318` also finds `318(1)` and `318(4)`.
   - **Did you type a law name first** (`IPC 302`, `BNS 103`)? It splits off the law name and uses it as a filter.
   - **Otherwise it's a word**, so it runs a **text search** on titles and keywords. If that finds nothing (e.g. you've only typed "murd" so far), it falls back to "words that *start with* this", so results appear while you type.
5. Filters you click (the **Code** and **Change** chips) are added to the request, e.g. `&code=IPC&changeType=repealed`.
6. Results come back 20 at a time (**pagination**), with Previous/Next buttons.
7. The search and filters are also saved in the page's web address (`/?q=cheating&code=IPC`), so the back button and shared links keep them.

Small details that make it feel solid:

- If you type quickly, an older, slower request could arrive after a newer one and show the wrong results. Each request has an **AbortController**, which cancels the old request when a new one starts.
- The page shows a spinner while loading, an error box with **Try again** if the server can't be reached, and a friendly message if nothing is found.

### 9.2 Viewing a section

**File:** `client/src/pages/SectionPage.jsx`

Clicking a result opens `/sections/<id>`. The page asks `GET /api/sections/<id>` and shows:

- the old law on the left and the new law on the right (stacked on a phone),
- a **What changed** box,
- the change tag and the **Verified / Unverified** badge,
- an **Add to deck** button.

### 9.3 The judgment annotator (the star feature)

**Files:** `client/src/pages/AnnotatePage.jsx`, `server/src/routes/annotate.js`, `server/src/utils/annotate.js`

**What you do:** paste a paragraph (or click **Try a sample**) and press **Annotate**.

**What happens:**

1. The frontend sends `POST /api/annotate` with `{ "text": "...your paragraph..." }`.
2. The backend checks the text is between 1 and 20,000 characters.
3. It loads all known sections from the database.
4. It runs the `annotate()` function, which finds every citation in the text.
5. It sends back a list of **segments**: pieces of the text, each marked as either plain text or a reference ("ref").

For the input `Accused booked u/s 302/34 IPC on 1.1.2020.` the backend returns:

```
[ text: "Accused booked " ]
[ ref:  "u/s 302"  → IPC 302 → matched BNS 103(1) ]
[ text: "/" ]
[ ref:  "34 IPC"   → IPC 34  → matched BNS 3(5) ]
[ text: " on 1.1.2020." ]
```

6. The frontend draws the text, with each ref as a highlighted button:
   - **gold highlight** = we know the new section,
   - **grey dotted highlight** = "No mapping found" (the section isn't in our table yet).
7. **Hover** (computer) or **tap** (phone) a highlight to see a small popup with the new section, the title and the verified badge. On a computer, clicking the highlight opens the section page; on a phone, the popup has an **Open details →** link.
8. **Copy converted text** copies the paragraph with the new sections written in, e.g.
   `Accused booked u/s 302/34 IPC [now BNS 103(1), BNS 3(5)] on 1.1.2020.`

#### How does it find the citations? (The regex, explained simply)

Lawyers write citations in many ways:

- `Section 420 IPC`, `section 420 of IPC`, `Section 420 of the Indian Penal Code`
- `S. 420 IPC`, `Sec. 420 IPC`, `u/s 420 IPC`, `U/S 420 I.P.C.`
- `Sections 302/34 IPC`, `Sections 302, 307 and 34 IPC`, `ss. 302 and 34 IPC`
- `498A IPC`, `Section 438 Cr.P.C.`, `Section 65B of the Evidence Act`

We describe all of these with **one pattern made of four small pieces**:

```
  [ intro word ]   [ list of numbers ]   [ joining words ]   [ law name ]
   Section          302, 307 and 34        of the              Indian Penal Code
   u/s              302/34                                     IPC
   S.               438                                        Cr.P.C.
```

1. **Intro word (optional):** `Section`, `Sections`, `Sec.`, `S.`, `ss.`, `u/s`.
2. **Numbers:** 1 to 3 digits, maybe with letters (`498A`) and maybe a sub-section in brackets (`376(2)`), joined by `/`, `,`, `and`, `&`, `r/w` or `read with`.
3. **Joining words (optional):** `of`, `of the`, or a comma.
4. **Law name (required):** many spellings of IPC, CrPC and the Evidence Act.

**The most important rule: a citation must end with a law name.** This is what stops false matches:

| Text | Highlighted? | Why |
| --- | --- | --- |
| `on 12.03.2020` | No | No law name after the numbers |
| `Rs. 420` | No | No law name |
| `paragraph 34 of the judgment` | No | "judgment" isn't a law name |
| `Section 420 of the Companies Act` | No | Not IPC, CrPC or the Evidence Act |
| `In 2019 IPC amendments…` | No | Section numbers are at most 3 digits, so 2019 can't be one |
| `Section 3 i.e. a definition` | No | The short form of the Evidence Act must be written exactly "IEA" or "I.E.A.", so "i.e. a" doesn't count |
| `FIR No. 123/2021 u/s 379 IPC` | Only `u/s 379 IPC` | 2021 has 4 digits, so it breaks the list, and `123` alone has no law name after it |

The pattern also ignores capital letters (`SECTION 420 ipc` works).

After finding a citation, the code pulls out each number separately, so `302/34` becomes two refs, and looks each one up in the table. The lookup uses a **Map** (like a phone book) keyed by `"IPC:302"`, which makes each lookup instant.

**A guarantee we test:** if you join all the segments back together, you get *exactly* the original text, with nothing lost or added.

**Why a regex and not AI?** A regex is fast, free, gives the same answer every time, and can be tested case by case. An AI might "guess" a section number, which is dangerous in a legal tool. Our design only uses the regex to *find* citations; the actual old → new answer always comes from the checked data table.

### 9.4 Signing up and logging in

**Files:** `client/src/pages/AuthPage.jsx`, `client/src/context/AuthContext.jsx`, `server/src/routes/auth.js`, `server/src/middleware/auth.js`

#### Signing up

1. You fill in name, email and password on `/register`.
2. The page checks the basics right away (is the email shaped like an email? is the password at least 8 characters?) and shows red messages under the boxes if not.
3. It sends `POST /api/auth/register`.
4. The server:
   - checks you haven't tried too many times (max **10 tries per 15 minutes** from one internet address),
   - validates the input again (never trust the browser alone),
   - checks the email isn't already used (if it is → **409**),
   - **hashes** the password with bcrypt and saves the user,
   - creates a **JWT token** and sends back `{ token, user }`.
5. The browser saves the token in **localStorage** (a small storage space every website gets in your browser) and remembers the user in **AuthContext**.

#### What is a JWT token?

Think of it as a **signed wristband at a concert**. When you log in, the server gives you a wristband that says "this is user #123, valid for 7 days", stamped with a secret seal only the server knows (`JWT_SECRET`). Every time you ask for something private (like your decks), you show the wristband. The server checks the seal. If it's real and not expired, you're in. The server doesn't need to look anything up, because the seal proves it made the wristband.

#### What is password hashing?

Hashing turns `mypassword123` into something like `$2a$10$N9qo8uLOickgx2ZMRZoMy…`. You **can't** turn it back. When you log in, the server hashes what you typed and compares the two hashes. So even if someone stole the database, they wouldn't see anyone's real password. bcrypt is also deliberately **slow**, which makes guessing millions of passwords impractical.

#### Logging in

Same idea: the server finds the user by email and compares the password hash. If the email doesn't exist **or** the password is wrong, it gives the **same** message, "Invalid email or password", so nobody can use the login form to find out who has an account.

#### Staying logged in

When you reload the page, React forgets everything, but the token is still in localStorage. `AuthContext` sees it and asks `GET /api/auth/me` "who is this?". The server checks the token and replies with your details. If the token has expired, you're logged out automatically.

#### Attaching the token automatically

In `client/src/lib/api.js`, an **axios interceptor** runs before every request and adds this line to the request headers:

```
Authorization: Bearer eyJhbGciOi...
```

So no page ever has to remember to attach the token. It happens in one place.

#### Protected pages

Pages like **My decks** need you to be logged in. They're wrapped in `ProtectedRoute`. If you're not logged in, it sends you to `/login` and **remembers where you were going**. After you log in, it sends you back there. For example, clicking **Add to deck** while logged out → login → straight back to the same section.

### 9.5 Decks

**Files:** `client/src/pages/DecksPage.jsx`, `DeckPage.jsx`, `client/src/components/AddToDeck.jsx`, `server/src/routes/decks.js`

- **Create a deck:** type a name and click **Create deck** → `POST /api/decks`.
- **See your decks:** `GET /api/decks` returns each deck with its card count and how many cards are due.
- **Rename / delete:** `PATCH` / `DELETE /api/decks/:id`. Deleting asks you to confirm first.
- **Add a section:** on a section page, **Add to deck** shows your decks. Pick one (or create one right there) → `POST /api/decks/:id/cards`. The same section can't be added twice (the server replies **409**, and the button already shows **Added ✓**).
- **Remove a card:** on the deck page → `DELETE /api/decks/:id/cards/:sectionId`.

**Privacy rule:** every deck request first checks *"does this deck belong to the person making the request?"* If not, the answer is **404 Not Found**, not "403 Forbidden". This way, someone poking around can't even learn that a deck with that ID exists.

### 9.6 Flashcard practice and the Leitner system

**Files:** `client/src/pages/PracticePage.jsx`, `server/src/utils/leitner.js`

#### What you see

1. Open a deck and click **Practise**.
2. A card shows the front: **IPC 420** and its title.
3. Tap the card to reveal the answer: **BNS 318(4)** and the change note.
4. Press **Got it** or **Missed it**.
5. At the end you see a summary: your score and the cards to review again.

#### The Leitner system, simply

Imagine **five boxes** of flashcards:

```
 Box 1        Box 2        Box 3        Box 4        Box 5
 every day    every 2 days every 4 days every 8 days every 16 days
```

- Every new card starts in **Box 1**.
- **Got it** → the card moves **one box up** (it can't go past Box 5).
- **Missed it** → the card goes **all the way back to Box 1**.
- Each box has a waiting time before the card shows up again: **1, 2, 4, 8 or 16 days**.

So cards you know well show up rarely, and cards you keep forgetting show up every day. This is called **spaced repetition**, and it's a well-known way to remember things long-term.

#### The code

The whole rule is one small function:

```js
function review(box, correct, now = new Date()) {
  const nextBox = correct ? Math.min(box + 1, 5) : 1;          // up one, or back to 1
  const days = [1, 2, 4, 8, 16][nextBox - 1];                   // waiting time for that box
  return { box: nextBox, nextReviewAt: new Date(now.getTime() + days * 24 * 60 * 60 * 1000) };
}
```

It's a **pure function**: the same input always gives the same output, and it doesn't touch the database. That makes it very easy to test.

- `GET /api/decks/:id/due` returns only cards whose `nextReviewAt` time has passed.
- `POST /api/decks/:id/review` with `{ sectionId, correct }` runs `review()` on that card and saves the result.
- If nothing is due, the page says so and offers **Practise all cards anyway**.

---

## 10. Keeping things safe (security)

| Danger | How CodeSwitch protects against it |
| --- | --- |
| Someone steals the database and reads passwords | Passwords are **hashed with bcrypt** (cost 10). Real passwords are never stored. |
| Someone guesses passwords over and over | **Rate limit:** 10 login/register attempts per 15 minutes per internet address. |
| Someone pretends to be another user | Every private request needs a **JWT** signed with a secret only the server knows. Fake or expired tokens get **401**. |
| Someone opens another person's deck | Every deck query includes "and it belongs to this user". Other people's decks return **404**. |
| Someone sends broken or huge data | **zod validation** on every input; the JSON body is capped at 100 KB and annotator text at 20,000 characters. |
| Another website tries to call our API from a visitor's browser | **CORS** allows only our own frontend's address. |
| Common browser attacks | **helmet** adds security headers. React automatically escapes text, so pasted text can't run as code. |
| Secrets leak through GitHub | All secrets come from **environment variables**. `.env` is in `.gitignore`; only `.env.example` (no real values) is committed. |
| Error messages reveal internals | The error handler sends a generic "Something went wrong" for unexpected errors. |
| Finding out who has an account | Login gives the same message for "wrong email" and "wrong password". |

---

## 11. Testing: how we know it works

Tests are small programs that check the real program works. We run them with `npm test`.

**Backend: 91 tests, in 8 files:**

| File | What it checks |
| --- | --- |
| `annotate.test.js` | **41 tests** for the annotator: every citation style, multiple sections, letter suffixes, sub-sections, CrPC and Evidence Act, unknown sections, the converted text, and **things that must NOT match** (dates, money, paragraph numbers, other laws, years, "i.e. a"). |
| `annotate.route.test.js` | The `/api/annotate` endpoint, including too-long and empty text. |
| `leitner.test.js` | Every box move and every waiting time. |
| `sections.test.js` | The seed data is valid and all unverified, seeding twice makes no duplicates, plus every kind of search, filters, ordering, pagination and lookup. |
| `auth.test.js` | Register, duplicate email, bad input, login, wrong password, `/me`, and fake/expired tokens. |
| `rateLimit.test.js` | The 11th login attempt is blocked with **429**. |
| `decks.test.js` | Creating, renaming and deleting decks, adding and removing cards, no duplicates, **another user can't touch your deck**, due cards and reviews. |
| `health.test.js` | The server is alive, and unknown URLs return JSON 404. |

**How tests use a database without touching real data:** `mongodb-memory-server` starts a brand-new, empty MongoDB in memory for each test file and throws it away afterwards.

**Why is `app.js` separate from `index.js`?** `app.js` only *builds* the server; `index.js` connects to the database and *starts* it. Tests import `app.js` directly and send fake requests with Supertest, without opening a real network port.

**Frontend: 5 tests** (Vitest) for the small helper functions (labels like "IPC 420", error messages).

**Manual browser checks:** during the build, every page was also opened in a real browser at **375 pixels wide** (a small phone) and on a desktop, to check there was no sideways scrolling and no errors in the browser console. The full journey was clicked through: register → search → open a section → add to a deck → rename → practise → summary → delete.

---

## 12. How the project was built, step by step

The project was built in **8 phases**. After each phase, the app was run, the tests were run, problems were fixed, and a **git commit** was made. The rule was: *make the core work before polishing*.

| Phase | What was built | Commit message (short) |
| --- | --- | --- |
| **1. Scaffold** | The monorepo folders, an Express server with a `/api/health` route, a React + Vite + Tailwind app, `.env.example` files, `.gitignore`, and root scripts (`npm run dev` starts both apps together using **concurrently**). | "Scaffold monorepo…" |
| **2. Data** | The Section model, `sections.csv` (following the accuracy rules), the seed script, and the search and lookup endpoints, with tests. | "Add Section model, CSV seed data…" |
| **3. Search UI** | The search page (debounced search, filter chips, result cards), the section detail page, the layout (header, footer with disclaimer) and the 404 page. | "Add search page…" |
| **4. Annotator** | The `annotate()` function with 41 tests, the `/api/annotate` endpoint, and the annotator page with highlights, popups, a sample paragraph and Copy converted text. | "Add judgment annotator…" |
| **5. Auth** | The User model, register/login/me, password hashing, JWT, the rate limiter, the auth middleware and tests; on the frontend, AuthContext, the login/register pages and protected routes. | "Add auth…" |
| **6. Decks & practice** | The Deck model, all deck/card/review endpoints, the Leitner function with tests, and the decks, deck and practice pages plus the Add to deck button. | "Add decks and practice…" |
| **7. Polish** | The About page, a clearer flashcard design, frontend tests, and checks for mobile layout, empty states, error states, page titles and the favicon. | "Polish…" |
| **8. Docs & deployment** | README, this walkthrough, HOW_IT_WORKS, DATA_SOURCES, DEPLOY, and `vercel.json`. | "Add docs…" |

### A few tricky problems solved along the way

- **Brand-new offences broke the sort order.** Sections like BNS 111 (organised crime) have no old section number, so their `oldSection` is empty (`null`). MongoDB sorts empty values first, so they appeared at the top of the IPC list. We decided this is fine (it highlights new offences) and made the test check the order on renumbered rows instead.
- **Unique index vs empty values (planned for up front).** The rule "the same old section can't appear twice" would also have blocked *two* brand-new offences (both with an empty old section). The fix was a **partial index**: the uniqueness rule only applies when `oldSection` actually has a value.
- **Sorting numbers stored as text.** Section numbers are text ("34", "120B", "302"), and text normally sorts "302" before "34" because "3" comes first. MongoDB's **numericOrdering collation** sorts them the way humans expect: 34, 96, 107, 120A…
- **Tapping a highlight on a phone opened and immediately closed the popup.** A tap fires a "focus" event (which opened it) and then a "click" event (which toggled it shut). The fix: a click on a phone always *opens* the popup, and tapping elsewhere closes it.
- **The "i.e. a" trap.** An early idea allowed loose spellings of "I.E.A.", which would have matched the common phrase "i.e. a" in normal sentences. The final pattern needs the exact forms "IEA" or "I.E.A.", and a test makes sure "i.e. a" is never highlighted.

---

## 13. Why we made the choices we made

Every design choice has a **benefit** and a **cost** (a "trade-off"). Here are the big ones in simple words. (The developer version with more detail is in `HOW_IT_WORKS.md`.)

### Login token in localStorage, sent in a header

- **Benefit:** it's simple and works even though the frontend and backend are on different websites. The alternative (cookies) needs extra settings to work across websites and extra protection against an attack called CSRF.
- **Cost:** if a hacker managed to run their own JavaScript on our page, they could read localStorage. We lower this risk because React escapes text, we never insert raw HTML, helmet adds protective headers, and tokens expire after 7 days.

### A regex for the annotator, not AI

- **Benefit:** fast, free, predictable, fully testable, and it never makes up a section number.
- **Cost:** it only recognises the citation styles we taught it. Unusual wording (like "the said Code") is missed. For a legal tool, missing a citation is safer than wrongly highlighting one.

### A CSV spreadsheet as the main data source

- **Benefit:** anyone can edit it in Excel, git records every change, and the seed can be re-run safely.
- **Cost:** you can't edit data inside the app, and deleting a CSV row doesn't automatically delete it from the database.

### Cards stored inside the deck

- **Benefit:** one database read loads a whole deck, and adding a card is one safe, all-at-once ("atomic") update that also prevents duplicates.
- **Cost:** it's harder to ask questions across *all* decks at once (e.g. "everything due today in every deck"). A separate cards collection would make that easier.

### The annotator runs on the server

- **Benefit:** the section table stays in one place (the database), the logic is tested once, and other apps could reuse the API.
- **Cost:** each annotation needs an internet request, and the free server may take a moment to wake up.

### MongoDB instead of a SQL database

- **Benefit:** it's part of the MERN stack the internship asks for, and documents fit our data well (a deck *contains* its cards).
- **Cost:** SQL databases are stronger at linking many tables together. Our data is simple, so we don't need that.

### Answering 404 instead of 403 for other people's decks

- **Benefit:** it doesn't reveal that the deck exists.
- **Cost:** a little less precise for debugging, but much better for privacy.

---

## 14. Putting it on the internet (deployment)

The full click-by-click guide is in `docs/DEPLOY.md`. Here's the idea:

```
   Vercel                         Render                          MongoDB Atlas
 (frontend)    ── requests ──▶  (backend API)   ── queries ──▶   (database)
 codeswitch.vercel.app          codeswitch-api.onrender.com      free cluster
```

1. **MongoDB Atlas** hosts the database for free. You create a user, allow connections, and copy a connection address (`MONGODB_URI`). Then you run `npm run seed` from your computer to load the sections.
2. **Render** runs the backend. You tell it: the code is in the `server` folder, install with `npm ci --omit=dev`, and start with `npm start`. You give it the settings `MONGODB_URI`, `JWT_SECRET` and `CLIENT_ORIGIN`.
3. **Vercel** hosts the frontend. You tell it: the code is in the `client` folder, and `VITE_API_URL` is your Render address + `/api`.
4. Finally, you set `CLIENT_ORIGIN` on Render to your Vercel address, so CORS lets the frontend in.

### Why environment variables?

The code is the same on your laptop and on the internet. Only the **settings** change (which database, which secret, which frontend address). Environment variables let you change settings without changing code, and they keep secrets out of GitHub.

| Variable | Where | What it is |
| --- | --- | --- |
| `MONGODB_URI` | server | The database address, including its password |
| `JWT_SECRET` | server | The secret "seal" for login tokens. Long and random. |
| `CLIENT_ORIGIN` | server | The frontend's web address (for CORS) |
| `PORT` | server | Which port to listen on (Render sets this itself) |
| `VITE_API_URL` | client | Where the backend lives |

### Why `vercel.json`?

React Router handles pages inside the browser. But if you refresh the page at `/decks/123`, Vercel's servers look for a *file* called `/decks/123`, don't find one, and show a 404. `vercel.json` says "for any address, send back `index.html`", so React loads and shows the right page.

---

## 15. Running it on your own computer

You need **Node.js 20 or newer** and a MongoDB database (installed locally, run with Docker, or a free Atlas cluster).

```bash
npm run install:all                     # install everything (root, server, client)
cp server/.env.example server/.env      # then put your MongoDB address and a JWT secret in it
cp client/.env.example client/.env
npm run seed                            # load the sections into the database
npm run dev                             # starts the backend (port 5000) and frontend (port 5173)
```

Open **http://localhost:5173**.

To run the tests: `npm test` (no database setup needed; the tests start their own).

---

## 16. What it can't do yet

- **The data is unverified.** Every mapping must be checked by hand against official sources before relying on it.
- **Limited coverage.** 66 IPC sections plus a handful of CrPC and Evidence Act sections. Many less common sections are missing.
- **Sub-sections are matched on the main section.** "Section 376(2) IPC" is looked up as IPC 376 (→ BNS 64), not as the exact sub-section.
- **Some citation styles are not recognised**, like "IPC Section 420" (law name first) or "the said Code".
- **No editing inside the app**: data changes go through the CSV.
- **The free hosting sleeps**: the first request after a quiet period can take up to a minute.

**Future ideas:** cover more CrPC → BNSS and IEA → BSA sections, upload a PDF to the annotator, let users suggest corrections, map at the sub-section level, and translate the other way (new → old).

---

## 17. Quick revision sheet

**One-line pitch:** *"CodeSwitch helps law students move between India's old and new criminal-law section numbers. You can look up a section, paste a judgment to see every old citation converted inline, and drill the new numbers with spaced-repetition flashcards."*

**Stack:** MongoDB + Express + React + Node (MERN), with Tailwind, zod, JWT, bcrypt, Jest and Vitest.

**Questions you might be asked, with short answers:**

- **How does login work?** Register or log in → the server checks the password with bcrypt → it signs a JWT (`{ sub: userId }`, valid 7 days) → the browser stores it in localStorage → an axios interceptor sends it as `Authorization: Bearer …` → the `requireAuth` middleware verifies it and sets `req.userId`.
- **How does the annotator avoid false matches?** A citation must end with a known law name, section numbers are at most 3 digits, dotted short forms must be exact, and there are 41 tests, including negative cases.
- **What is Leitner?** Five boxes. Right → up one box; wrong → back to box 1. The next review comes after 1/2/4/8/16 days depending on the box.
- **Why can't users see each other's decks?** Every query filters by `userId`, and other users' decks return 404.
- **What does idempotent seeding mean?** It upserts on `oldCode + oldSection`, so running it twice gives the same result as running it once.
- **Why debounce the search?** To send one request after the user stops typing (300 ms), not one per keystroke.
- **Why is `app.js` separate from `index.js`?** So tests can use the app without starting a real server or database.
- **How are errors handled?** Routes throw; one error-handler middleware turns zod errors into 400, bad IDs into 404, `httpError` into its status, and anything else into a safe 500.
- **How do you keep secrets safe?** Environment variables, `.env` in `.gitignore`, only `.env.example` committed.
- **What would you improve next?** Verify and expand the data, add sub-section mapping, add a corrections queue, cache sections in memory, and move to httpOnly cookies if the frontend and API share a domain.
