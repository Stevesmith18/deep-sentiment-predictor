# Deep Sentiment Predictor

A web app that labels a review as positive, negative or neutral, explains why, and keeps a history for each user.

## Features

- Classifies text with Gemini and shows a confidence score and a short explanation
- Falls back to a simple keyword classifier when there is no API key or the request fails
- Lets people register and log in, and keeps each person's results separate
- Charts the share of positive, negative and neutral results
- Searches and filters the history, and exports it as a CSV file

## A note on the name

Some labels in the app mention an LSTM. The project does not contain a trained LSTM model: predictions come from the Gemini API or from the keyword fallback. The confidence score is Gemini's own estimate, or a simple word-count formula in the fallback.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```
git clone https://github.com/Stevesmith18/deep-sentiment-predictor.git
cd deep-sentiment-predictor
npm install
npm run dev
```

Then open http://localhost:3000.

To use Gemini, create a file called `.env` before you start the app:

```
GEMINI_API_KEY=your-key
```

Without a key, the app uses the keyword fallback, and everything else works the same.

## Other commands

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the site and server into `dist` |
| `npm start` | Runs the built version. Set `NODE_ENV=production` first |
| `npm run lint` | Checks the TypeScript types |

## Limitations

This is a learning project, so don't use it with real accounts or passwords:

- Passwords are hashed with plain SHA-256. A real app should use a salted, slow hash such as bcrypt or Argon2.
- Login tokens are not signed and never expire.
- Data is stored in one JSON file, `data/db.json`, which won't cope with many users at once.
- The keyword fallback only counts words, so it misreads phrases like "not good".

## Built with

TypeScript, React, Express, Vite, Tailwind CSS and the Gemini API.

| Path | Contents |
| --- | --- |
| `server.ts` | API routes, login, Gemini request and keyword fallback |
| `src/App.tsx` | The interface |
| `src/database/db.ts` | Reads and writes the JSON file |
