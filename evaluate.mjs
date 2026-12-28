import { rank } from "./app/rank.ts";
import assert from "node:assert/strict";
const now = Date.UTC(2026, 11, 28);
const rows = Array.from({ length: 20 }, (_, n) => ({
  title: "Lesson " + n,
  url: "https://example.org/" + n,
  creator: "source" + (n % 4),
  published: new Date(now - n * 86400000).toISOString(),
  topic: n % 3 ? "Systems" : "Gaming tech",
}));
function measure(items) {
  const top = items.slice(0, 10);
  return {
    systems: top.filter((i) => i.topic === "Systems").length,
    creators: new Set(top.map((i) => i.creator)).size,
  };
}
const personalized = rank(rows, [], ["Systems"], [], [], now).map((r) => r.i);
console.table({ latest: measure(rows), personalized: measure(personalized) });
assert.ok(measure(personalized).systems > measure(rows).systems);
assert.ok(measure(personalized).creators >= measure(rows).creators);
