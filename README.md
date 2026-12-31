# AdHue

A quiz app for learning the language of digital marketing: timed questions, combos, daily streaks and a leaderboard.

## Run it on your computer

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm start
```

Then open http://localhost:3000. On Windows you can double-click `Start_LearnWise.bat` instead.

It uses the Supabase project named in `.env`, so accounts and scores you create locally are real ones.

## Set up Supabase

Run [`supabase/001_points_streaks_leaderboard.sql`](supabase/001_points_streaks_leaderboard.sql) once in Supabase > SQL Editor. It adds two tables and one view, and changes nothing that already exists.

## Put it online

The site runs on Vercel. In Project Settings > Environment Variables, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

## Where to change things

| To change | Edit |
|---|---|
| App name, timers, points, unlock score | `public/config.js` |
| Questions, explanations, walkthrough steps, Leo's lines | `public/content.js` |
| How points and streaks are worked out | `public/game-rules.js` |
| Screens | `public/app.js` |
| Look | `public/styles.css` |
| The chameleon | `public/mascot.js` |
| Server (same code locally and live) | `api/index.js` |

## Test

```bash
npm test
```

Tests use a stand-in for Supabase (`test/fake-supabase.js`) and never touch the real one.
