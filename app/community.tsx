import { useEffect, useState } from "react";
type Shared = {
  owner: string;
  collection: string;
  title: string;
  url: string;
  bio: string;
};
type State = {
  groups: { member: string; collection: string }[];
  shared: Shared[];
  bio: string;
  reports: { id: number; owner: string; url: string; reason: string }[];
};
export function Community({
  api,
  logout,
}: {
  api: (path: string, body?: unknown) => Promise<any>;
  logout: () => void;
}) {
  const [state, set] = useState<State>(),
    [error, warn] = useState("");
  async function run(path?: string, body?: unknown) {
    warn("");
    try {
      if (path) await api(path, body);
      if (path === "delete") {
        logout();
        return;
      }
      set(await api("community"));
    } catch (e) {
      warn(String(e));
    }
  }
  useEffect(() => {
    run();
  }, []);
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open) run();
      }}
    >
      <summary>Study groups & account</summary>
      <p role="alert">{error}</p>
      {state && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run("profile", Object.fromEntries(new FormData(e.currentTarget)));
            }}
          >
            <label>
              Creator bio shown to members
              <input name="bio" maxLength={240} defaultValue={state.bio} />
            </label>
            <button>Save profile</button>
          </form>
          <p>
            Members can see titles and full URLs of current and future visible
            saves in this collection. Check links for private tokens before
            sharing.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run("group", Object.fromEntries(new FormData(e.currentTarget)));
            }}
          >
            <input
              required
              name="collection"
              placeholder="Exact collection name"
            />
            <input required name="member" placeholder="Member username" />
            <button>Grant access</button>
          </form>
          {state.groups.map((g) => (
            <p key={JSON.stringify(g)}>
              {g.collection} · {g.member}{" "}
              <button onClick={() => run("group", { ...g, revoke: true })}>
                Revoke
              </button>
            </p>
          ))}
          <h3>Shared with me</h3>
          <button onClick={() => run()}>Refresh</button>
          {state.shared.map((i) => (
            <article key={i.owner + i.url}>
              <small>
                {i.collection} · {i.owner} · {i.bio}
              </small>
              <p>
                <a target="_blank" rel="noreferrer" href={i.url}>
                  {i.title}
                </a>
              </p>
              <button
                onClick={() => {
                  const reason = prompt("Reason for reporting");
                  if (reason)
                    run("report", { owner: i.owner, url: i.url, reason });
                }}
              >
                Report
              </button>
            </article>
          ))}
          {state.reports.map((r) => (
            <article key={r.id}>
              {r.owner} · {r.url} · {r.reason}
              <footer>
                <button
                  onClick={() => run("moderate", { id: r.id, block: true })}
                >
                  Block sharing
                </button>
                <button
                  onClick={() => run("moderate", { id: r.id, block: false })}
                >
                  Dismiss
                </button>
              </footer>
            </article>
          ))}
          <details>
            <summary>Delete account</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (confirm("Permanently delete this account and its library?"))
                  run(
                    "delete",
                    Object.fromEntries(new FormData(e.currentTarget)),
                  );
              }}
            >
              <input
                required
                type="password"
                name="password"
                placeholder="Current password"
              />
              <button>Delete permanently</button>
            </form>
          </details>
        </>
      )}
    </details>
  );
}
