import { useState } from "react";
import type { Item } from "./rank";
type Hit = { url: string; title: string; notes: string; exact: boolean };
export function Research({
  items,
  brief,
  ask,
}: {
  items: Item[];
  brief: Item[];
  ask: (question: string, semantic: boolean) => Promise<Hit[]>;
}) {
  const [hits, set] = useState<Hit[] | null>(null),
    [pair, pick] = useState<string[]>([]);
  const saved = items.filter((i) => i.saved && !i.hidden);
  return (
    <details>
      <summary>Research desk</summary>
      <h3>Daily brief · {new Date().toLocaleDateString()}</h3>
      {brief.slice(0, 5).map((i) => (
        <p key={i.url}>
          <a href={i.url} target="_blank" rel="noreferrer">
            {i.title}
          </a>
        </p>
      ))}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          set(await ask(String(f.get("question")), f.has("semantic")));
        }}
      >
        <label>
          Ask your saved titles and notes
          <input name="question" required maxLength={300} />
        </label>
        <span>
          <input type="checkbox" name="semantic" /> Include related concepts
          (experimental)
        </span>
        <button>Find evidence</button>
      </form>
      {hits && !hits.some((h) => h.exact && h.notes) && (
        <p>No matching saved notes to answer this question.</p>
      )}
      {hits?.map((h) => (
        <article key={h.url}>
          <small>{h.exact ? "Keyword match" : "Related concept only"}</small>
          <p>{h.notes}</p>
          <a href={h.url} target="_blank" rel="noreferrer">
            {h.title}
          </a>
        </article>
      ))}
      <h3>Compare two saved resources</h3>
      {[0, 1].map((n) => (
        <select
          key={n}
          aria-label={"Source " + (n + 1)}
          onChange={(e) => {
            const next = [...pair];
            next[n] = e.target.value;
            pick(next);
          }}
        >
          <option value="">Choose a resource</option>
          {saved.map((i) => (
            <option value={i.url} key={i.url}>
              {i.title}
            </option>
          ))}
        </select>
      ))}
      {saved
        .filter((i) => pair.includes(i.url))
        .map((i) => (
          <article key={i.url}>
            <a href={i.url} target="_blank" rel="noreferrer">
              {i.title}
            </a>
            <p>
              {i.topic} · {i.project || "Unassigned"}
            </p>
            <p>{i.extra?.notes || "No notes yet"}</p>
            <p>
              Try this ·{" "}
              {i.topic === "Systems"
                ? "Measure latency and throughput against a baseline"
                : i.topic === "Gaming tech"
                  ? "Build a minimal scene and measure frame time"
                  : "Reproduce one reported result on a small dataset"}
              {i.project ? " in " + i.project : ""}.
            </p>
          </article>
        ))}
    </details>
  );
}
