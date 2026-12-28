# Study Media

Start the local stack with `docker compose up --build` and open http://127.0.0.1:3000. Register a lowercase username, then open Library & interests to load examples or import a JSON export. Imports skip existing URLs and initialize preferences only once. For migration, use Export for migration on the original prototype at its original browser address. Serve only the three legacy files from a separate directory.

For development run PostgreSQL 16 with pgvector, set DATABASE_URL to a disposable PostgreSQL database, install requirements.txt in Python 3.12 and run `python api.py && uvicorn api:app --port 8766`. In another terminal run `npm ci && npm run dev`. Check with `pytest -q`, `npm run build` and `npm test`. See [roadmap](ROADMAP.md).

## Legacy prototype
Milestone 1 of the [roadmap](ROADMAP.md) is a single-browser reading feed. Run from the isolated legacy folder with Python 3.

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765. Add a link with a topic and optional project, customize interests, search by project or save a card. Hidden cards stay out of Saved until restored. Data lives in localStorage for this origin and disappears if you clear site data. The seven starter links are curated. No accounts, syncing or automatic imports yet.

With the server running, Node.js and Google Chrome installed, run the mobile smoke test in another terminal.

```sh
npm ci
node smoke.cjs
```

## Discovery

The Compose worker checks four fixed feeds hourly with a Redis lease per feed. It retries once, keeps ETags and limits downloads to 6 MB and 50 entries per source. Library & interests shows sync status. Review holds unclassified links until you edit their topic. The catalog is shared, edits and feedback are personal. The development smoke run on 28 December imported 50 Hugging Face posts, 10 vLLM releases and 15 Two Minute Papers videos. The arXiv feed returned no entries.
