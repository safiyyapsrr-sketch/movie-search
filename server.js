const express = require("express");
const { MongoClient } = require("mongodb");
const path = require("path");

const app = express();
const PORT = 3000;

// ← PASTE YOUR ACTUAL MongoDB URI HERE between the quotes
const uri = "mongodb://safiyya:Safiyya@ac-s9b6syj-shard-00-00.72cm3z1.mongodb.net:27017,ac-s9b6syj-shard-00-01.72cm3z1.mongodb.net:27017,ac-s9b6syj-shard-00-02.72cm3z1.mongodb.net:27017/collegeDB?ssl=true&replicaSet=atlas-blse64-shard-0&authSource=admin&retryWrites=true&w=majority";
const client = new MongoClient(uri, {
  family: 4,
  serverSelectionTimeoutMS: 30000,
  connectTimeoutMS: 30000,
  socketTimeoutMS: 30000,
});
let collection;

async function startServer() {
  try {
    await client.connect();
    console.log("✅ Connected to MongoDB Atlas");
    const db = client.db("sample_mflix");
    collection = db.collection("movies");
    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("❌ DB Connection Error:", err.message);
    process.exit(1);
  }
}

startServer();

app.use(express.static(path.join(__dirname, "public")));

function ensureDB(req, res, next) {
  if (!collection) {
    return res.status(503).json({ error: "Database not connected yet." });
  }
  next();
}

app.get("/autocomplete", ensureDB, async (req, res) => {
  const q = (req.query.q || "").trim();
  if (q.length < 2) return res.json([]);
  try {
    const results = await collection.aggregate([
      {
        $search: {
          index: "default",
          autocomplete: {
            query: q,
            path: "title",
            tokenOrder: "sequential",
            fuzzy: { maxEdits: 1 },
          },
        },
      },
      { $limit: 8 },
      { $project: { _id: 0, title: 1 } },
    ]).toArray();
    res.json(results.map((r) => r.title));
  } catch (err) {
    console.error("Autocomplete error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get("/search", ensureDB, async (req, res) => {
  const q = (req.query.q || "").trim();
  if (!q) return res.json([]);
  try {
    const results = await collection.aggregate([
      {
        $search: {
          index: "default",
          compound: {
            should: [
              {
                autocomplete: {
                  query: q,
                  path: "title",
                  tokenOrder: "sequential",
                  fuzzy: { maxEdits: 1 },
                  score: { boost: { value: 5 } },
                },
              },
              {
                text: {
                  query: q,
                  path: "title",
                  fuzzy: { maxEdits: 1 },
                  score: { boost: { value: 3 } },
                },
              },
              {
                text: {
                  query: q,
                  path: "plot",
                  fuzzy: { maxEdits: 1 },
                },
              },
              {
                text: {
                  query: q,
                  path: "genres",
                },
              },
            ],
            minimumShouldMatch: 1,
          },
        },
      },
      { $limit: 24 },
      {
        $project: {
          _id: 0,
          title: 1,
          year: 1,
          poster: 1,
          genres: 1,
          imdb: 1,
          plot: 1,
        },
      },
    ]).toArray();
    res.json(results);
  } catch (err) {
    console.error("Search error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

process.on("SIGINT", async () => {
  await client.close();
  console.log("MongoDB connection closed.");
  process.exit(0);
});