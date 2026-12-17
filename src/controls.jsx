import { useState, useRef, useEffect } from "react";
import {
  X,
  Upload,
  ArrowUpRight,
  ArrowRight,
  FileArchive,
  Link2,
  Check,
  Sparkles,
  ChevronRight,
  Film,
  Globe,
  Plane,
  Utensils,
  Monitor,
  Palette,
  Dumbbell,
  BookOpen,
  Hash,
  ExternalLink,
  Trash2,
  Music,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Gamepad2,
  Trophy,
  Shirt,
  Heart,
  Smile,
  Sparkles as Stars,
} from "lucide-react";
import { readFiles, parseLines, merge, clean } from "./import.js";
import { answer, categories, enrich, unique } from "./library.js";
export const icons = [
  Globe,
  Film,
  Plane,
  Utensils,
  Monitor,
  Palette,
  Dumbbell,
  BookOpen,
  Hash,
  Music,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Gamepad2,
  Trophy,
  Shirt,
  Heart,
  Smile,
  Stars,
];
export const icon = (t) => icons[categories.indexOf(t)] || Hash;
export function Modal({ title, close, children, wide = false }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <button className="square" aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
export function Guide() {
  return (
    <div className="guide">
      <ol>
        <li>
          In Instagram, open <b>Profile → ☰ → Accounts Center</b> (or Meta
          Account).
        </li>
        <li>
          Choose{" "}
          <b>
            Your information and permissions → Export your information → Create
            export
          </b>
          .
        </li>
        <li>
          Select your Instagram profile and choose <b>Export to device</b>.
        </li>
        <li>
          Under <b>Customize information</b>, clear all, then select{" "}
          <b>Saved</b>. Include collections if listed separately.
        </li>
        <li>
          Set the date range to <b>All time</b> and format to <b>JSON</b>.
          Select <b>Start export</b>.
        </li>
        <li>
          When Instagram notifies you, return to <b>Export your information</b>{" "}
          and download the ZIP. Choose it here without unzipping.
        </li>
      </ol>
      <p>
        If your device unzipped it, select both <b>saved_posts.json</b> and{" "}
        <b>saved_collections.json</b> inside the saved folder. HTML files work
        too. If captions or collections are missing, try a second export in the
        other format.
      </p>
      <a
        target="_blank"
        rel="noreferrer"
        href="https://accountscenter.instagram.com/info_and_permissions/dyi/"
      >
        Open Instagram Accounts Center <ArrowUpRight />
      </a>
    </div>
  );
}
export function Import({ close, commit, current, guide = false }) {
  const [links, setLinks] = useState(false),
    [err, error] = useState(""),
    [busy, working] = useState(false),
    [result, preview] = useState(null);
  const input = useRef();
  async function read(files) {
    if (!files.length) return;
    error("");
    working(true);
    try {
      preview(await readFiles([...files]));
    } catch (e) {
      error(
        e.message?.includes("saved") || e.message?.includes("archive")
          ? e.message
          : "Could not read the export. Try opening the ZIP and selecting the saved JSON or HTML files.",
      );
    } finally {
      working(false);
    }
  }
  function paste(e) {
    e.preventDefault();
    const { urls, folder, caption, author } = Object.fromEntries(
      new FormData(e.target),
    );
    const items = parseLines(urls, folder, caption, author.replace(/^@/, ""));
    if (!items.length)
      return error(
        "Use a full instagram.com/reel/… or instagram.com/p/… link, one per line.",
      );
    error("");
    preview({
      items,
      folders: unique(items.flatMap((r) => r.folders)),
      invalid:
        urls.split(/\r?\n/).filter((s) => s.trim()).length - items.length,
    });
  }
  const added = result
    ? merge(current, result.items).length - current.length
    : 0;
  return (
    <Modal title={result ? "Review import" : "Import saves"} close={close}>
      {result ? (
        <>
          <p>
            {result.items.length} unique saves · {result.folders.length}{" "}
            collections
          </p>
          <div className="panel">
            <b>{added} new saves</b>
            {result.structuredCollections && (
              <p>
                {result.items.filter((r) => r.date).length} save dates ·{" "}
                {result.items.filter((r) => r.folders.length).length} items in
                collections. Incorrect metadata folders from earlier imports
                will be repaired.
              </p>
            )}
            <p>
              {result.items.length - added} already in your library. Existing
              notes and edits will be kept.
            </p>
            <p>
              {result.items.filter((r) => r.kind === "reel").length} reel links
              · {result.items.filter((r) => r.kind !== "reel").length} other
              post links
            </p>
            <p>
              {result.items.filter((r) => !r.caption).length} without captions.
              Instagram exports usually contain links, not video files.
            </p>
            {!!result.invalid && (
              <p>{result.invalid} duplicate or invalid lines skipped.</p>
            )}
            {result.folders.length > 0 &&
              !result.items.some((r) => r.folders.length) && (
                <p className="warn">
                  Found collection names without post memberships. Try the HTML
                  collection export.
                </p>
              )}
            {!result.folders.length && (
              <p>
                No folders detected. Include saved_collections to import
                memberships.
              </p>
            )}
          </div>
          <div className="actions">
            <button onClick={() => preview(null)}>Back</button>
            <button className="primary" onClick={() => commit(result)}>
              <Check />
              Import to library
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="segments">
            {["Instagram export", "Paste links"].map((l, i) => (
              <button
                key={l}
                className={links === !!i ? "chosen" : ""}
                onClick={() => {
                  setLinks(!!i);
                  error("");
                }}
              >
                {i ? <Link2 /> : <FileArchive />}
                {l}
              </button>
            ))}
          </div>
          {!links ? (
            <>
              <input
                hidden
                ref={input}
                type="file"
                multiple
                accept=".zip,.html,.htm,.json,.txt,.tsv"
                onChange={(e) => {
                  read(e.target.files);
                  e.target.value = "";
                }}
              />
              <button
                disabled={busy}
                className="drop"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  read(e.dataTransfer.files);
                }}
                onClick={() => input.current.click()}
              >
                <Upload />
                <b>
                  {busy ? "Reading files…" : "Choose files or drop them here"}
                </b>
                <small>Instagram ZIP, JSON, HTML or ReelShelf backup</small>
              </button>
              <p className="muted">
                Files are read in this browser. No Instagram password needed.
              </p>
              <details open={guide}>
                <summary>How do I download my Instagram ZIP?</summary>
                <Guide />
              </details>
            </>
          ) : (
            <form onSubmit={paste}>
              <label>
                Instagram links
                <textarea
                  required
                  name="urls"
                  rows={3}
                  placeholder="One full reel or post URL per line"
                />
              </label>
              <label>
                Collection
                <input name="folder" placeholder="Optional folder name" />
              </label>
              <label>
                Creator
                <input name="author" placeholder="@username" />
              </label>
              <label>
                Caption or transcript
                <textarea
                  name="caption"
                  rows={3}
                  placeholder="Paste details to find websites and movie titles. Applies to every link above."
                />
              </label>
              <button className="primary">
                Review links <ArrowRight />
              </button>
            </form>
          )}
        </>
      )}
      {err && <p role="alert">{err}</p>}
    </Modal>
  );
}
function payload(r, i, compact = false) {
  return {
    ref: i + 1,
    title: r.title?.slice(0, 160),
    author: r.author?.slice(0, 60),
    caption: r.caption?.slice(0, compact ? 920 : 6000),
    summary: r.summary?.slice(0, compact ? 260 : 1200),
    notes: r.notes?.slice(0, compact ? 220 : 1200),
    folders: r.folders.join(", ").slice(0, 120),
    movies: r.movies?.slice(0, 160),
    sites: r.sites?.slice(0, 160),
    tags: r.tags?.slice(0, 90),
    category: r.category,
  };
}
async function ai(task, rows, question, media) {
  const resp = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      task,
      records: rows.map((r, i) => payload(r, i, task === "ask")),
      question,
      media,
    }),
  });
  const data = await resp.json();
  if (!resp.ok) throw Error(data.error || "AI service unavailable.");
  return data;
}
function suggestion(row, s) {
  const next = { ...row };
  for (const k of ["title", "summary", "sites", "movies", "category"])
    if (clean(s[k]) && !next[k]) next[k] = clean(s[k]);
  return next;
}
export function AIHelp() {
  return (
    <details>
      <summary>How to enable optional AI</summary>
      <p>
        Run the repository locally with a Gemini API key in the server’s .env
        file. See the README for setup. AI can review captions, screenshots or
        video files, and answer longer questions. Selected content goes to
        Google only when you request AI. Usage charges may apply.
      </p>
    </details>
  );
}
export function Analyze({ rows, close, apply }) {
  const [busy, working] = useState(false),
    [err, error] = useState(""),
    [changes, set] = useState([]),
    [progress, step] = useState(0);
  const stopped = useRef(false);
  useEffect(
    () => () => {
      stopped.current = true;
    },
    [],
  );
  async function run() {
    working(true);
    error("");
    try {
      for (let i = 0; i < rows.length && !stopped.current; i += 15) {
        const batch = rows.slice(i, i + 15);
        const data = await ai("analyze", batch);
        const results = batch.map((r, j) => {
          const s = data.items.find((x) => x.ref === j + 1);
          return s ? suggestion(r, s) : r;
        });
        set((a) => [...a, ...results]);
        step(i + batch.length);
      }
    } catch (e) {
      error(e.message);
    } finally {
      working(false);
    }
  }
  return (
    <Modal title="Analyze captions" close={close}>
      <p>
        Send text, notes, creator names and collections for {rows.length}{" "}
        filtered saves with captions or notes to Google Gemini. Existing fields
        are kept. Usage charges may apply.
      </p>
      {progress > 0 && (
        <p>
          {progress} of {rows.length} processed
        </p>
      )}
      {err && <p role="alert">{err}</p>}
      <div className="results">
        {changes.map((r) => (
          <div key={r.id}>
            <b>{enrich(r).heading}</b>
            <p>
              {r.summary} {r.movies} {r.sites}
            </p>
          </div>
        ))}
      </div>
      <div className="actions">
        {busy ? (
          <button
            onClick={() => {
              stopped.current = true;
            }}
          >
            Stop after batch
          </button>
        ) : changes.length ? (
          <button className="primary" onClick={() => apply(changes)}>
            Save results
          </button>
        ) : (
          <button className="primary" disabled={!rows.length} onClick={run}>
            Send to Gemini
          </button>
        )}
      </div>
    </Modal>
  );
}
export function Ask({ rows, close, open, enabled }) {
  const [q, query] = useState(""),
    [result, set] = useState(null),
    [busy, working] = useState(false),
    [err, error] = useState("");
  const options = [
    "Which websites did I save?",
    "What movies did I save?",
    "Find travel reels",
  ];
  async function askAI() {
    working(true);
    error("");
    try {
      const candidates = unique([...answer(rows, q).matches, ...rows]).slice(
        0,
        100,
      );
      const data = await ai("ask", candidates, q);
      set({
        summary: clean(data.answer),
        matches: unique((data.refs || []).map((i) => candidates[i - 1])).map(
          (r) => ({ ...r, reference: candidates.indexOf(r) + 1 }),
        ),
        sites: [],
      });
    } catch (e) {
      error(e.message);
    } finally {
      working(false);
    }
  }
  return (
    <Modal title="Ask your library" close={close}>
      <p>
        Search all saves by topic, creator, title or collection. Local answers
        use the text in your library.
      </p>
      <form
        className="ask"
        onSubmit={(e) => {
          e.preventDefault();
          set(answer(rows, q));
        }}
      >
        <input
          autoFocus
          required
          placeholder="Which websites did I save?"
          value={q}
          onChange={(e) => {
            query(e.target.value);
            set(null);
            error("");
          }}
        />
        <button className="primary" aria-label="Search library">
          <ArrowRight />
        </button>
      </form>
      {!result && (
        <div className="suggestions">
          {options.map((x) => (
            <button
              key={x}
              onClick={() => {
                query(x);
                set(answer(rows, x));
              }}
            >
              {x}
              <ChevronRight />
            </button>
          ))}
        </div>
      )}
      {enabled ? (
        <>
          <button
            disabled={busy || !q.trim() || !rows.length}
            className="outline"
            onClick={askAI}
          >
            <Sparkles />
            {busy ? "Asking…" : "Ask Gemini"}
          </button>
          <p className="muted">
            Sends your question and text from up to 100 saves, starting with
            keyword matches, to Google.
          </p>
        </>
      ) : (
        <AIHelp />
      )}
      {err && <p role="alert">{err}</p>}
      {result && (
        <>
          <p className="answer">{result.summary}</p>
          <div className="results">
            {result.sites.map((url) => (
              <a key={url} href={url} target="_blank" rel="noreferrer">
                {url}
                <ArrowUpRight />
              </a>
            ))}
            {result.matches.map((r) => (
              <button key={r.id} onClick={() => open(r)}>
                <span>
                  {r.reference ? "[" + r.reference + "] " : ""}
                  {r.heading}
                  <small>{r.films.join(" · ") || r.topic}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
export function Cover({ r }) {
  const Icon = icon(r.topic);
  return (
    <div className={"cover c" + categories.indexOf(r.topic)}>
      {r.ix != null ? (
        <div
          className="photo"
          style={{
            backgroundPosition:
              ((r.ix % 4) * 100) / 3 +
              "% " +
              (Math.floor(r.ix / 4) * 100) / 3 +
              "%",
          }}
        />
      ) : (
        <div
          className="pattern"
          style={{
            "--tone": Array.from(r.id).reduce(
              (v, c) => (v * 31 + c.charCodeAt(0)) % 360,
              0,
            ),
          }}
        >
          <Icon />
          <b>
            {r.films[0] ||
              r.links[0]?.split("/")[2] ||
              r.folders[0] ||
              (r.author ? "@" + r.author : r.topic)}
          </b>
        </div>
      )}
    </div>
  );
}
export function Detail({ row, folders, close, save, remove, enabled }) {
  const [draft, set] = useState(row),
    [edit, editing] = useState(false),
    [busy, working] = useState(false),
    [err, error] = useState(""),
    [media, attach] = useState(),
    [folder, name] = useState("");
  const r = enrich(draft);
  const field = (k, l, area = false) => {
    const Tag = area ? "textarea" : "input";
    return (
      <label>
        {l}
        <Tag
          rows={4}
          value={draft[k] || ""}
          onChange={(e) => set({ ...draft, [k]: e.target.value })}
        />
      </label>
    );
  };
  async function analyze() {
    working(true);
    error("");
    try {
      let data;
      if (media) {
        if (media.size > 12 * 1024 * 1024)
          throw Error("Choose a file under 12 MB.");
        const content = await new Promise((resolve, reject) => {
          const rd = new FileReader();
          rd.onload = () => resolve(rd.result.split(",")[1]);
          rd.onerror = reject;
          rd.readAsDataURL(media);
        });
        data = { mimeType: media.type, data: content };
      }
      const out = await ai("analyze", [draft], null, data);
      set(suggestion(draft, out.items[0]));
      editing(true);
    } catch (e) {
      error(e.message);
    } finally {
      working(false);
    }
  }
  return (
    <Modal title={edit ? "Edit details" : "Save details"} close={close}>
      {!edit ? (
        <>
          {r.url && (
            <div className="actions quick">
              <a
                className="primary"
                href={r.url}
                target="_blank"
                rel="noreferrer"
              >
                Open on Instagram <ArrowUpRight />
              </a>
              <button onClick={() => editing(true)}>Edit details</button>
            </div>
          )}
          <Cover r={r} />
          <h2 className="detailTitle">{r.heading}</h2>
          <p>
            {r.author ? "@" + r.author + " · " : ""}
            {r.topic} {r.folders.map((f) => " / " + f)}{" "}
            {r.date ? " · " + new Date(r.date).toLocaleDateString() : ""}
          </p>
          {r.summary && <p>{r.summary}</p>}
          {r.films.length > 0 && (
            <div className="panel">
              <b>Movie & TV titles</b>
              <p>{r.films.join(" · ")}</p>
            </div>
          )}
          {r.links.length > 0 && (
            <div className="panel">
              <b>Websites</b>
              {r.links.map((u) => (
                <a
                  className="link"
                  key={u}
                  target="_blank"
                  rel="noreferrer"
                  href={u}
                >
                  {u}
                  <ExternalLink />
                </a>
              ))}
            </div>
          )}
          {r.caption && <p className="caption">{r.caption}</p>}
          {r.notes && (
            <p className="caption">
              <b>Notes</b>
              <br />
              {r.notes}
            </p>
          )}
          {r.missing && (
            <p className="panel">
              This save has no caption or transcript. Open the original, then
              add the caption in Edit details to find links and titles.
            </p>
          )}
          {!r.url && (
            <div className="actions">
              {r.url ? (
                <a
                  href={r.url}
                  className="outline"
                  target="_blank"
                  rel="noreferrer"
                >
                  Instagram <ArrowUpRight />
                </a>
              ) : (
                <small>Sample save</small>
              )}
              <button className="primary" onClick={() => editing(true)}>
                Edit details
              </button>
            </div>
          )}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save({
              ...draft,
              folders: unique([...draft.folders, folder.trim()]),
            });
          }}
        >
          {field("title", "Title")}
          {field("author", "Creator")}
          {field("caption", "Caption or transcript", true)}
          {enabled ? (
            <div className="panel">
              <b>Analyze with Gemini</b>
              <p>
                Send this save’s text and optional screenshot or video to
                Google. Use files you have permission to share, up to 12 MB.
                Check the suggestions before saving.
              </p>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp"
                onChange={(e) => attach(e.target.files[0])}
              />
              <button
                type="button"
                className="outline"
                disabled={busy || !(media || draft.caption || draft.notes)}
                onClick={analyze}
              >
                {busy ? "Analyzing…" : "Send to Gemini"}
              </button>
              {err && <p role="alert">{err}</p>}
            </div>
          ) : (
            <AIHelp />
          )}
          {field("summary", "Summary", true)}
          <label>
            Category
            <select
              value={draft.category || ""}
              onChange={(e) => set({ ...draft, category: e.target.value })}
            >
              <option value="">
                Auto · {enrich({ ...draft, category: "" }).topic}
              </option>
              {categories.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          {field("movies", "Movie or series titles (separate with semicolons)")}
          {field("sites", "Additional website URLs")}
          {field("notes", "Notes", true)}
          <b>Collections</b>
          <div className="checks">
            {folders.map((f) => (
              <label key={f}>
                <input
                  type="checkbox"
                  checked={draft.folders.includes(f)}
                  onChange={(e) =>
                    set({
                      ...draft,
                      folders: e.target.checked
                        ? [...draft.folders, f]
                        : draft.folders.filter((x) => x !== f),
                    })
                  }
                />
                {f}
              </label>
            ))}
          </div>
          <input
            value={folder}
            aria-label="New collection"
            placeholder="New collection name"
            onChange={(e) => name(e.target.value)}
          />
          <div className="actions">
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (
                  confirm(
                    "Remove this save from ReelShelf? Instagram is unchanged.",
                  )
                )
                  remove();
              }}
            >
              <Trash2 />
              Remove
            </button>
            <button className="primary" disabled={busy}>
              Save changes
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
