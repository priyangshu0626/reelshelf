import { MovieNotes } from "./CollectionGuide.jsx";
import { TabClip } from "./capture.jsx";
import { requestAI } from "../ai.js";
let personalKey = "";
const personalModel = "gemini-3.1-flash-lite";
function via() {
  return personalKey
    ? "directly through Google"
    : hosted
      ? "via Vercel"
      : "via the local server";
}
import { hostedCall } from "./device.js";
import { prepareMedia } from "./media.js";
import { ranked } from "./library.js";
const hosted = location.protocol === "https:";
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
import { cleanScreen, readFiles, parseLines, merge, clean } from "./import.js";
import { answer, categories, enrich, unique, normalize } from "./library.js";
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
          Set the date range to <b>All time</b> and format to <b>HTML</b>.
          Select <b>Start export</b>.
        </li>
        <li>
          When Instagram notifies you, return to <b>Export your information</b>{" "}
          and download the ZIP. Choose it here without unzipping.
        </li>
      </ol>
      <p>
        If your device unzipped it, select both <b>saved_posts.html</b> and{" "}
        <b>saved_collections.html</b> inside the saved folder. JSON files work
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
    savedOn: r.date ? new Date(r.date).toISOString().slice(0, 10) : "",
    favorite: !!r.star,
    source: r.source || "Caption only",
    title: r.title?.slice(0, 160),
    author: r.author?.slice(0, 60),
    caption: r.caption?.slice(0, compact ? 920 : 6000),
    summary: r.summary?.slice(0, compact ? 260 : 1200),
    notes: r.notes?.slice(0, compact ? 220 : 1200),
    folders: r.folders.join(", ").slice(0, 120),
    movies: r.movies?.slice(0, 450),
    ...(compact && r.screen?.length
      ? {
          titleDetails: r.screen
            .slice(0, 4)
            .map((p) =>
              [p.name, p.type, p.genres.join("/"), p.hook.slice(0, 140)].join(
                " · ",
              ),
            ),
        }
      : {}),
    sites: r.sites?.slice(0, 160),
    tags: r.tags?.slice(0, 90),
    category: r.category,
  };
}
async function ai(task, rows, question, media) {
  if (personalKey)
    return requestAI(
      {
        task,
        records: rows.map((r, i) => payload(r, i, task === "ask")),
        question,
        media,
      },
      { key: personalKey, model: personalModel },
    );
  if (hosted)
    return hostedCall({
      task,
      records: rows.map((r, i) => payload(r, i, task === "ask")),
      question,
      media,
    });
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
  if (!next.screen?.length && s.screen?.length) {
    const valid = cleanScreen(s.screen)
      .filter((p) => normalize(next.movies || "").includes(normalize(p.name)))
      .map((p) => ({ ...p, link: "", note: "Gemini suggestion" }));
    if (valid.length) next.screen = valid;
  }
  return next;
}
export function AIHelp() {
  return (
    <details>
      <summary>Gemini access</summary>
      <p>
        On the live site, open Settings to connect your own Gemini key for this
        tab. You can also run the repository locally with a Gemini API key in
        the server’s .env file. See the README for setup. AI can review
        captions, screenshots or video files, and answer longer questions.
        Selected content goes to Google only when you request AI. Usage charges
        may apply.
      </p>
    </details>
  );
}
export function GeminiConnection({ active, change, noCredits, hostedReady }) {
  const entry = useRef();
  const [busy, working] = useState(false),
    [err, error] = useState("");
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  async function connect(e) {
    e.preventDefault();
    const key = entry.current.value.trim();
    entry.current.value = "";
    if (!key) return;
    working(true);
    error("");
    try {
      const result = await requestAI(
        {
          task: "ask",
          question: "Which website is mentioned?",
          records: [
            { ref: 1, caption: "The featured website is example.org." },
          ],
        },
        { key, model: personalModel },
      );
      if (!/example\.org/i.test(result?.answer))
        throw Error("Unable to verify the sample answer. Try again.");
      if (alive.current) {
        personalKey = key;
        change(true);
      }
    } catch (e) {
      error(
        e.message.startsWith("Gemini returned")
          ? e.message
          : "Could not verify the connection. Check your key and network, then retry.",
      );
    } finally {
      working(false);
    }
  }
  return (
    <section className="panel">
      <b>{active ? "Gemini connected · this tab" : "Connect Gemini"}</b>
      {active ? (
        <>
          <p>
            Google answered the test question. Your key stays in memory until
            you disconnect, reload or close this tab.
          </p>
          <button
            className="outline"
            onClick={() => {
              personalKey = "";
              change(false);
            }}
          >
            Disconnect personal key
          </button>
        </>
      ) : (
        <>
          {noCredits && (
            <p>
              Hosted analysis has no credits available. You can use your own key
              below.
            </p>
          )}
          {hostedReady && (
            <p>
              This browser can use Vercel AI Gateway. A personal key is
              optional.
            </p>
          )}
          <p>
            Use a dedicated{" "}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
            >
              Google AI Studio key <ArrowUpRight />
            </a>
            . This tab sends it directly to Google with a sample question. It
            stays in memory only and clears on reload. Google’s terms and usage
            charges may apply.
          </p>
          <form onSubmit={connect} autoComplete="off">
            <label>
              Gemini API key
              <input
                type="password"
                ref={entry}
                required
                autoComplete="off"
                disabled={busy}
                placeholder="Paste your private key here"
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy ? "Testing…" : "Test and connect"}
            </button>
          </form>
          {err && <p role="alert">{err}</p>}
        </>
      )}
    </section>
  );
}
export function GeminiTest() {
  const [state, status] = useState("");
  async function run(file) {
    status("Testing…");
    try {
      if (file) {
        const { media, source } = await prepareMedia(file, hosted);
        const out = await ai("analyze", [{ folders: [], source }], null, media);
        status("Gemini video · " + out.items[0].summary);
      } else {
        const out = await ai(
          "ask",
          [
            {
              folders: ["Sample"],
              caption: "The featured website is example.org.",
            },
          ],
          "What website is mentioned?",
        );
        status("Gemini · " + out.answer);
      }
    } catch (e) {
      status(e.message);
    }
  }
  return (
    <details>
      <summary>Test Gemini</summary>
      <p>
        This sends a sample question or a video you choose to Gemini {via()}. No
        library data is included.
      </p>
      <button
        className="outline"
        disabled={state === "Testing…"}
        onClick={() => run()}
      >
        Test sample question
      </button>
      <label>
        Test a video
        <input
          type="file"
          accept="video/*"
          disabled={state === "Testing…"}
          onChange={(e) => {
            if (e.target.files[0]) run(e.target.files[0]);
          }}
        />
      </label>
      <p role="status">{state}</p>
    </details>
  );
}
export function Analyze({ rows, close, apply }) {
  const [files, select] = useState([]),
    [busy, working] = useState(false),
    [err, error] = useState(""),
    [progress, step] = useState(0),
    [done, finish] = useState(false);
  const stop = useRef(false),
    initial = useRef(rows);
  const byId = new Map(
    files.map((f) => [f.name.replace(/\.[^.]+$/, "").replace(/^ig_/, ""), f]),
  );
  const queue = initial.current.filter((r) =>
    files.length ? byId.has(r.id) : !r.source && (r.caption || r.notes),
  );
  useEffect(
    () => () => {
      stop.current = true;
    },
    [],
  );
  async function run() {
    working(true);
    error("");
    stop.current = false;
    let completed = progress;
    let nextRequest = 0;
    try {
      while (completed < queue.length && !stop.current) {
        // Space personal-key requests while still allowing Stop between batches.
        if (personalKey && nextRequest > Date.now()) {
          await new Promise((resolve) =>
            setTimeout(resolve, nextRequest - Date.now()),
          );
          if (stop.current) break;
        }
        const batch = queue.slice(
          completed,
          completed + (files.length ? 1 : 12),
        );
        const clip = files.length
          ? await prepareMedia(byId.get(batch[0].id), hosted)
          : null;
        if (stop.current) break;
        nextRequest = Date.now() + 4200;
        const out = await ai(
          "analyze",
          batch.map((r) => ({ ...r, source: clip?.source || "Caption" })),
          null,
          clip?.media,
        );
        const updated = batch.map((r, j) => {
          const details = out.items.find((x) => Number(x.ref) === j + 1);
          if (!details)
            throw Error("Incomplete Gemini result. Retry this batch.");
          const next = suggestion(r, details);
          if (clip && r.source === "Caption" && details.summary)
            next.summary = clean(details.summary);
          return {
            ...next,
            source: clip?.source || "Caption",
            ...(clip ? { thumbnail: clip.thumbnail } : {}),
          };
        });
        if (stop.current) break;
        apply(updated, false);
        completed += updated.length;
        step(completed);
      }
      if (completed === queue.length) finish(true);
    } catch (e) {
      error(e.message);
    } finally {
      working(false);
    }
  }
  return (
    <Modal title="Analyze your saves" close={close}>
      <p>
        Gemini can read captions and identify websites and movie titles. Your
        Instagram folders stay unchanged.
      </p>
      <div className="panel">
        <b>
          {files.length ? "Matched videos" : "Unanalyzed captions"} ·{" "}
          {queue.length}
        </b>
        <p>
          {files.length
            ? files.length - queue.length + " unmatched files will be skipped."
            : "Only the filtered saves with text are included. To analyze video content, select clips below."}
        </p>
        <label>
          Optional videos named by Instagram ID
          <input
            disabled={busy || progress > 0}
            type="file"
            multiple
            accept="video/mp4,video/webm,video/quicktime"
            onChange={(e) => select([...e.target.files])}
          />
        </label>
        <small>
          For instagram.com/reel/ABC123/ use ABC123.mp4. Up to{" "}
          {hosted ? 100 : 12} MB each. Larger hosted clips use sampled frames
          and up to 80 seconds of audio.
        </small>
      </div>
      <p>
        Starting sends matching text, creator names, notes, folders and any
        matched files to Gemini {via()}. Usage charges may apply. Results save
        automatically after each batch.{" "}
        {queue.length > 0 && !done && (
          <>
            This will send about{" "}
            {Math.ceil((queue.length - progress) / (files.length ? 1 : 12))}{" "}
            requests.
          </>
        )}
      </p>
      {busy || progress > 0 ? (
        <>
          <progress max={queue.length || 1} value={progress} />
          <p>
            {progress} of {queue.length} saved.{" "}
            {busy ? "Keep this tab open." : ""}
          </p>
        </>
      ) : null}
      {err && <p role="alert">{err}</p>}
      <div className="actions">
        <button onClick={close}>{done ? "Done" : "Close"}</button>
        {busy ? (
          <button
            onClick={() => {
              stop.current = true;
            }}
          >
            Stop
          </button>
        ) : (
          !done && (
            <button disabled={!queue.length} className="primary" onClick={run}>
              {progress ? "Resume" : "Start analysis"}
            </button>
          )
        )}
      </div>
    </Modal>
  );
}
export function Ask({ rows, close, open, enabled, scope }) {
  const [q, query] = useState(""),
    [result, set] = useState(null),
    [busy, working] = useState(false),
    [err, error] = useState("");
  const options =
    scope && !/movies|film|cinema/i.test(scope)
      ? unique(
          rows
            .filter((r) => r.title && r.title.length < 65)
            .map((r) => r.title),
        ).slice(0, 3)
      : [
          "Which websites did I save?",
          "What movies did I save?",
          "Find travel reels",
        ];
  async function askAI() {
    working(true);
    error("");
    try {
      const candidates = ranked(rows, q).slice(0, 75);
      const words = normalize(q)
        .split(" ")
        .filter((w) => w.length > 2);
      const score = (p) => {
        const text = normalize(
          [p.name, p.aka, p.hook, p.type, ...p.genres].join(" "),
        );
        return words.reduce((n, w) => n + Number(text.includes(w)), 0);
      };
      const focus = candidates.map((r) =>
        !r.screen?.length
          ? r
          : { ...r, screen: [...r.screen].sort((a, b) => score(b) - score(a)) },
      );
      const data = await ai("ask", focus, q);
      set({
        summary: clean(data.answer),
        matches: unique((data.refs || []).map((i) => candidates[i - 1])).map(
          (r) => ({ ...r, reference: candidates.indexOf(r) + 1 }),
        ),
        sites: [],
      });
    } catch (e) {
      error(e.message + " Showing local matches.");
      set(answer(rows, q));
    } finally {
      working(false);
    }
  }
  return (
    <Modal title={scope ? "Ask · " + scope : "Ask your library"} close={close}>
      <p>
        Press Enter to search locally by keyword, creator or folder.{" "}
        {enabled && "Use Ask Gemini for a longer question."}
      </p>
      <form
        className="ask"
        onSubmit={(e) => {
          e.preventDefault();
          error("");
          set(answer(rows, q));
        }}
      >
        <input
          autoFocus
          required
          placeholder={
            scope ? "Ask about " + scope + "…" : "Which websites did I save?"
          }
          value={q}
          onChange={(e) => {
            query(e.target.value);
            set(null);
            error("");
          }}
        />
        <button disabled={busy} className="primary" aria-label="Search library">
          <ArrowRight />
        </button>
      </form>
      {!result && (
        <div className="suggestions">
          {options.map((x) => (
            <button
              key={x}
              onClick={() => {
                error("");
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
            Searches {scope ? "this collection" : "the library"} locally, then
            sends your question and text from up to 75 relevant saves to Gemini{" "}
            {via()}. Answers can miss details.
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
                  <small>
                    {r.films.join(" · ") || r.folders.join(" · ") || r.author}
                  </small>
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
      {r.thumbnail ? (
        <img src={r.thumbnail} alt="" className="thumb" />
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
              (r.author ? "@" + r.author : r.folders[0]) ||
              (r.kind === "reel" ? "Reel" : "Post")}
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
    [recording, record] = useState(false),
    [clip, setClip] = useState(null),
    [preview, showPreview] = useState(false),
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
    if (recording || busy) return;
    working(true);
    error("");
    try {
      const prepared =
        media || clip ? await prepareMedia(clip || media, hosted) : null;
      const out = await ai(
        "analyze",
        [{ ...draft, source: prepared?.source || "Caption" }],
        null,
        prepared?.media,
      );
      const next = suggestion(draft, out.items[0]);
      if (prepared && draft.source === "Caption" && out.items[0].summary)
        next.summary = clean(out.items[0].summary);
      set({
        ...next,
        source: prepared?.source || "Caption",
        ...(prepared ? { thumbnail: prepared.thumbnail } : {}),
      });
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
          {preview ? (
            <iframe
              title="Instagram preview"
              src={r.url + "embed/"}
              referrerPolicy="no-referrer"
              allow="fullscreen"
              className="instaFrame"
            />
          ) : (
            <Cover r={r} />
          )}
          {r.url && (
            <div className="actions previewLinks">
              <button onClick={() => showPreview(!preview)}>
                {preview ? "Hide preview" : "Load Instagram preview"}
              </button>
              {enabled && (
                <button className="askbtn" onClick={() => editing(true)}>
                  <Sparkles />
                  Analyze video
                </button>
              )}
            </div>
          )}
          {r.source && <p className="muted">Gemini · {r.source}</p>}
          {r.playback && r.previousSummary && (
            <details>
              <summary>Earlier notes</summary>
              <b>{r.previousTitle}</b>
              <p>{r.previousSummary}</p>
            </details>
          )}
          <h2 className="detailTitle">{r.heading}</h2>
          <p>
            {r.author ? "@" + r.author + " · " : ""}
            {r.folders.join(" · ")}{" "}
            {r.date ? " · " + new Date(r.date).toLocaleDateString() : ""}
          </p>
          {r.summary && <p>{r.summary}</p>}
          {r.screen?.length ? (
            <MovieNotes profiles={r.screen} />
          ) : (
            r.films.length > 0 && (
              <div className="panel">
                <b>Movie & TV titles</b>
                <p>{r.films.join(" · ")}</p>
              </div>
            )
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
            if (busy || recording) return;
            save({
              ...draft,
              folders: unique([...draft.folders, folder.trim()]),
            });
          }}
        >
          {enabled ? (
            <div className="panel">
              {!media && r.url && (
                <TabClip
                  url={r.url}
                  busy={busy}
                  onClip={setClip}
                  onRecording={record}
                />
              )}
              <b>Analyze with Gemini</b>
              <p>
                Send this save’s text and optional screenshot or video to Gemini{" "}
                {via()}. Only use files you have permission to share.{" "}
                {hosted
                  ? "Up to 100 MB. Videos over 2.85 MB use sampled frames and up to 80 seconds of audio."
                  : "Up to 12 MB."}{" "}
                Check the suggestions before saving.
              </p>
              {!clip && !recording && (
                <input
                  type="file"
                  disabled={busy}
                  aria-label="Attach video or image"
                  accept="video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp"
                  onChange={(e) => attach(e.target.files[0])}
                />
              )}
              <button
                type="button"
                className="primary"
                disabled={
                  busy ||
                  recording ||
                  !(clip || media || draft.caption || draft.notes)
                }
                onClick={analyze}
              >
                {busy ? "Analyzing…" : "Send to Gemini"}
              </button>
              {err && <p role="alert">{err}</p>}
            </div>
          ) : (
            <AIHelp />
          )}
          {draft.source && (
            <p>Gemini · {draft.source}. Review the result and save below.</p>
          )}
          {field("title", "Title")}
          {field("author", "Creator")}
          {field("caption", "Caption or transcript", true)}
          {field("summary", "Summary", true)}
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
            <button className="primary" disabled={busy || recording}>
              Save changes
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export async function reviewPlayback(clip, folders) {
  if (!personalKey) throw Error("Reconnect Gemini in this tab.");
  const source = clip.sound
    ? "Reel playback + audio"
    : "Reel playback · video only";
  const out = await ai("analyze", [{ folders, source }], null, {
    mimeType: "video/webm",
    data: clip.data,
  });
  const result = suggestion({}, out.items[0] || {});
  if (!result.summary)
    throw Error("Gemini could not verify the video. No summary saved.");
  return { ...result, source };
}
