# DeepSentiDB — Deep Sentiment LSTM Predictor & Database

A full-stack, highly responsive sentiment analysis application featuring robust user authentication (hashed credentials), a real-time semantic analysis engine with state-of-the-art fallback capability, and persistent query-friendly JSON-based database collections.

## Features

- **Secure User Registration & Login**: Users are stored securely in a local `users` document collection with passwords hashed via modern SHA-256 protocols (no plain-text storage).
- **Deep Sentiment Classifier**: Classifies movie, book, or user review semantics into Positive, Negative, or Neutral sentiments with calculated confidence scores.
- **Server-Side Gemini Integration**: Utilizes the modern `@google/genai` model `gemini-3.5-flash` for high-quality semantic evaluation, with an autonomous rule-based NLP fallback classifier if the key is not configured.
- **Persistent Collections Ledger**: Tracks review histories by user in a custom, document-oriented `predictions` collection saved directly in `./data/db.json`.
- **Responsive Dashboard & Metrics**:
  - Live charts showing positive, negative, and neutral distribution.
  - Average confidence accuracy.
  - Full search, filter-by-sentiment, and database refresh capabilities.
- **Export Prediction History**: One-click download of your entire prediction history ledger to a structured, universally readable `.csv` document.

---

## How to Run the App Locally on Your Computer (Localhost)

Follow these steps to run this application on your local machine:

### Prerequisite Checklist
1. **Node.js** (v18 or higher recommended) installed on your computer. Download from [nodejs.org](https://nodejs.org/).
2. A terminal (Command Prompt, PowerShell on Windows, or Terminal on macOS/Linux).

---

### Step 1: Export & Extract the Project
1. Open the **Settings/Export Menu** in the **Google AI Studio** interface.
2. Select **Export to ZIP** or **Export to GitHub**.
3. Download the ZIP file to your computer and extract it into a folder (e.g., `deepsentidb/`).

### Step 2: Configure Environment Variables
1. In the root directory of the extracted project, duplicate `.env.example` and rename the new file to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Open the `.env` file in any text editor and paste your Google Gemini API Key:
   ```env
   GEMINI_API_KEY="AIzaSyYourActualGeminiApiKeyGoesHere"
   ```
   *(Note: If you leave this blank or do not have a key, the application will automatically activate its built-in rule-based fallback NLP classifier so that you can still use all registration, prediction, saving, and history features!)*

### Step 3: Install Dependencies
Open your terminal inside the project directory and run:
```bash
npm install
```

### Step 4: Run the App on Localhost
Start the combined React + Express development server by running:
```bash
npm run dev
```

The terminal will print:
```text
DeepSentiment server running on http://localhost:3000
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser to explore your application on localhost!

---

## Core Command References

- **`npm run dev`**: Starts the Express API server and Vite asset bundler in development mode.
- **`npm run build`**: Compiles client-side static assets into `dist/` and bundles the Express `server.ts` into a fast, standalone file using `esbuild`.
- **`npm run start`**: Boots the optimized production-ready bundle.
- **`npm run clean`**: Clears generated compilation and local database directories.
