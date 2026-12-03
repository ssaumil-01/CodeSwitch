# How CodeSwitch works (developer notes)

These notes are for you, the developer, so you can explain every part of the project in an interview. For a slower, beginner-level tour of the whole project, read [PROJECT_WALKTHROUGH.md](PROJECT_WALKTHROUGH.md).

---

## 1. The JWT auth flow, end to end

**Files:** `server/src/routes/auth.js`, `server/src/middleware/auth.js`, `client/src/context/AuthContext.jsx`, `client/src/lib/api.js`, `client/src/components/ProtectedRoute.jsx`

### Registering

1. The user fills in `/register`. `AuthPage.jsx` checks the fields in the browser first (instant feedback), then calls `register()` from `AuthContext`.
2. `axios` sends `POST /api/auth/register { name, email, password }`.
3. The request passes the **rate limiter** (10 attempts per 15 min per IP, shared between login and register), then **zod** validates it: valid email, password 8–72 characters. (The limit is 72 because bcrypt ignores anything past 72 bytes.) The email is trimmed and lower-cased.
4. If the email exists → `409`. Otherwise the password is hashed with **bcrypt, cost 10**. bcrypt adds a random salt and is deliberately slow (around 2¹⁰ rounds), so a leaked database is expensive to brute-force. Only `passwordHash` is stored, never the password.
5. The server signs a **JWT**: `jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: '7d' })`. A JWT is three base64 parts, `header.payload.signature`. Anyone can read the payload, but only someone holding `JWT_SECRET` can produce a valid signature, so the server can trust `sub` without a database lookup.
6. The response is `{ token, user }`. `user` comes from `toPublic()`, which strips the hash.
7. The client stores the token in `localStorage` and puts `user` into React context, so every component knows who is logged in.

### Logging in

Same flow: find the user by email, then `bcrypt.compare(password, hash)`. A wrong email and a wrong password return the **same** `401 "Invalid email or password"`, so attackers can't find out which emails have accounts.

### Making an authenticated request

1. The axios **request interceptor** in `api.js` runs before every request and adds `Authorization: Bearer <token>` if a token exists.
2. On the server, `requireAuth` splits the header, calls `jwt.verify` (this checks both the signature and the expiry), and sets `req.userId = payload.sub`.
3. Deck routes always query `{ _id: req.params.id, userId: req.userId }`, so a user can only ever load their own documents. Someone else's deck simply isn't found, which gives **404, not 403**. That way an attacker can't even learn that a deck with that ID exists.

### Staying logged in, and logging out

- On page load, `AuthContext` sees a saved token and calls `GET /api/auth/me` to turn it back into a user. While that runs, `loading = true`, so `ProtectedRoute` shows a spinner instead of wrongly redirecting to the login page.
- An axios **response interceptor** watches for `401`. If the token has expired or been tampered with, it is deleted and the user becomes logged out.
- Logout just deletes the token from `localStorage`. JWTs are stateless, so there's no server-side session to destroy. The trade-off: a stolen token stays valid until it expires (7 days).

### Protected pages

`ProtectedRoute` checks `user`. If there isn't one, it renders `<Navigate to="/login" state={{ from: currentPath }} />`. After a successful login, `AuthPage` navigates to `location.state.from`, so the user lands back where they started (e.g. the section page where they clicked "Add to deck").

---

## 2. The annotator regex, pattern by pattern

**File:** `server/src/utils/annotate.js` (41 tests in `server/tests/annotate.test.js`)

The annotator is a **pure function**: `annotate(text, sections) → segments`. It has no database access and no Express, which is why it's easy to test.

A citation has three parts: **[intro] numbers [joiner] act**. Each part is a small regex string, and they are glued together into one big regex.

