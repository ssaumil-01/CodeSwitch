# Deploying CodeSwitch (free tiers)

Three services, set up in this order:

1. **MongoDB Atlas** hosts the database.
2. **Render** hosts the Express API (`/server`).
3. **Vercel** hosts the React app (`/client`).

Before you start, push the repo to GitHub (Render and Vercel both deploy from a GitHub repo). Check that `server/.env` is **not** in the repo: it is listed in `.gitignore`.

---

## 1. MongoDB Atlas

1. Go to https://www.mongodb.com/cloud/atlas/register and sign up (Google sign-in works).
2. **Create a cluster**: choose the **M0 Free** tier, any cloud provider, and the region nearest your Render region (e.g. AWS Mumbai `ap-south-1` or Singapore). Name it `codeswitch`. Click **Create Deployment**.
3. **Create a database user** (Atlas prompts you, or go to **Security → Database Access → Add New Database User**):
   - Authentication method: Password
   - Username: `codeswitch-app`
   - Password: click **Autogenerate Secure Password** and **copy it somewhere safe**
   - Built-in role: **Read and write to any database**
   - Click **Add User**.
4. **Allow network access** (**Security → Network Access → Add IP Address**):
   - Click **Allow Access from Anywhere** (this fills in `0.0.0.0/0`) → **Confirm**.
   - Why: Render's free tier has no fixed IP address, so Atlas can't allow-list a single IP. Your database is still protected by the username and password.
5. **Get the connection string**: **Database → Connect → Drivers** (Node.js). Copy the string. It looks like:
   ```
   mongodb+srv://<username>:<db_password>@<cluster-host>/?retryWrites=true&w=majority&appName=codeswitch
   ```
6. Edit it: replace `<db_password>` with the real password, and add the database name `codeswitch` after the host and its `/`:
   ```
   mongodb+srv://<username>:<db_password>@<cluster-host>/codeswitch?retryWrites=true&w=majority&appName=codeswitch
   ```
   Keep the real string only in `server/.env` and in Render's environment settings. Never paste it into a file that gets committed.
   If the password contains special characters (`@ : / ? # %`), URL-encode them (e.g. `@` → `%40`), or generate a password without them.

### Seed the Atlas database (run from your laptop)

1. Open `server/.env` and set `MONGODB_URI` to the Atlas string from step 6.
2. From the repo root run:
   ```bash
   npm run seed
   ```
   You should see `[seed] 83 rows read: 83 inserted, 0 updated`.
3. Check it in Atlas: **Database → Browse Collections → codeswitch → sections**.
4. Every time you edit `sections.csv` later (for example, after verifying rows), run `npm run seed` again with the same `MONGODB_URI`. It updates rows in place.
5. To get back to local development, point `MONGODB_URI` back at your local database.

---

## 2. Render (the API)

1. Go to https://render.com and sign up with GitHub.
2. **New + → Web Service → Build and deploy from a Git repository**, and pick your repo.
3. Fill in:

   | Field | Value |
   | --- | --- |
   | Name | `codeswitch-api` (this becomes `https://codeswitch-api.onrender.com`) |
   | Region | Same as or near your Atlas region (e.g. Singapore) |
   | Branch | `main` |
   | Root Directory | `server` |
   | Runtime | Node |
   | Build Command | `npm ci --omit=dev` |
   | Start Command | `npm start` |
   | Instance Type | Free |

   `--omit=dev` skips Jest and the test-only MongoDB binary, which makes the build faster.

4. **Environment Variables** (Advanced → Add Environment Variable):

   | Key | Value |
   | --- | --- |
   | `MONGODB_URI` | the Atlas string from step 1.6 |
   | `JWT_SECRET` | a long random string. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `CLIENT_ORIGIN` | `http://localhost:5173` for now; you'll change it after step 3 |
   | `NODE_ENV` | `production` |
   | `NODE_VERSION` | `20` |

   Don't set `PORT`: Render provides it and the server reads it automatically.

5. Under **Advanced → Health Check Path**, enter `/api/health`.
6. Click **Create Web Service**. Watch the logs until you see `[db] connected` and `[server] listening`.
7. Test it: open `https://codeswitch-api.onrender.com/api/health`. You should see `{"status":"ok",...}`. Also try `https://codeswitch-api.onrender.com/api/sections/lookup/IPC/302`.

**Note:** free Render services go to sleep after about 15 minutes with no traffic. The first request after that takes 30–60 seconds while the service wakes up. That's normal, so mention it if you demo the project.

---

## 3. Vercel (the React app)

1. Go to https://vercel.com and sign up with GitHub.
2. **Add New… → Project**, then import your repo.
3. Configure:

   | Field | Value |
   | --- | --- |
   | Framework Preset | Vite (auto-detected) |
   | Root Directory | click **Edit** → choose `client` |
   | Build Command | `npm run build` (default) |
   | Output Directory | `dist` (default) |

4. **Environment Variables**:

   | Key | Value |
   | --- | --- |
   | `VITE_API_URL` | `https://codeswitch-api.onrender.com/api` (your Render URL + `/api`, no trailing slash) |

   Vite bakes this value in **at build time**. If you change it later, redeploy (**Deployments → ⋯ → Redeploy**).

5. Click **Deploy**. You get a URL like `https://codeswitch-xyz.vercel.app`.
6. `client/vercel.json` already rewrites every path to `index.html`, so deep links like `/decks/123/practice` work on refresh.

---

## 4. Connect them (CORS)

1. Back in Render → your service → **Environment**, set `CLIENT_ORIGIN` to your Vercel URL, e.g. `https://codeswitch-xyz.vercel.app` (no trailing slash).
   - To allow more than one origin (e.g. a custom domain as well), separate them with commas: `https://codeswitch-xyz.vercel.app,https://codeswitch.in`
2. Save. Render redeploys automatically.
3. Open the Vercel URL. Search for `420`, register, and add a section to a deck.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| "Cannot reach the server" in the app | Render is waking up (wait a minute), or `VITE_API_URL` is wrong. Redeploy Vercel after fixing it. |
| Browser console shows a CORS error | `CLIENT_ORIGIN` on Render doesn't exactly match the Vercel URL (check `https`, no trailing slash). |
| Render log: `MongoServerSelectionError` | Atlas Network Access doesn't include `0.0.0.0/0`, or the password in `MONGODB_URI` is wrong or not URL-encoded. |
| Render log: `JWT_SECRET must be set in production` | Add the `JWT_SECRET` env var. |
| Search returns nothing | You haven't run `npm run seed` against Atlas yet. |
| Refreshing `/decks` on Vercel gives 404 | Vercel's Root Directory isn't `client`, so `vercel.json` isn't being picked up. |
