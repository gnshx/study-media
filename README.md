# Study Media

Milestone 1 of the [roadmap](ROADMAP.md) is a single-browser reading feed. Run from this folder with Python 3.

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765. Add a link with a topic and optional project, customize interests, search by project or save a card. Hidden cards stay out of Saved until restored. Data lives in localStorage for this origin and disappears if you clear site data. The seven starter links are curated. No accounts, syncing or automatic imports yet.

With the server running, Node.js and Google Chrome installed, run the mobile smoke test in another terminal.

```sh
npm install --no-save --package-lock=false playwright-core@1.66.1
node smoke.cjs
```
