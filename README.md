# Poker Night Stats

A small, build-free website for recurring poker sessions. GitHub Pages hosts the HTML/CSS/JavaScript; Supabase stores players and results in PostgreSQL.

## Features

- Reusable player list
- Start one active session and select participants
- Record the winner with one click
- Leaderboard with participations, wins, and win percentage
- Recent session history
- Public read-only statistics and authenticated admin editing
- Responsive light/dark design

## 1. Create Supabase database

1. Create a free project at https://supabase.com/.
2. Open **SQL Editor**, paste all of `schema.sql`, and run it once.
3. Open **Authentication → Users** and create your admin user with email and password.
4. Open **Authentication → Providers → Email** and disable new-user sign-ups after creating the admin. The website only implements login, not registration.
5. Open **Project Settings → API** and copy the project URL and the public anon/publishable key.

## 2. Configure the site

Edit `config.js`:

```js
window.POKER_CONFIG = {
  SUPABASE_URL: "https://YOUR_PROJECT.supabase.co",
  SUPABASE_ANON_KEY: "YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY"
};
```

The browser must see this public key. Security comes from the Row Level Security policies in `schema.sql`. Never put a Supabase `service_role` or secret key in this repository.

## 3. Test locally

ES modules do not work reliably by opening `index.html` directly. From this folder, run:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## 4. Publish using GitHub Pages

1. Create a GitHub repository, for example `poker-night-stats`.
2. Add these files and push to the `main` branch.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select `main` and `/ (root)`, then save.
6. GitHub will show the public URL, normally `https://YOUR_USERNAME.github.io/poker-night-stats/`.

## Data model

- `players`: recurring players
- `poker_sessions`: date, status, and winner
- `session_players`: participants in each session

Win rate is `wins / completed sessions participated in`.

## Deliberately kept simple

There is no build step, framework, separate server, realtime subscription, or custom backend. Supabase-specific calls are isolated in `app.js`, and the underlying database is standard PostgreSQL.
