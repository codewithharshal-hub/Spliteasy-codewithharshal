# SplitEasy

Split expenses with friends. Add friends, log who paid, and see who owes whom, then settle up.

**Live app:** https://spliteasy-codewithharshal.vercel.app
**Backend repo:** https://github.com/codewithharshal-hub/Spliteasy-backend-codewithharshal

> The backend runs on a free Render plan. After a quiet period the first request can take about a minute.

## Features
- Register and log in (your data is saved to your own account)
- Several groups per account: Trip, Hostel mess, Flat rent, Birthday party or Custom
- Add friends to a group, add expenses with a category and a date
- Three ways to split: equal, exact amounts, or percentages
- Edit and delete expenses, search the expense list
- **Settle up** tab: shows who pays whom with the fewest payments, Mark paid and Undo
- Summary with totals, charts and each person's balance
- Share on WhatsApp, download CSV, print or save as PDF
- Dark mode

## Built with
React 19, Vite, Tailwind CSS 4. Tests use Vitest and Testing Library.

## Run it on your computer
You need Node 20 or newer and the [backend](https://github.com/codewithharshal-hub/Spliteasy-backend-codewithharshal) running.

<img width="580" height="851" alt="image" src="https://github.com/user-attachments/assets/13c7d135-5319-42c8-bfba-189e54faf744" />

```bash
npm install
npm run dev
```

The app opens on http://localhost:5173 and talks to http://localhost:5000 by default.
To use another backend, create a `.env` file:

```
VITE_API_URL=https://your-backend.example.com
```

## Tests
```bash
npm test
```

50 tests run in a simulated browser against an in-memory fake server, so nothing touches a real database. They cover:
- login, register, sessions and logout
- renaming, creating and deleting groups
- friends, expenses, Mark paid and Undo
- the settle-up maths (no paise lost, fewest payments)

## How money is handled
All amounts are stored as whole paise (integers), never as decimals, so a split of Rs 100 between 3 people becomes 33.34 + 33.33 + 33.33 and nothing is lost.

## Deploy
The app is deployed on Vercel from the `main` branch. Set `VITE_API_URL` to the backend address and redeploy. The value is built into the site, so it is not a secret.

## Known limits
- The login token is kept in the browser (localStorage) for 7 days.
- No password reset yet.