| Piece | Regex (simplified) | Matches | Why |
| --- | --- | --- | --- |
| `INTRO` | `\b(?:sections?\|secs?\.?\|ss?\.\|u\s*/\s*ss?\.?)\s*` | `Section`, `Sections`, `Sec.`, `S.`, `ss.`, `u/s`, `U/S` | The `\b` stops it matching the "s." at the end of words like "years." |
| `NUM` | `\b\d{1,3}(?:[a-z]{1,2})?(?![a-z0-9])(?:\s?\(\d{1,2}\))?` | `420`, `498A`, `304B`, `376(2)` | **1–3 digits** means years like `2020` can never match (the highest section in these acts is 511). The lookahead `(?![a-z0-9])` stops it eating letters of a following word (`34IPC`). |
| `SEP` | `,`, `, and`, `/`, `&`, `and`, `or`, `r/w`, `read with` | `302/34`, `302, 307 and 34`, `302 r/w 34` | Lets one citation contain several sections. |
| `ITEM` | `(INTRO)?NUM` | `Section 34` inside `Section 302 read with Section 34 IPC` | Each number in the list may repeat the intro word. |
| `JOIN` | `\s*(?:,\s*)?(?:of\s+)?(?:the\s+)?` | ` of the `, `, `, ` ` | Connects the numbers to the act name. |
| `ACT` (IPC) | `I\.\s?P\.\s?C\.?\|IPC\|(?:Indian\s+)?Penal\s+Code(?:,?\s+1860)?` | `IPC`, `I.P.C.`, `Indian Penal Code, 1860` | |
| `ACT` (CrPC) | `Cr\.?\s?P\.?\s?C\.?\|Code\s+of\s+Criminal\s+Procedure…\|Criminal\s+Procedure\s+Code` | `CrPC`, `Cr.P.C.`, `Cr. P.C.`, `Code of Criminal Procedure, 1973` | |
| `ACT` (IEA) | `I\.E\.A\.?\|IEA\|(?:Indian\s+)?Evidence\s+Act…` | `IEA`, `I.E.A.`, `Evidence Act` | Dotted forms need **every** dot, so `i.e. a` in normal prose can't match. |

The full regex is:

```
(INTRO)?  (ITEM (SEP ITEM)*)  JOIN  (ACT_IPC | ACT_CRPC | ACT_IEA)  (?![a-z])
  grp 1        grp 2                          grp 3
```

It uses the flags `g` (find every match) and `i` (case-insensitive).

**The key rule that prevents false positives: a match must end in an act name.** "paragraph 34", "Rs. 420", "Section 420 of the Companies Act" and "on 12.03.2020" all fail because no IPC/CrPC/IEA name follows the number. "FIR No. 123/2021 u/s 379 IPC" works because `2021` has four digits, so the list `123/2021` breaks, `123` alone isn't followed by an act, and the scan moves on to `u/s 379 IPC`.

**Turning matches into segments:**

1. `text.matchAll(CITATION_RE)` gives each citation with its index.
2. Text before the citation becomes a `{ type: 'text' }` segment.
3. Inside the citation, a second regex (`NUMBER_RE`) finds each number. Each number becomes a `{ type: 'ref' }` segment. The first ref also covers the intro (`"Sections 302"`), the last ref also covers the act (`"34 IPC"`), and the separators between them (`"/"`) are text segments.
4. Each ref gets `oldCode` (from the act name), `oldSection` (upper-cased, sub-section dropped, so `376(2)` is matched as `376`), a `group` number shared by refs from the same citation, and `match`, which is looked up in a `Map` keyed by `"IPC:420"` (O(1) per ref) and is `null` if the section is unknown.

**Invariant (tested):** joining every segment's `value` gives back the original text exactly. Nothing is lost or duplicated.

`toConvertedText(segments)` walks the segments. After the last ref of each `group`, it appends `[now BNS 103(1), BNS 3(5)]`, or `IPC 377: repealed` / `IPC 999: no mapping found`.

**Known limits:** it won't catch a citation where the act name comes first ("IPC Section 420"), or one where the act is only implied by earlier text ("...the said Code"). Both would need context tracking. Missing a citation is a deliberate trade-off: for a legal tool, a false highlight is worse than a missed one.

---

## 3. Leitner scheduling

**File:** `server/src/utils/leitner.js` (tests in `server/tests/leitner.test.js`)

The Leitner system uses five boxes. Every card starts in box 1.

| Answer | New box |
| --- | --- |
| Got it | current box + 1 (max 5) |
| Missed it | box 1 |

The next review is scheduled from the **new** box: box 1 → 1 day, 2 → 2 days, 3 → 4, 4 → 8, 5 → 16. The intervals double, so cards you know well show up rarely, and cards you keep missing show up every day.

```js
function review(box, correct, now = new Date()) {
  const nextBox = correct ? Math.min(box + 1, 5) : 1;
  return { box: nextBox, nextReviewAt: new Date(now.getTime() + INTERVAL_DAYS[nextBox - 1] * DAY_MS) };
}
```

`now` is a parameter so tests can pass a fixed date. New cards get `nextReviewAt = now`, so they are due immediately. `GET /decks/:id/due` filters cards with `nextReviewAt <= now`. `POST /decks/:id/review` loads the deck (ownership checked), finds the card, applies `review()`, and saves.

---

## 4. How the frontend talks to the backend

