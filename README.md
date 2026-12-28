# Study Media

Start the local stack with `docker compose up --build` and open http://127.0.0.1:3000. Register a lowercase username, then open Library & interests to load examples or import a JSON export. Imports skip existing URLs and initialize preferences only once. For migration, use Export for migration on the original prototype at its original browser address. Serve only the two legacy files (index.html and feed.js) from a separate directory.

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

## Following and capture

Follow a feed or link hostname inside Study Media. Edit details to assign a collection and numeric position, review project suggestions or draft a comment privately. Post manually on the original site. Use one account per browser profile with the unpacked Chrome extension in extension/. Clicking its icon queues the current page locally for Review. The badge counts pending links. Every five minutes it retries against the currently signed-in account at 127.0.0.1:3000. Clear the extension queue before changing users. Never capture links containing access tokens.

The mobile/ Expo companion requires a native development build. Run npm ci there, set EXPO_PUBLIC_STUDY_URL to a phone-accessible trusted deployment, then run npx expo run:android or npx expo run:ios. Sharing a link opens a confirmation screen before prefilling Add link. Native device validation is pending.

Run npm run journey against a local test instance with Chrome installed. It creates a disposable account and checks capture, following, collection saves, hiding, restoring, expired deadlines, research and deletion at phone width.

## Research desk

Save resources, then add your own notes and event metadata in Edit details. Use the original registration page for an event URL. The brief lists up to five ranked resources and omits expired events. Compare shows titles, project context, notes and topic-based experiments. Research returns cited extracts from your saved notes and titles, without fetching article bodies or sending data to a model. Keyword search is the default. Optional pgvector search uses ten hand-defined concept dimensions (see research.py), not learned embeddings. For example the test query GPU retrieves CUDA only in concept mode. This small fixture does not establish general relevance. Older rows get vectors the next time you edit them.

## Private groups

Under Study groups & account, grant a registered member access to an exact collection name. The group sees the owner bio, titles and complete URLs of visible saved links, including future additions. Private notes and drafts stay with the owner. Revoke removes access on the next fetch. Members can report links. A database administrator can assign the moderator flag on a verified account in users. Moderators can dismiss reports or block sharing of a link. Account deletion requires the password.

## Operations

Keep the development stack on loopback. Before public hosting configure managed secrets, TLS, HTTPS=1 for secure cookies, request size and rate limits, account recovery, monitored backups and moderation coverage. Back up with pg_dump -Fc and restore with pg_restore --exit-on-error into a fresh pgvector database. Verify counts before switching DATABASE_URL. Restore the previous app revision with its matching backup if a migration fails. The local restore rehearsal matched 2 test accounts, 2 private items and 75 catalog entries. Never commit database dumps.
