# Study Media roadmap

Build a personal, vertical feed for AI, ML, computer science, systems, gaming tech, hackathons and AI news. Success means finding a relevant resource, understanding why it appeared and retrieving it later in a project. Track saves per 20 impressions, hides and duplicate rates locally before optimizing ranking.

## 1. Personal feed

1. Ship a responsive browser prototype. Start with curated links and manual URL capture, explicit topics, editable interests and project labels. Rank deterministically, explain each result, support search, save, hide and restore. Verify persistence after reload and reject unsafe or duplicate links.
2. Add Next.js and TypeScript over a FastAPI service with PostgreSQL migrations and Docker Compose. Import browser data explicitly. Store sources, canonical items, topic assignments, projects and feedback separately. Test repeat imports, backup and restore. Bind locally until access controls exist.
3. Add RSS/Atom first, GitHub releases second and YouTube channel uploads third. Use approved endpoints and server-side credentials. Schedule Redis workers with cursors, retries, quotas and visible last-sync errors. Restrict outbound hosts, redirects, payload sizes and timeouts. Replay fixtures twice with no duplicate items.
4. Tag by rules, queue uncertain items for review and exclude unrelated items. Combine freshness, source trust, novelty, project affinity and interest, limit consecutive results per source. Compare top ten results to chronological order on a labeled sample. Show score reasons and allow corrections.

## 2. Capture and following

5. Add in-app creator follows, Following view, negative feedback and ordered collections. Suggest InferenceForge for serving, MiniDynamo for storage, GameMind for agents and Volley AI for sports vision. Test unfollow, undo and moving saves.
6. Add Chrome capture and Expo share intake for Instagram, X and other links. Merge tracking URL variants and flag similar titles for review. Open originals for external follows and comments. Keep drafts editable and require manual posting. Verify offline captures retry once without duplication.

## 3. Research tools

7. Add PostgreSQL full-text search, then pgvector embeddings and optional local classification. Benchmark retrieval against keyword search before enabling semantic results. Keep private notes local by default.
8. Generate a five-minute daily brief, paper comparisons, implementation ideas and saved-item Q&A with source citations. Show event eligibility, registration URL, timezone and deadlines. Verify citations, abstention on missing evidence and expired event handling.

## 4. Public release

9. Add accounts, private-by-default libraries, export and deletion. Require cross-account isolation tests before hosting. Add opt-in shared collections, study groups, creator profiles, reporting and moderation. Test revoked access.
10. Evaluate ranking by topic, diversity and save rate against the baseline. Monitor ingestion failures and costs. Rehearse rollback and recovery before beta. Consider subscriptions only after measuring repeat use and validating billing cancellation.

Deliver in order. Each checkpoint includes runnable instructions, regression checks and a verified GitHub commit. Keep raw downloads and model files under ignored artifacts/.

## Implementation review · 28 December 2026

| Phase | Working locally | Still to validate or extend |
| --- | --- | --- |
| 1 | Persistent accounts, migration, four scheduled feeds, ranking and review | Broader source coverage, user-selected subscriptions and real relevance labels |
| 2 | Source follows, project suggestions, ordered saves, drafts and sharing clients | Native iOS/Android builds and installed-extension authentication. Site-level follows cannot distinguish creators sharing one hostname |
| 3 | Daily list, side-by-side notes, event metadata, cited extracts, full-text and optional concept retrieval | Learned embeddings, richer article analysis, automatic event extraction and scheduled notifications |
| 4 | Private group grants, bio, moderation, account controls, local metrics and restore rehearsal | Hosting hardening, operational alerts, cost monitoring, real retention data, rollback drill and billing validation |

### Reproducible checks

- Docker Compose built web, API and worker images. PostgreSQL 16 with pgvector and Redis 7 backed the stack. First production sync added 75 records. The arXiv feed was empty.
- Four pytest cases exercised import idempotence and logout, feed replay, keyword and concept matches, and cross-user access including revoked grants, moderation and deletion.
- Chrome at 390 × 844 passed the production journey including expired event labels, cited note lookup and account deletion. A mock Chrome storage test checked offline queue retry and removal. Run node --test capture.test.cjs for the latter.
- Run node evaluate.mjs with Node 24+. The synthetic 20-item fixture ranks 10 Systems items in the first ten versus six for chronology. Both have four distinct creators. This checks the explicit preference rule only. No claim about human engagement follows from this fixture.
- Compare For you with Latest using Reset stats before each run. Session stats count unique visible URLs, repeat titles, sources, hides and newly saved cards. They stay in memory and clear on reload. Actual save rates require real reading sessions.

The product is a local beta. No public infrastructure, payment processing or social-network automation has been enabled.
