# HealthCoverSim — Private Health Insurance Quote Simulator

A small full-stack app (React + Node/Express + SQLite) that creates, views, edits and deletes health
insurance quotes and explains the estimated monthly and yearly premium in plain English.
*Learning simulator only — not financial advice and not real insurer pricing.*

## 1. How to install and run

Requirements: **Requires Node.js 18–24 (LTS recommended** (tested on Node 22) and npm.

```bash
# 1. install dependencies for both parts
npm run setup            # or: cd server && npm install  and  cd ../client && npm install

# 2. (optional) create the database now with demo data - otherwise it is created on first server start
cd server && node db.js --seed && cd ..

# 3. start the backend (terminal 1)  ->  http://localhost:3001
npm run server

# 4. start the frontend (terminal 2) ->  http://localhost:5173
npm run client
```

Open **http://localhost:5173**. The Vite dev server proxies `/api` calls to the Express server on port 3001,
so both must be running.

Run the automated checks (calculation, validation, database schema): `npm test`

## 2. How the database is created

* `server/init.sql` defines the single `quotes` table (all input fields from the brief + `created_at`),
  including `CHECK` constraints so SQLite itself rejects bad values.
* `server/db.js` opens (or creates) `server/data/healthcover.db` and runs `init.sql`
  (`CREATE TABLE IF NOT EXISTS`, so it is safe to run repeatedly). It runs automatically when the server starts.
* `node db.js --init` creates the file manually; `node db.js --seed` also inserts three demo quotes
  (`server/seed.sql`), the first being the assignment's Section 7 worked example.
* Only the **inputs** are stored. The premium is **calculated every time a quote is displayed**, so all pricing
  logic lives in one file (`server/calc.js`). `applicant2_age` / `applicant2_cover_history` are `NULL` for Single cover
  and the code null-checks them before use.
* To reset: delete `server/data/healthcover.db` and restart the server.

## 3. How the quote calculation works

Hospital and extras are priced **separately**, then added.

| Step | Rule |
|---|---|
| Hospital per adult | tier price × (1 + that adult's LHC loading). Basic $90, Bronze $120, Silver $160, Gold $220 |
| Hospital total | sum over the adults (1 for Single, 2 for Couple/Family) |
| Extras total | tier price × number of adults. Basic $25, Standard $45, Premium $70 |
| Family fee | +$30/month, only for Family, added once, automatically |
| **Monthly premium** | hospital total + extras total + family fee |
| Yearly before discount | monthly × 12 |
| Yearly after discount | yearly before × (1 − discount%) — **only when paying Yearly** |

**LHC loading** (hospital only, never extras, calculated per applicant):
history **Yes** → 0%; **No** and age > 30 → (age − 30) × 2%; **No** and age ≤ 30 → 0%;
**Not sure** → 0% and a warning that the quote may be inaccurate. If hospital cover is **None**, no loading applies.

Money is calculated in whole cents and rounded once per figure to avoid floating-point errors.

**Worked example (Section 7):** Family, A1 age 40 / No history, A2 age 35 / Yes, Silver, Standard, Yearly 5%:
hospital $192 + $160 = $352; extras $45 × 2 = $90; family fee $30 → **monthly $472**, yearly before discount **$5,664**,
yearly after 5% discount **$5,380.80**. This is asserted in `server/test.js`.

## 4. How Family cover is calculated

Family = **2 adults** priced exactly like a Couple (each adult has their own hospital price and LHC loading;
extras × 2) **plus a flat $30/month Family upgrade fee** that covers dependent children. Children's ages are not
collected and children are not priced individually. The fee is added once to the monthly premium (so it is also
inside the yearly figure and subject to the annual discount) and the user never enters it.

## 5. API

| Method & path | Purpose |
|---|---|
| `GET /api/quotes` | list quotes with headline premiums |
| `GET /api/quotes/:id` | one quote + full calculated breakdown |
| `POST /api/quotes` | create (validated) |
| `PUT /api/quotes/:id` | update (validated) |
| `DELETE /api/quotes/:id` | delete |

The backend re-validates everything (`server/validate.js`) so direct API calls cannot bypass the frontend:
bad input returns **400** with per-field messages, unknown ids **404**, malformed JSON **400**; no stack traces are returned.
Example: `curl -X POST localhost:3001/api/quotes -H "Content-Type: application/json" -d '{"cover_type":"Couple"}'`

Design choices the brief left open: a quote with **both** hospital and extras set to None is rejected (it would be a
$0 quote); annual discount is validated whenever supplied but only *used* when paying Yearly; for Single cover any
Applicant 2 data sent is discarded.

## 6. AI-use statement  

* **Tool:** Claude (Anthropic).
* **What it helped with:** The AI helped me with debugging the code and also I asked it to help make this read me file.
* **What I personally checked or implemented:** I read through calc.js and I calculated the Section 7 example by hand and got $472 / $5,664 / $5,380.80, matching the app. I tested edge cases including age 17 and 101, discount 11, Couple without Applicant 2, “Not sure” history, and hospital None.
* **One decision I made myself:** A decision I made is rejecting a quote where hospital and extras are both None, I made this decision to make sure that there is less chance of a misleading quote.

## 7. Limitation

The simulator uses simplified pricing: the real Lifetime Health Cover scheme caps the loading at 70% and removes it
after 10 years of continuous cover, whereas here loading = (age − 30) × 2% with no cap (up to 140% at age 100),
and prices are flat per tier rather than varying by state, age or insurer. There is also no authentication, so
all quotes are visible to anyone who can reach the app.

## Project structure

```
server/  index.js (start) · app.js (routes) · calc.js (pricing logic) · validate.js · db.js · init.sql · seed.sql · test.js
client/  src/App.jsx (router) · pages/ (list, detail, form) · components/QuoteFormFields.jsx · validation.js · api.js
```