- **One axios instance** (`client/src/lib/api.js`) with `baseURL = import.meta.env.VITE_API_URL`. Vite replaces `import.meta.env.VITE_*` at build time, which is why Vercel needs a redeploy after the variable changes.
- **Request interceptor** adds the Bearer token. **Response interceptor** (registered in `AuthContext`) logs the user out on 401.
- **`errorMessage(err)`** turns any failure into one sentence: zod details from a 400, the server's `error` text, or "Cannot reach the server" when there was no response at all.
- **CORS:** the API and the client live on different domains (onrender.com vs vercel.app), so the browser asks the API "may this origin call you?". `cors({ origin: CLIENT_ORIGIN })` answers yes only for your frontend. Because auth uses a header rather than cookies, no `credentials` setup is needed.
- **Search page:** the input is debounced (`useDebounce`, 300 ms), so typing "cheating" sends one request rather than eight. Each request gets an `AbortController`, so an older, slower response can't overwrite a newer one. Filters live in the URL query string, so the back button and shared links keep them.
- **Every page has the same states:** loading (`Spinner`), error (`ErrorBox` with a retry button), empty (`EmptyState`), and data.
- **Server responses are always JSON.** Validation errors come back as `400 { error, details: [{ field, message }] }`. The register form maps `details` onto the matching input fields.

---

## 5. Five design decisions you'll likely be asked about

### 1. JWT in localStorage with a Bearer header (vs an httpOnly cookie)

- **Why:** the client (Vercel) and API (Render) are on different sites. Cross-site cookies need `SameSite=None; Secure`, CORS `credentials: true`, and protection against CSRF, and some browsers block third-party cookies entirely. A Bearer header just works, and the code is easy to follow.
- **Trade-off:** JavaScript can read `localStorage`, so an XSS bug could steal the token. Mitigations: React escapes output by default, there is no `dangerouslySetInnerHTML`, helmet sets security headers, and tokens expire after 7 days. With a shared domain (e.g. `api.codeswitch.in` + `codeswitch.in`), an httpOnly `SameSite=Lax` cookie would be the safer upgrade.

### 2. A regex-based, pure-function annotator (vs NLP / an LLM)

- **Why:** citations follow a small set of conventions. A regex is deterministic, fast (microseconds for 20,000 characters), free, works offline, and can be unit-tested case by case: 41 tests document exactly what it does and doesn't match. It's a pure function, so it doesn't need a database or a server to test.
- **Trade-off:** it only knows the patterns written into it ("the said Code" isn't caught), and the regex needs careful reading. An LLM would handle more phrasing, but it would be slower, cost money, and could invent a mapping, which is unacceptable in a legal tool. The design keeps the *mapping* in the database and uses the regex only to *find* references, so nothing gets invented.

### 3. A CSV file as the source of truth, with a `verified` flag and an idempotent seed

- **Why:** the data owner is a law student, not a developer. A spreadsheet is the tool they already use. The CSV is version-controlled, so every correction shows up as a reviewable git diff. Upserting on `oldCode + oldSection` means the seed can be re-run any time without creating duplicates. `verified: false` plus the "Unverified" badge makes uncertainty visible instead of hidden.
- **Trade-off:** there's no in-app editing, and deleting a CSV row doesn't delete it from the database. An admin UI or a "suggest a correction" queue is the next step (listed under Future work).

### 4. Cards embedded inside the Deck document (vs a separate `cards` collection)

- **Why:** a deck and its cards are always read together. Embedding means one query loads a whole deck, and adding a card is a single atomic update. The `{ 'cards.sectionId': { $ne: id } }` filter plus `$push` prevents duplicates even if two requests arrive at the same time.
- **Trade-off:** a MongoDB document can be at most 16 MB (tens of thousands of cards, far beyond any realistic deck), and queries across all of a user's decks ("everything due today, in any deck") are harder. If that feature mattered, a separate `cards` collection indexed on `{ userId, nextReviewAt }` would be better.

### 5. Annotation runs on the server (vs in the browser)

- **Why:** the server already holds the section table, so the browser doesn't have to download every mapping. There is one tested implementation (Jest), and the API is reusable by other clients (a browser extension, a PDF tool). Input is capped at 20,000 characters by zod and the JSON body at 100 KB, which bounds the work per request.
- **Trade-off:** each annotation is a network round trip, and the free Render instance may be asleep. Running it in the browser would be instant and work offline, but the mapping table and the logic would then live in two places. Today's handler loads all sections per request, which is fine for a few hundred rows; an in-memory cache would be the next step if the table grows to thousands.

### Bonus points worth mentioning

- **404 instead of 403** for other users' decks, so the existence of a deck isn't revealed.
- **Central error handler:** routes just `throw`, and Express 5 forwards errors from async handlers automatically. One file maps zod errors to 400, bad ObjectIds to 404, `httpError(…)` to its status, and everything else to a generic 500, so stack traces never leak.
- **`app.js` is separate from `index.js`,** so Supertest can import the app without opening a port or connecting to a real database. Tests use `mongodb-memory-server`.
- **`trust proxy`** is set because Render puts a proxy in front of the app. Without it, every user would share the proxy's IP and the rate limiter would lock everyone out at once.
