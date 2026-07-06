# Suuqa Ganacsiye

A shop directory for Bosaso. Buyers browse real shop inventory and reserve
items over WhatsApp. Shop owners list their products for free, subject to
admin approval. Admins moderate every shop before it goes live.

## What's in this project

```
suuqa-ganacsiye/
├── server.js          # Express API + serves the frontend
├── db.js              # Simple file-based data layer (data/db.json)
├── package.json
├── .env.example        # copy to .env and fill in
├── public/             # buyer + shop-owner facing site
│   ├── index.html       # homepage — browse shops
│   ├── sell.html         # shop signup form
│   ├── manage.html       # shop owner dashboard (add/edit items)
│   ├── app.js / sell.js / manage.js
│   └── styles.css
└── admin/              # admin-only dashboard
    ├── index.html
    └── admin.js
```

## How the pieces fit together

- **Buyers** open the homepage, search/filter shops, and tap **Reserve** on
  an item — that opens WhatsApp with a pre-filled message to the shop's
  number. No account needed.
- **Shop owners** fill out the form on `/sell.html`. This creates a shop with
  status `pending` and gives them a one-time dashboard link
  (`/manage.html?id=...&token=...`) — save that link, it's their only way
  back in. There's no password system; the link itself is the key.
- **Admins** log into `/admin` with a single shared password (set in `.env`)
  and can approve, reject, feature, or delete any shop. Only `approved`
  shops show up on the public homepage.

## Running it locally

You'll need [Node.js](https://nodejs.org) (v18 or newer) installed.

```bash
cd suuqa-ganacsiye
npm install
cp .env.example .env
# open .env and set ADMIN_PASSWORD to something real
npm start
```

Then open:
- `http://localhost:3000` — the public site
- `http://localhost:3000/admin` — the admin dashboard (log in with your `ADMIN_PASSWORD`)

## Putting it online

This runs on any host that supports Node.js. Two easy free/cheap options:

**Render.com** (simplest)
1. Push this folder to a GitHub repo.
2. Create a new "Web Service" on Render, connect the repo.
3. Build command: `npm install` — Start command: `npm start`.
4. Add environment variables `ADMIN_PASSWORD` and `SESSION_SECRET` in Render's dashboard.
5. Deploy — Render gives you a public URL immediately.

**Railway.app** — same idea: connect the repo, set the two environment
variables, deploy.

Either way, once it's live you'd point your own domain (e.g.
`suuqaganacsiye.com`) at it.

## Current limitations (by design, for this first version)

- **Data storage**: shops/products are saved to a JSON file (`data/db.json`)
  on the server. This is fine for testing with real users, but for a lot of
  concurrent traffic you'd want to move to a real database (Postgres is the
  usual next step — `db.js` is written so only that one file would need to
  change).
- **No payments yet.** Reserve-and-confirm happens over WhatsApp; adding
  EVC Plus/Zaad online payment is a natural next milestone.
- **No product photos yet.** Keeping the MVP simple; photos need file
  storage (e.g. Cloudinary or S3) which is worth adding once you've
  validated shop owners will actually use this.
- **Single shared admin password**, not per-admin accounts. Fine for one or
  two people moderating; upgrade to real admin accounts if the team grows.

## Suggested next steps

1. Deploy it (Render, 10 minutes) and get a real URL.
2. Onboard 5–10 real Bosaso shops yourself — walk them through `/sell.html`.
3. Approve them from `/admin` and watch how buyers actually use it.
4. Add photos, then payments, based on what people actually ask for.
