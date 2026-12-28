import { useEffect, useState } from "react";
import type { Item } from "./rank";
export function Metrics({
  feed,
  items,
  mode,
}: {
  feed: Item[];
  items: Item[];
  mode: string;
}) {
  const [seen, set] = useState<Map<string, Item>>(new Map());
  useEffect(() => {
    if (!["For you", "Latest"].includes(mode)) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .map((e) => feed[Number((e.target as HTMLElement).dataset.index)])
        .filter(Boolean);
      if (!visible.length) return;
      set((old) => {
        const next = new Map(old);
        for (const i of visible) if (!next.has(i.url)) next.set(i.url, i);
        return next.size === old.size ? old : next;
      });
    });
    document
      .querySelectorAll("main > article")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [feed, mode]);
  if (!seen.size) return null;
  const saved = items.filter(
    (i) => i.saved && seen.has(i.url) && !seen.get(i.url)?.saved,
  ).length;
  const hidden = items.filter((i) => i.hidden && seen.has(i.url)).length;
  const titles = new Set([...seen.values()].map((i) => i.title.toLowerCase()));
  return (
    <details>
      <summary>Session stats · {seen.size} unique cards</summary>
      <p>
        {((20 * saved) / seen.size).toFixed(1)} new saves per 20 · {hidden}{" "}
        hidden · {seen.size - titles.size} repeat titles ·{" "}
        {new Set([...seen.values()].map((i) => i.creator)).size} sources
      </p>
      <button onClick={() => set(new Map())}>Reset stats</button>
    </details>
  );
}
