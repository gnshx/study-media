export type Item = {
  url: string;
  title: string;
  topic: string;
  project?: string;
  creator: string;
  published: string;
  extra?: Record<string, string>;
  saved?: boolean;
  hidden?: boolean;
};
export function suggest(title: string) {
  return /inference|serving|vllm/i.test(title)
    ? "InferenceForge"
    : /storage|raft|distributed/i.test(title)
      ? "MiniDynamo"
      : /game|unity|agent/i.test(title)
        ? "GameMind"
        : /sport|track|vision/i.test(title)
          ? "Volley AI"
          : "";
}
export function rank(
  items: Item[],
  history: Item[],
  interests: string[],
  following: string[],
  trusted: string[],
  now = Date.now(),
) {
  const hidden = history.filter((i) => i.hidden);
  const projects = new Set(
    history.filter((i) => i.saved).map((i) => i.project),
  );
  const rows = items
    .map((i) => {
      const project = suggest(i.title);
      const reasons: Record<string, number> = {
        interest: interests.includes(i.topic) ? 6 : 0,
        following: following.includes(i.creator) ? 5 : 0,
        project: project && projects.has(project) ? 4 : 0,
        freshness: Math.max(
          0,
          3 - Math.max(0, now - Date.parse(i.published)) / 86400000 / 7,
        ),
        curated: trusted.includes(i.creator) ? 1 : 0,
        discovery: i.saved ? 0 : 1,
        feedback: -Math.min(
          5,
          hidden.filter((x) => x.topic === i.topic).length,
        ),
      };
      return {
        i,
        score: Object.values(reasons).reduce((s, v) => s + v, 0),
        why: Object.entries(reasons)
          .filter(([, v]) => v)
          .map(([k, v]) => k + " " + v.toFixed(1))
          .join(" · "),
      };
    })
    .sort((a, b) => b.score - a.score);
  for (let n = 2; n < rows.length; n++) {
    const creator = rows[n - 1].i.creator;
    if (rows[n - 2].i.creator === creator && rows[n].i.creator === creator) {
      const next = rows.findIndex((r, j) => j > n && r.i.creator !== creator);
      if (next >= 0) rows.splice(n, 0, ...rows.splice(next, 1));
    }
  }
  return rows;
}
