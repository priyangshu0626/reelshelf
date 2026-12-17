import { Playback } from "./Playback.jsx";
import { CollectionGuide } from "./CollectionGuide.jsx";
import { useState, useMemo, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { get, set, createStore } from "idb-keyval";
import {
  Search,
  Upload,
  Sparkles,
  Bookmark,
  Heart,
  Folder,
  Plus,
  Settings,
  Menu,
  LayoutGrid,
  List,
  ChevronDown,
  ArrowDownWideNarrow,
  X,
  CircleHelp,
  Inbox,
  Clapperboard,
  LockKeyhole,
  Library,
  SlidersHorizontal,
  Download,
  ChevronRight,
  FolderPlus,
  ArrowUpRight,
  FolderPen,
  Trash2,
  CheckSquare,
  Square,
  Image as Photo,
} from "lucide-react";
import { enrich, categories, find, unique, sortSaves } from "./library.js";
import { reconcile } from "./import.js";
import {
  Guide,
  Import,
  Modal,
  Ask,
  Detail,
  Analyze,
  Cover,
  icon,
  AIHelp,
  GeminiTest,
  GeminiConnection,
} from "./controls.jsx";
import "./style.css";
import { identity, hostedCall } from "./device.js";
const colors = [
  "#8771e8",
  "#eb9b41",
  "#ed78a4",
  "#4ba98c",
  "#5999ef",
  "#c58f60",
];
const empty = { items: [], folders: [] };

function backup(library) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ reelshelf: 1, ...library }, null, 2)], {
      type: "application/json",
    }),
  );
  a.download = "ReelShelf-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function Logo() {
  return (
    <div className="logo">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <rect
          x="4"
          y="5"
          width="28"
          height="30"
          rx="8"
          fill="#b2a0ff"
          transform="rotate(-13 18 20)"
        />
        <rect
          x="9"
          y="6"
          width="28"
          height="30"
          rx="8"
          fill="#7049ed"
          transform="rotate(7 23 21)"
        />
        <path
          d="M19 14 Q17 13 17 16 L17 26 Q17 29 20 27 L29 22 Q31 21 29 19 Z"
          fill="white"
          transform="rotate(6 23 21)"
        />
      </svg>
      ReelShelf
    </div>
  );
}
function App() {
  const [data, update] = useState(null),
    [deviceId, setDeviceId] = useState(""),
    [err, error] = useState(""),
    [message, notify] = useState(""),
    [dialog, show] = useState(""),
    [current, select] = useState(""),
    [menu, toggle] = useState(false),
    [view, mode] = useState("grid"),
    [guide, setGuide] = useState(true),
    [sort, order] = useState("Newest"),
    [q, query] = useState(""),
    [nav, go] = useState("All saves"),
    [kind, type] = useState("All formats"),
    [limit, more] = useState(48),
    [service, enable] = useState(false),
    [personal, setPersonal] = useState(false),
    [noCredits, setNoCredits] = useState(false),
    enabled = service || personal,
    [selection, pick] = useState(null);
  const search = useRef(),
    db = useRef(),
    startPicking = useRef(false);
  useEffect(() => {
    async function init() {
      try {
        db.current = createStore("reelshelf-v1", "library");
        update({ real: (await get("data", db.current))?.real || null });
      } catch {
        error(
          "Storage unavailable. Changes are temporary. Download a backup before closing.",
        );
        update({ real: null });
      }
    }
    init();
    if (
      location.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(location.hostname)
    )
      fetch("/api/status")
        .then((r) => r.json())
        .then((r) => enable(r.ai === true))
        .catch(() => {});
    if (location.protocol === "https:")
      hostedCall({ task: "status" })
        .then((r) => {
          enable(r.ai === true);
          setNoCredits(r.credits === false);
        })
        .catch(() => {});
    function key(e) {
      if (
        !document.querySelector("dialog[open]") &&
        (e.metaKey || e.ctrlKey) &&
        e.key === "k"
      ) {
        e.preventDefault();
        search.current?.focus();
      }
      if (e.key === "Escape") toggle(false);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => notify(""), 3000);
      return () => clearTimeout(t);
    }
  }, [message]);
  useEffect(() => {
    window.scrollTo(0, 0);
    more(48);
    pick(startPicking.current ? [] : null);
    startPicking.current = false;
  }, [q, nav, kind]);
  const blank = !data?.real?.items?.length;
  const lib = data?.real || empty;
  const latest = useRef(lib);
  latest.current = lib;
  const rows = useMemo(() => lib.items.map(enrich), [lib]);
  const folders = useMemo(
    () => unique([...lib.folders, ...rows.flatMap((r) => r.folders)]),
    [lib],
  );
  const folder = nav.startsWith("folder:") ? nav.slice(7) : "";
  const filtered = useMemo(() => {
    let values = rows.filter((r) =>
      folder
        ? r.folders.includes(folder)
        : nav === "Favorites"
          ? r.star
          : nav === "Needs details"
            ? r.missing
            : nav === "Unfiled"
              ? !r.folders.length
              : true,
    );
    if (kind !== "All formats")
      values = values.filter((r) =>
        kind === "Reel links" ? r.kind === "reel" : r.kind !== "reel",
      );
    return sortSaves(find(values, q), sort);
  }, [rows, q, nav, sort, kind]);
  if (!data) return <p>Opening ReelShelf…</p>;
  function write(next) {
    update(next);
    if (db.current)
      set("data", next, db.current).catch(() =>
        error(
          "Could not save to this browser. Download a backup before closing.",
        ),
      );
  }
  function change(items, folders = lib.folders) {
    write({
      ...data,
      real: {
        ...lib,
        items,
        folders,
        briefs: lib.briefs?.filter((b) => folders.includes(b.folder)),
      },
    });
  }
  function visit(page) {
    window.scrollTo(0, 0);
    go(page);
    setGuide(true);
    toggle(false);
    query("");

    type("All formats");
    pick(null);
  }
  const close = () => show("");
  const modal = (title) => {
    toggle(false);
    show(title);
  };
  function open(r) {
    select(r.id);
    modal("detail");
  }
  function commit(result) {
    const real = reconcile(data.real, result);
    const { items } = real;
    write({ ...data, real });
    close();
    visit("All saves");
    notify("Library updated · " + items.length + " saves");
  }
  function replace(records, finish = true) {
    const map = new Map(records.map((r) => [r.id, r]));
    change(latest.current.items.map((r) => map.get(r.id) || r));
    if (finish) {
      close();
      notify("Changes saved");
    }
  }
  async function savePlayback(id, details) {
    const library = latest.current;
    const items = library.items.map((r) => {
      if (r.id !== id) return r;
      const join = (a, b, delimiter) =>
        [...new Set([a, b].filter(Boolean))].join(delimiter);
      return {
        ...r,
        ...details,
        playback: details.source,
        previousSummary: r.summary || "",
        previousTitle: r.title || "",
        sites: join(r.sites, details.sites, " "),
        movies: join(r.movies, details.movies, "; "),
        screen: [
          ...(r.screen || []),
          ...(details.screen || []).filter(
            (p) => !r.screen?.some((old) => old.name === p.name),
          ),
        ],
      };
    });
    const next = { real: { ...library, items } };
    if (!db.current) throw Error("Browser storage unavailable.");
    await set("data", next, db.current);
    latest.current = next.real;
    update(next);
  }
  function favorite(r) {
    change(lib.items.map((v) => (r.id === v.id ? { ...v, star: !v.star } : v)));
  }
  const counts = new Map();
  for (const r of rows)
    for (const f of r.folders) counts.set(f, (counts.get(f) || 0) + 1);
  const buttons = [
    ["All saves", Bookmark, rows.length],
    ["Favorites", Heart, rows.filter((r) => r.star).length],
    ["Needs details", Inbox, rows.filter((r) => r.missing).length],
    ["Unfiled", Folder, rows.filter((r) => !r.folders.length).length],
  ];
  function navButton(label, Icon, count, color) {
    const key = color ? "folder:" + label : label;
    return (
      <button
        key={key}
        className={"nav " + (nav === key ? "active" : "")}
        onClick={() => visit(key)}
      >
        <Icon style={color ? { color, fill: color + "28" } : {}} />
        <span>{label}</span>
        <small>{count}</small>
      </button>
    );
  }
  function saveFolder(e) {
    e.preventDefault();
    const f = e.target.collection.value.trim();
    if (!f) return;
    if (dialog === "rename" && folder !== f) {
      change(
        lib.items.map((r) => ({
          ...r,
          folders: unique(r.folders.map((n) => (n === folder ? f : n))),
        })),
        unique(folders.map((n) => (n === folder ? f : n))),
      );
    } else
      change(
        lib.items.map((r) =>
          selection?.includes(r.id)
            ? { ...r, folders: unique([...r.folders, f]) }
            : r,
        ),
        unique([...folders, f]),
      );
    close();
    visit("folder:" + f);
  }
  const showingGuide = !!folder && guide && !selection;
  const selected = lib.items.find((r) => r.id === current);
  return (
    <>
      {menu && (
        <button
          className="shade"
          aria-label="Close menu"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={menu ? "shown" : ""}>
        <Logo />
        <div className="scroll">
          <h4>Library</h4>
          {(blank ? buttons.slice(0, 1) : buttons).map((a) => navButton(...a))}
          {!blank && (
            <>
              <h4>
                Collections
                <button
                  aria-label="New collection"
                  onClick={() => modal("folder")}
                >
                  <Plus />
                </button>
              </h4>
              {folders.map((f, i) =>
                navButton(
                  f,
                  Folder,
                  counts.get(f) || 0,
                  colors[i % colors.length],
                ),
              )}
            </>
          )}
        </div>
        <div className="foot">
          <div className="local">
            <LockKeyhole />
            Stored in this browser
          </div>
          <button className="nav" onClick={() => modal("help")}>
            <CircleHelp />
            Import guide
          </button>
          <button className="nav" onClick={() => modal("settings")}>
            <Settings />
            Settings
          </button>
        </div>
      </aside>
      <main>
        <div className="top">
          <button
            aria-label="Menu"
            className="mobile square"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <div className="search">
            <Search />
            <input
              ref={search}
              aria-label="Search saves"
              value={q}
              onChange={(e) => query(e.target.value)}
              placeholder="Search saves, creators, websites…"
            />
            {q ? (
              <button aria-label="Clear search" onClick={() => query("")}>
                <X />
              </button>
            ) : (
              <kbd>⌘ K</kbd>
            )}
          </div>
          <button
            disabled={blank}
            className="askbtn"
            onClick={() => modal("ask")}
            aria-label="Ask library"
          >
            <Sparkles />
            <span>Ask library</span>
          </button>
          <button
            className="primary"
            onClick={() => modal("import")}
            aria-label="Import saves"
          >
            <Upload />
            <span>Import saves</span>
          </button>
        </div>
        <div className="content">
          {!blank &&
            folders.includes("Owner") &&
            folders.includes("Media") &&
            rows.some((r) => !r.date) && (
              <div className="repair">
                <span>
                  Restore collection names and save dates by importing the same
                  Instagram ZIP again. Your edits will be kept.
                </span>
                <button className="primary" onClick={() => modal("import")}>
                  Repair library
                </button>
              </div>
            )}
          {err && <p role="alert">{err}</p>}
          {blank && (
            <div className="welcome">
              <div className="introIcon">
                <Bookmark />
              </div>
              <h1>Your library is empty</h1>
              <p>
                Import your Instagram ZIP or select <b>saved_posts.html</b> and{" "}
                <b>saved_collections.html</b> together. Your folders will appear
                here exactly as you named them on Instagram.
              </p>
              <button className="primary" onClick={() => modal("import")}>
                <Upload />
                Choose Instagram files
              </button>
              <button className="guideBtn" onClick={() => modal("help")}>
                How to get your export <ChevronRight />
              </button>
            </div>
          )}
          {!blank && (
            <>
              {" "}
              <div className="sticky">
                <div className="title">
                  <h1>
                    {folder || nav}
                    <small>{filtered.length}</small>
                  </h1>
                  {folder && (
                    <button
                      className="square"
                      onClick={() => modal("rename")}
                      aria-label="Edit collection"
                    >
                      <FolderPen />
                    </button>
                  )}
                  <div className="tools">
                    {(enabled || location.protocol === "https:") && (
                      <button
                        className="askbtn analyze"
                        onClick={() => modal(enabled ? "analyze" : "settings")}
                      >
                        <Sparkles />
                        {enabled ? "Analyze" : "Connect Gemini"}
                      </button>
                    )}
                    <div className="sort">
                      <ArrowDownWideNarrow />
                      <span>Sort by</span>
                      {sort}
                      <ChevronDown />
                      <select
                        aria-label="Sort by"
                        value={sort}
                        onChange={(e) => {
                          order(e.target.value);
                          window.scrollTo(0, 0);
                        }}
                      >
                        {[
                          "Newest",
                          "Oldest",
                          "A–Z",
                          "Creator",
                          "Collection",
                          "Format",
                          "Most links",
                          "Favorites first",
                        ].map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    </div>
                    <div className="switch">
                      {!!folder && (
                        <button
                          aria-label="Collection guide"
                          title="Collection guide"
                          className={showingGuide ? "chosen" : ""}
                          onClick={() => {
                            pick(null);
                            setGuide(true);
                          }}
                        >
                          <Library />
                        </button>
                      )}
                      {[LayoutGrid, List].map((Icon, i) => (
                        <button
                          key={i}
                          className={
                            !showingGuide && view === (i ? "list" : "grid")
                              ? "chosen"
                              : ""
                          }
                          aria-label={i ? "List view" : "Grid view"}
                          onClick={() => {
                            setGuide(false);
                            mode(i ? "list" : "grid");
                          }}
                        >
                          <Icon />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="filters">
                  <div className="chips">
                    <button
                      className={
                        "chip " +
                        (!folder && nav === "All saves" ? "current" : "")
                      }
                      onClick={() => visit("All saves")}
                    >
                      All
                    </button>
                    {folders.map((f) => (
                      <button
                        key={f}
                        className={"chip " + (folder === f ? "current" : "")}
                        onClick={() => visit("folder:" + f)}
                      >
                        <Folder />
                        {f}
                      </button>
                    ))}
                  </div>
                  <button
                    className={
                      "chip filter " + (kind !== "All formats" ? "current" : "")
                    }
                    onClick={() => modal("filters")}
                    aria-label="Filters and actions"
                  >
                    <SlidersHorizontal />
                    <span>Filters</span>
                  </button>
                </div>
              </div>
              {location.hostname === "reelshelf-opal.vercel.app" && (
                <Playback
                  rows={filtered}
                  personal={personal}
                  connect={() => modal("settings")}
                  save={savePlayback}
                  open={open}
                />
              )}
              {selection && (
                <div className="bulk">
                  <button
                    onClick={() =>
                      pick(
                        selection.length === filtered.length
                          ? []
                          : filtered.map((r) => r.id),
                      )
                    }
                  >
                    {selection.length === filtered.length
                      ? "Clear selection"
                      : "Select all"}
                  </button>
                  <button
                    disabled={!selection.length}
                    onClick={() => modal("folder")}
                  >
                    <FolderPlus />
                    Add {selection.length} to collection
                  </button>
                  <button onClick={() => pick(null)}>Cancel</button>
                </div>
              )}
              {showingGuide && filtered.length ? (
                <CollectionGuide
                  key={folder + "-" + kind + "-" + q}
                  brief={
                    !q && kind === "All formats"
                      ? lib.briefs?.find((b) => b.folder === folder)
                      : undefined
                  }
                  folder={folder}
                  rows={filtered}
                  open={open}
                  sort={sort}
                  toggle={favorite}
                />
              ) : !filtered.length ? (
                <div className="empty">
                  <Inbox />
                  <h2>
                    {q || kind !== "All formats"
                      ? "No matching saves"
                      : nav === "Needs details"
                        ? "All caught up"
                        : "No saves here yet"}
                  </h2>
                  <p>
                    {nav === "Needs details"
                      ? "Saves without descriptive text appear here."
                      : folder
                        ? "Select saves in All saves to add them to this collection."
                        : "Try another filter or import your Instagram saves."}
                  </p>
                  <button
                    className="outline"
                    onClick={() => {
                      if (!rows.length) return modal("import");
                      startPicking.current = !!folder;
                      visit("All saves");
                    }}
                  >
                    {rows.length ? "View all saves" : "Import saves"}
                  </button>
                </div>
              ) : (
                <div className={view + " imported"}>
                  {filtered.slice(0, limit).map((r) => {
                    const Icon = r.folders.length
                      ? Folder
                      : r.kind === "reel"
                        ? Clapperboard
                        : Photo;
                    const checked = selection?.includes(r.id);
                    return (
                      <article key={r.id} className={checked ? "checked" : ""}>
                        <button
                          className="hit"
                          aria-label={
                            (selection ? "Select " : "Open ") + r.heading
                          }
                          onClick={() =>
                            selection
                              ? pick(
                                  checked
                                    ? selection.filter((id) => id !== r.id)
                                    : [...selection, r.id],
                                )
                              : open(r)
                          }
                        />
                        <div className="visual">
                          <Cover r={r} />
                          <span className="format">
                            {r.kind === "reel" ? <Clapperboard /> : <Photo />}
                            {r.kind === "reel" ? "Reel" : "Post"}
                          </span>
                        </div>
                        <div className="info">
                          <div className="meta">
                            <span
                              className={
                                "badge c" + categories.indexOf(r.topic)
                              }
                            >
                              <Icon />
                              {r.folders[0] ||
                                (r.kind === "reel" ? "Reel" : "Post")}
                            </span>
                            <small>
                              {r.date
                                ? new Date(r.date).toLocaleDateString("en-US", {
                                    day: "numeric",
                                    month: "short",
                                    ...(new Date(r.date).getFullYear() !==
                                    new Date().getFullYear()
                                      ? { year: "numeric" }
                                      : {}),
                                  })
                                : ""}
                            </small>
                          </div>
                          <h3 title={r.heading}>{r.heading}</h3>
                          {r.summary && r.summary !== r.heading && (
                            <p className="cardSummary">
                              {r.source && (
                                <Sparkles aria-label={"Gemini · " + r.source} />
                              )}{" "}
                              {r.summary}
                            </p>
                          )}
                          {r.folders.length > 1 && r.url && (
                            <div className="filed">
                              <Folder /> {r.folders.slice(1).join(" · ")}
                            </div>
                          )}
                          <div className="author">
                            {r.author
                              ? "@" + r.author
                              : r.missing
                                ? "Needs details"
                                : r.url}
                            {r.links.length > 0 && (
                              <span>
                                {" "}
                                · {r.links.length} link
                                {r.links.length === 1 ? "" : "s"}
                              </span>
                            )}
                          </div>
                        </div>
                        {r.url && !selection && (
                          <a
                            href={r.url}
                            className="watch"
                            aria-label={"Open original on Instagram · " + r.id}
                            title="Open original on Instagram"
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ArrowUpRight />
                          </a>
                        )}
                        {selection ? (
                          <div className="heart">
                            {checked ? <CheckSquare /> : <Square />}
                          </div>
                        ) : (
                          <button
                            className={"heart " + (r.star ? "loved" : "")}
                            aria-label={
                              r.star ? "Remove favorite" : "Add favorite"
                            }
                            aria-pressed={r.star}
                            onClick={() => favorite(r)}
                          >
                            <Heart />
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
              {!showingGuide && limit < filtered.length && (
                <button
                  className="outline next"
                  onClick={() => more(limit + 48)}
                >
                  Show more
                </button>
              )}
            </>
          )}
        </div>
      </main>
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
      {["import", "guide"].includes(dialog) && (
        <Import
          close={close}
          current={data.real?.items || []}
          commit={commit}
          guide={dialog === "guide"}
        />
      )}
      {dialog === "ask" && (
        <Ask
          close={close}
          rows={folder ? rows.filter((r) => r.folders.includes(folder)) : rows}
          scope={folder}
          open={open}
          enabled={enabled}
        />
      )}
      {dialog === "detail" && selected && (
        <Detail
          row={selected}
          folders={folders}
          close={close}
          save={(r) => replace([r])}
          enabled={enabled}
          remove={() => {
            change(lib.items.filter((r) => r.id !== selected.id));
            close();
          }}
        />
      )}
      {dialog === "analyze" && (
        <Analyze
          rows={filtered.map(
            ({ heading, topic, topics, search, missing, films, links, ...r }) =>
              r,
          )}
          close={close}
          apply={replace}
        />
      )}
      {dialog === "filters" && (
        <Modal title="Filters & actions" close={close}>
          <label>
            Instagram collection
            <select
              value={folder}
              onChange={(e) =>
                visit(e.target.value ? "folder:" + e.target.value : "All saves")
              }
            >
              <option value="">All saves</option>
              {folders.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <label>
            Format
            <select value={kind} onChange={(e) => type(e.target.value)}>
              {["All formats", "Reel links", "Other post links"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <p>
            Instagram sometimes exports reels as /p/ links. Choose All formats
            to include them.
          </p>
          <div className="suggestions">
            <button
              onClick={() => {
                close();
                pick([]);
              }}
            >
              <CheckSquare />
              Select multiple saves
              <ChevronRight />
            </button>
            {enabled && (
              <button onClick={() => modal("analyze")}>
                <Sparkles />
                Analyze filtered captions
                <ChevronRight />
              </button>
            )}
          </div>
          <div className="actions">
            <button
              onClick={() => {
                type("All formats");
                query("");
              }}
            >
              Clear filters
            </button>
            <button className="primary" onClick={close}>
              Show {filtered.length} saves
            </button>
          </div>
        </Modal>
      )}
      {["folder", "rename"].includes(dialog) && (
        <Modal
          title={
            dialog === "rename"
              ? "Edit collection"
              : selection
                ? "Add to collection"
                : "New collection"
          }
          close={close}
        >
          <form onSubmit={saveFolder}>
            <label>
              Collection name
              <input
                required
                autoFocus
                name="collection"
                defaultValue={dialog === "rename" ? folder : ""}
                list={selection ? "folders" : undefined}
                maxLength="90"
              />
            </label>
            <datalist id="folders">
              {folders.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
            <div className="actions">
              {dialog === "rename" && (
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    if (
                      confirm(
                        "Remove this collection? Its saves stay in your library.",
                      )
                    ) {
                      change(
                        lib.items.map((r) => ({
                          ...r,
                          folders: r.folders.filter((f) => f !== folder),
                        })),
                        folders.filter((f) => f !== folder),
                      );
                      visit("All saves");
                      close();
                    }
                  }}
                >
                  Delete collection
                </button>
              )}
              <button className="primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
      {dialog === "help" && (
        <Modal title="Get your Instagram ZIP" close={close}>
          <Guide />
          <div className="actions">
            <button className="primary" onClick={() => modal("import")}>
              Import saves
            </button>
          </div>
        </Modal>
      )}
      {dialog === "settings" && (
        <Modal title="Settings" close={close}>
          {location.protocol === "https:" && (
            <GeminiConnection
              active={personal}
              change={setPersonal}
              noCredits={noCredits}
              hostedReady={service}
            />
          )}
          {enabled && <GeminiTest />}
          <h3>Library data</h3>
          <p>
            Saved on this browser and device only. Clearing browser data or
            changing the site address may make your library unavailable. Export
            a backup to move it to another device.
          </p>
          {!blank && (
            <button className="outline" onClick={() => backup(lib)}>
              <Download />
              Download backup
            </button>
          )}
          {location.protocol === "https:" && (
            <details
              onToggle={(e) => {
                if (e.currentTarget.open)
                  identity()
                    .then((d) => setDeviceId(d.id))
                    .catch(() => setDeviceId("Browser storage unavailable"));
              }}
            >
              <summary>Gemini device access</summary>
              <p>
                Public fingerprint for this browser. Only a site administrator
                can authorize a browser to use the hosted Gemini quota.
              </p>
              <code>{deviceId}</code>
            </details>
          )}
          <h3>Content analysis</h3>
          <p>
            ReelShelf checks available text for links, labeled movie titles and
            topics. Verify matches before using them. No videos are fetched
            automatically.
          </p>
          {enabled ? (
            <p>
              This browser has access to analysis. Test Gemini above, then use
              Analyze to process filtered captions or matching videos. You can
              also attach one video or screenshot inside a save.
            </p>
          ) : (
            <AIHelp />
          )}
          {!blank && (
            <div className="actions">
              <button
                className="danger"
                onClick={() => {
                  if (
                    confirm(
                      "Delete your whole local library? Download a backup first. This cannot be undone.",
                    )
                  ) {
                    write({ real: null });
                    visit("All saves");
                    close();
                  }
                }}
              >
                <Trash2 />
                Clear library
              </button>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
