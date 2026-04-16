# 🎬 CineSearch — Smart Movie Search

A movie database search app built for the **Sona College Hackathon**, powered by **MongoDB Atlas Search** with real autocomplete and fuzzy matching.

---

## Features

- **Autocomplete** — suggestions appear as you type using Atlas Search `edgeGram` tokenization
- **Fuzzy Search** — finds movies even with typos (`Gofather` → *The Godfather*)
- **Compound Query** — combines `autocomplete` + `text fuzzy` operators for best results
- **Debounced Input** — avoids hammering the server on every keystroke
- **Keyboard Navigation** — arrow keys + Enter work in the autocomplete dropdown
- **Relevance Scored** — results ranked by Atlas Search score, not random order

---

## Project Structure

```
movie-search/
├── public/
│   └── index.html          ← Frontend (HTML + CSS + JS, single file)
├── server.js               ← Express backend with Atlas Search routes
├── atlas-search-index.json ← Paste this into MongoDB Atlas UI
├── package.json
├── .env                    ← Your MongoDB URI (never commit this)
├── .env.example            ← Safe template to share
└── .gitignore
```

---

## Setup Instructions

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Copy `.env.example` to `.env` and fill in your Atlas connection string:
```
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/sample_mflix?retryWrites=true&w=majority
PORT=3000
```

### 3. Create the Atlas Search Index

1. Go to [MongoDB Atlas](https://cloud.mongodb.com)
2. Click **Search** → **Create Search Index**
3. Choose **JSON Editor**
4. Select database: `sample_mflix`, collection: `movies`
5. Set index name to: `default`
6. Paste the contents of `atlas-search-index.json`
7. Click **Create**

Wait ~1 minute for the index to build.

### 4. Load Sample Data
If you haven't loaded `sample_mflix` yet:
- In Atlas UI → **Load Sample Dataset**

### 5. Start the server
```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000)

---

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /autocomplete?q=inc` | Returns up to 7 title suggestions (fast, for dropdown) |
| `GET /search?q=inception` | Returns up to 12 full movie results with poster, year, rating |

---

## How Atlas Search Works Here

```
User types "Gofather"
        │
        ├─► /autocomplete  →  autocomplete operator (edgeGram, fuzzy maxEdits:1)
        │                      → dropdown titles
        │
        └─► /search        →  compound { should: [
                                  autocomplete (fuzzy maxEdits:1),
                                  text fuzzy   (maxEdits:2)
                               ]}
                               → ranked movie cards
```

The `compound` query with two `should` clauses means: a movie matches if it satisfies **either** the autocomplete OR the fuzzy text operator. Atlas then scores and ranks results by relevance.