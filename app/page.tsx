"use client";
import { Metrics } from "./metrics";
import { Community } from "./community";
import { useEffect, useState } from "react";
import { Research } from "./research";
import { topics, seeds } from "./seeds";
import { rank, suggest, type Item } from "./rank";
type Data = {
  name: string;
  items: Item[];
  catalog: Item[];
  sources: { name: string; error: string; synced: string }[];
  interests?: string[];
  following?: string[];
};
const fields = (f: HTMLFormElement) =>
  Object.fromEntries(new FormData(f)) as Record<string, string>;
export default function Home() {
  const [data, set] = useState<Data | null>(null),
    [error, warn] = useState(""),
    [view, show] = useState("For you"),
    [query, search] = useState(""),
    [topic, filter] = useState("");
  async function api(path: string, body?: unknown) {
    const r = await fetch(
      "/api/" + path,
      body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Study": "1" },
            body: JSON.stringify(body),
          }
        : { cache: "no-store" },
    );
    if (r.status === 401 && path === "library") {
      set(null);
      return;
    }
    const result = await r.json();
    if (!r.ok)
      throw Error(
        typeof result.detail === "string"
          ? result.detail
          : "Check the input fields",
      );
    return result;
  }
  async function refresh() {
    set((await api("library")) || null);
  }
  async function act(path: string, body: unknown = {}) {
    warn("");
    try {
      await api(path, body);
      await refresh();
      return true;
    } catch (e) {
      warn(String(e));
      return false;
    }
  }
  useEffect(() => {
    refresh().catch((e) => warn(String(e)));
  }, []);
  const [collection, choose] = useState(""),
    [capture, captureLink] = useState("");
  useEffect(() => {
    const load = () =>
      captureLink(
        new URLSearchParams(location.hash.slice(1)).get("capture") || "",
      );
    load();
    window.addEventListener("hashchange", load);
    return () => window.removeEventListener("hashchange", load);
  }, []);
  const message = <p role="alert">{error}</p>;
  if (!data)
    return (
      <main>
        <h1>Study Media</h1>
        <p>A personal reading feed for computing, AI and game technology.</p>
        {message}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const button = (e.nativeEvent as SubmitEvent)
              .submitter as HTMLButtonElement;
            act("auth/" + button.value, fields(e.currentTarget));
          }}
        >
          <label>
            Username
            <input
              name="name"
              required
              pattern="[a-z0-9_]{3,32}"
              placeholder="3–32 lowercase letters, digits or underscores"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              minLength={10}
              required
              placeholder="At least 10 characters"
            />
          </label>
          <footer>
            <button className="primary" value="login">
              Sign in
            </button>
            <button value="register">Create account</button>
          </footer>
        </form>
      </main>
    );
  const { items, interests = [], following = [] } = data;
  const urls = new Set(items.map((i) => i.url));
  const all = [...items, ...data.catalog.filter((i) => !urls.has(i.url))];
  const update = (i: Item, patch: Partial<Item>) =>
    act("item", { ...i, ...patch });
  const toggle = (list: string[], s: string) =>
    list.includes(s) ? list.filter((x) => x !== s) : [...list, s];
  const results = all.filter(
    (i) =>
      (view !== "Saved" || !collection || collection === i.extra?.collection) &&
      (view !== "Following" || following.includes(i.creator)) &&
      (view === "Hidden" ? i.hidden : !i.hidden) &&
      (view !== "Saved" || i.saved) &&
      (view !== "Review"
        ? i.topic !== "Review" || view === "Hidden"
        : i.topic === "Review") &&
      (!topic || topic === i.topic) &&
      [i.title, i.project, i.url, i.creator]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const ranked = rank(
    results,
    items,
    interests,
    following,
    data.sources.map((s) => s.name),
  );
  if (view === "Latest")
    ranked.sort(
      (a, b) => Date.parse(b.i.published) - Date.parse(a.i.published),
    );
  if (view === "Saved")
    ranked.sort(
      (a, b) =>
        Number(a.i.extra?.position || 0) - Number(b.i.extra?.position || 0),
    );
  return (
    <main>
      <header>
        <strong>◩ Study Media · {data.name}</strong>
        <button
          onClick={async () => {
            if (await act("logout")) location.reload();
          }}
        >
          Sign out
        </button>
      </header>
      {message}
      <details>
        <summary>Library & interests</summary>
        <section>
          {topics.map((t) => (
            <button
              key={t}
              aria-pressed={interests.includes(t)}
              onClick={() =>
                act("settings", { interests: toggle(interests, t), following })
              }
            >
              {t}
            </button>
          ))}
        </section>
        <section>
          <button onClick={() => act("import", { items: seeds })}>
            Load starter links
          </button>
          <a
            download="study.json"
            href={
              "data:application/json;charset=utf-8," +
              encodeURIComponent(
                JSON.stringify({ items, interests, following }),
              )
            }
          >
            Export library
          </a>
          <label>
            Import JSON
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                try {
                  const f = e.target.files?.[0];
                  if (f) await act("import", JSON.parse(await f.text()));
                } catch {
                  warn("Invalid JSON");
                }
              }}
            />
          </label>
        </section>
        {data.sources.map((s) => (
          <p key={s.name}>
            {s.name} · {s.error || s.synced}
          </p>
        ))}
      </details>
      <details key={capture} open={capture ? true : undefined}>
        <summary>Add link</summary>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const input = fields(form);
            if (await act("import", { items: [input] })) {
              form.reset();
              captureLink("");
              location.hash = "";
            }
          }}
        >
          <input required name="title" placeholder="Title" />
          <input
            required
            type="url"
            defaultValue={capture}
            name="url"
            placeholder="https://…"
          />
          <select name="topic">
            {topics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input name="project" placeholder="Project" />
          <button>Add to feed</button>
        </form>
      </details>
      <Community
        key={"account" + data.name}
        api={api}
        logout={() => location.reload()}
      />
      <Research
        key={data.name}
        items={items}
        brief={rank(
          all.filter(
            (i) =>
              !i.hidden &&
              i.topic !== "Review" &&
              (!i.extra?.deadline || Date.parse(i.extra.deadline) > Date.now()),
          ),
          items,
          interests,
          following,
          data.sources.map((s) => s.name),
        ).map((r) => r.i)}
        ask={async (question, semantic) => {
          try {
            return await api("research", { question, semantic });
          } catch (e) {
            warn(String(e));
            return [];
          }
        }}
      />
      <h1>{view}</h1>
      <Metrics
        key={data.name}
        mode={view}
        items={items}
        feed={ranked.map((r) => r.i)}
      />
      <nav>
        {["For you", "Latest", "Following", "Saved", "Review", "Hidden"].map(
          (t) => (
            <button key={t} aria-pressed={view === t} onClick={() => show(t)}>
              {t}
            </button>
          ),
        )}
      </nav>
      <section>
        <input
          type="search"
          placeholder="Search your feed"
          onChange={(e) => search(e.target.value)}
        />
        <select aria-label="Topic" onChange={(e) => filter(e.target.value)}>
          <option value="">All topics</option>
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </section>
      {view === "Saved" && (
        <select
          aria-label="Collection"
          value={collection}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">All collections</option>
          {Array.from(
            new Set(items.map((x) => x.extra?.collection).filter(Boolean)),
          ).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      )}
      {!results.length && (
        <p>
          No matching links. Add a link or load starter links under Library &
          interests.
        </p>
      )}
      {ranked.map(({ i, why }, index) => (
        <article data-index={index} key={i.url}>
          <small>
            {i.topic} / {i.creator} ·{" "}
            {new Date(i.published).toLocaleDateString()}
          </small>
          <h2>{i.title}</h2>
          <strong>
            {i.project ||
              (suggest(i.title) && "Suggested · " + suggest(i.title))}
          </strong>
          {i.extra?.collection && (
            <p>
              {i.extra.collection} · #{i.extra.position || 0}
            </p>
          )}
          {all.some(
            (x) =>
              x.url !== i.url &&
              x.title.toLowerCase().slice(0, 40) ===
                i.title.toLowerCase().slice(0, 40),
          ) && <p>Possible duplicate title</p>}
          {i.extra?.deadline && (
            <p>
              {Date.parse(i.extra.deadline) <= Date.now()
                ? "Expired"
                : "Deadline"}{" "}
              · {i.extra.deadline} ·{" "}
              {i.extra.eligibility || "Check eligibility at original"}
            </p>
          )}
          <details>
            <summary>Why this link?</summary>
            {view === "Latest"
              ? "Newest first"
              : why + " · Sources alternate where possible."}
          </details>
          <details>
            <summary>Edit details</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const { title, topic, project, ...extra } = fields(
                  e.currentTarget,
                );
                update(i, {
                  title,
                  topic,
                  project,
                  extra,
                  saved: !!extra.collection || i.saved,
                });
              }}
            >
              <input required name="title" defaultValue={i.title} />
              <select name="topic" defaultValue={i.topic}>
                {[...topics, "Review"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <input
                name="project"
                placeholder="Project"
                defaultValue={i.project || suggest(i.title)}
              />
              <input
                name="collection"
                placeholder="Collection (auto-saves)"
                defaultValue={i.extra?.collection}
              />
              <input
                type="number"
                name="position"
                placeholder="Playlist order"
                defaultValue={i.extra?.position}
              />
              <textarea
                name="notes"
                placeholder="Private research notes"
                defaultValue={i.extra?.notes}
              />
              <input
                name="eligibility"
                placeholder="Hackathon eligibility"
                defaultValue={i.extra?.eligibility}
              />
              <label>
                Deadline with UTC offset
                <input
                  name="deadline"
                  placeholder="2027-01-15T18:00+05:30"
                  pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(Z|[+\-][0-9]{2}:[0-9]{2})"
                  defaultValue={i.extra?.deadline}
                />
              </label>
              <textarea
                name="draft"
                placeholder="Private comment draft. Copy to the original to post."
                defaultValue={i.extra?.draft}
              />
              <button>Update</button>
            </form>
          </details>
          <footer>
            <a target="_blank" rel="noreferrer" href={i.url}>
              Open original ↗
            </a>
            <button
              onClick={() =>
                act("settings", {
                  interests,
                  following: toggle(following, i.creator),
                })
              }
            >
              {following.includes(i.creator) ? "Unfollow" : "Follow"}
            </button>
            <button onClick={() => update(i, { saved: !i.saved })}>
              {i.saved ? "Unsave" : "Save"}
            </button>
            <button onClick={() => update(i, { hidden: !i.hidden })}>
              {i.hidden ? "Restore" : "Hide"}
            </button>
          </footer>
        </article>
      ))}
    </main>
  );
}
