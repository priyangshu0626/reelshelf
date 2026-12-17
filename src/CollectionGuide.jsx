import { useState, useMemo } from "react";
import {
  ArrowUpRight,
  Clapperboard,
  Heart,
  ChevronRight,
  BookOpen,
  MapPin,
  Headphones,
  Utensils,
  Monitor,
  BriefcaseBusiness,
  Layers3,
  Sparkles,
} from "lucide-react";
import {
  counts,
  describe,
  screenFor,
  titleIndex,
  guideKind,
  headings,
} from "./guides.js";
import { normalize, unique } from "./library.js";
import "./guides.css";

function Profile({ p }) {
  return (
    <div className="profileNote">
      <div className="filmTag">
        {[p.type, p.year].filter(Boolean).join(" · ")}{" "}
        {p.note && <i>{p.note}</i>}
      </div>
      <h3>{p.name}</h3>
      {p.aka && <small>Listed as {p.aka}</small>}
      <div className="topicTags">
        {p.genres.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <p>{p.hook}</p>
      {p.link && (
        <a href={p.link} target="_blank" rel="noreferrer" className="credit">
          Source · {new URL(p.link).hostname.replace(/^www\./, "")}{" "}
          <ArrowUpRight />
        </a>
      )}
    </div>
  );
}
export function MovieNotes({ profiles }) {
  return (
    <div className="filmNotes">
      {profiles.map((p, i) => (
        <Profile key={i} p={p} />
      ))}
    </div>
  );
}
function Source({ row, open }) {
  return (
    <div className="entrySource">
      <button onClick={() => open(row)} title="Show the saved details">
        {row.author
          ? "@" + row.author
          : row.kind === "reel"
            ? "Saved reel"
            : "Saved post"}
        {row.date && (
          <small>
            {new Date(row.date).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </small>
        )}
        <ChevronRight />
      </button>
      <a href={row.url} target="_blank" rel="noreferrer">
        {row.kind === "reel" ? "Reel" : "Post"} <ArrowUpRight />
      </a>
    </div>
  );
}
function GuideEntry({ entry, watch, open, toggle }) {
  const { row, tags, profiles, missing, vague, facts } = entry;
  return (
    <section className="guideCard">
      <div className="entryHead">
        <div className="topicTags">
          {tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <button
          aria-label={row.star ? "Remove favorite" : "Add favorite"}
          aria-pressed={row.star}
          onClick={() => toggle(row)}
        >
          <Heart />
        </button>
      </div>
      <h3>
        <button onClick={() => open(row)}>{row.heading}</button>
      </h3>
      <p>
        {row.summary ||
          row.caption?.slice(0, 280) ||
          row.notes ||
          "The export only included the post link. Open the original to identify it."}
      </p>
      {facts.length > 0 && (
        <dl>
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {watch && profiles.length > 0 && (
        <details className="inlineNotes">
          <summary>
            {profiles.length === 1
              ? "See title details"
              : "Explore all " + profiles.length + " titles"}
          </summary>
          <MovieNotes profiles={profiles} />
        </details>
      )}
      {watch && !profiles.length && (
        <small className="followup">
          No title identified in the saved text
        </small>
      )}
      {!watch && vague && !missing && (
        <small className="followup">Limited caption · check the original</small>
      )}
      {row.links.length > 0 && (
        <div className="entryLinks">
          {row.links.slice(0, 5).map((link) => (
            <a
              href={link}
              key={link}
              title={link}
              target="_blank"
              rel="noreferrer"
            >
              {new URL(link).hostname} <ArrowUpRight />
            </a>
          ))}
        </div>
      )}
      <Source row={row} open={open} />
    </section>
  );
}
export function CollectionGuide({ folder, rows, open, toggle, sort, brief }) {
  const kind = guideKind(folder, rows),
    watch = kind === "watch";
  const Icon =
    {
      watch: Clapperboard,
      dining: MapPin,
      recipe: Utensils,
      listen: Headphones,
      tools: Monitor,
      books: BookOpen,
      career: BriefcaseBusiness,
    }[kind] || Layers3;
  const entries = useMemo(
    () =>
      rows.map((row) => ({
        row,
        ...describe(row, kind),
        profiles: watch ? screenFor(row) : [],
      })),
    [rows, kind],
  );
  const titles = useMemo(() => (watch ? titleIndex(rows) : []), [rows, watch]);
  const [page, setPage] = useState(
      watch && titles.length ? "titles" : "entries",
    ),
    [tag, setTag] = useState(""),
    [format, setFormat] = useState(""),
    [term, search] = useState(""),
    [limit, more] = useState(24);
  const unresolved = entries.filter((e) =>
    watch ? !e.profiles.length : e.vague,
  );
  const linked = entries.filter((e) => e.row.links.length);
  const saved = entries.filter((e) => e.row.star);
  const byTitle = page === "titles";
  const popular = [...titles].sort((a, b) => b.saves.length - a.saves.length);
  const groups = counts(
    byTitle
      ? titles.map((t) => t.genres)
      : (page === "limited"
          ? unresolved
          : page === "linked"
            ? linked
            : page === "saved"
              ? saved
              : entries
        ).map((e) => e.tags),
  );
  const formats = counts(titles.map((t) => [t.type]));
  const top = groups.slice(0, 5);
  const natural = (a) =>
    new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(a);
  const samples = unique(
    entries
      .filter((e) => !e.vague && e.row.title && e.row.title.length < 58)
      .map((e) => e.row.title),
  ).slice(0, 3);
  const overview = watch
    ? titles.length
      ? titles.length +
        " distinct titles across " +
        (rows.length - unresolved.length) +
        " saves. " +
        (popular[0].saves.length > 1
          ? "Most mentioned — " +
            popular
              .filter((p) => p.saves.length > 1)
              .slice(0, 3)
              .map((p) => p.name + " (" + p.saves.length + ")")
              .join(", ") +
            "."
          : "Open a title’s source to see why it was saved.")
      : "No film names found in these captions."
    : (top.length
        ? "Recurring themes include " +
          natural(
            top.slice(0, 3).map(([t, n]) => t.toLowerCase() + " (" + n + ")"),
          ) +
          ". "
        : "") +
      (samples.length
        ? "Highlights include " + natural(samples) + "."
        : "Use the original links to fill in missing details.");
  function switchPage(id) {
    setPage(id);
    setTag("");
    setFormat("");
    search("");
    more(24);
  }
  const tabs = watch
    ? [
        ["titles", "Watchlist", titles.length],
        ["entries", "By save", rows.length],
        ["limited", "No title", unresolved.length],
      ]
    : [
        ["entries", "All saves", rows.length],
        ["linked", "With links", linked.length],
        ["saved", "Favorites", saved.length],
        ["limited", "Limited text", unresolved.length],
      ];
  const pool = byTitle
    ? titles
    : page === "linked"
      ? linked
      : page === "saved"
        ? saved
        : page === "limited"
          ? unresolved
          : entries;
  const visible = pool.filter((x) => {
    if (tag && !(byTitle ? x.genres : x.tags).includes(tag)) return false;
    if (byTitle && format && x.type !== format) return false;
    if (!term) return true;
    const t = normalize(
      byTitle
        ? [x.name, x.aka, x.hook, x.type, x.year, ...x.genres].join(" ")
        : [x.row.search, ...x.tags, ...x.facts.flat()].join(" "),
    );
    return normalize(term)
      .split(" ")
      .every((w) => t.includes(w));
  });
  if (byTitle && sort === "A–Z")
    visible.sort((a, b) => a.name.localeCompare(b.name));
  const active = !!(tag || format || term);
  return (
    <div className="guideView">
      <div className={"overviewBox tone-" + kind}>
        <div className="overviewIntro">
          <div className="guideEyebrow">
            <Icon /> Collection guide
          </div>
          <h2>{headings[kind]}</h2>
          <p>{brief?.text || overview}</p>
          {brief && watch && (
            <p className="filmCoverage">
              {titles.length} titles across {rows.length - unresolved.length}{" "}
              saves · {unresolved.length} without a title
            </p>
          )}
          {brief && (
            <div className="termLinks">
              {brief.terms
                .filter((t) =>
                  byTitle
                    ? titles.some((p) =>
                        normalize(p.name).includes(normalize(t)),
                      )
                    : rows.some((r) => r.search.includes(normalize(t))),
                )
                .map((t) => (
                  <button
                    key={t}
                    aria-pressed={term === t}
                    onClick={() => {
                      switchPage(byTitle ? "titles" : "entries");
                      search(term === t ? "" : t);
                    }}
                  >
                    {t}
                  </button>
                ))}
            </div>
          )}
          {watch && (
            <small>
              From your saved text. Some films are comparisons or passing
              mentions. Uncertain matches are marked.
            </small>
          )}
        </div>
        <div className="guideBars">
          {top.map(([t, n]) => (
            <button
              key={t}
              className={tag === t ? "picked" : ""}
              onClick={() => {
                setTag(tag === t ? "" : t);
                more(24);
              }}
            >
              <span>{t}</span>
              <div>
                <i style={{ width: (100 * n) / top[0][1] + "%" }} />
              </div>
              <strong>{n}</strong>
            </button>
          ))}
        </div>
      </div>
      <div className="guideModes">
        {tabs.map(([id, t, n]) => (
          <button
            key={id}
            aria-pressed={page === id}
            disabled={!n && id !== "entries"}
            onClick={() => switchPage(id)}
          >
            {t}
            <small>{n}</small>
          </button>
        ))}
      </div>
      <div className="guideSearch">
        <input
          aria-label="Find in collection guide"
          placeholder={
            byTitle
              ? "Find a title, genre, year or story…"
              : "Find a name, place or idea…"
          }
          type="search"
          value={term}
          onChange={(e) => {
            search(e.target.value);
            more(24);
          }}
        />
        <select
          aria-label={byTitle ? "Genre" : "Theme"}
          value={tag}
          onChange={(e) => {
            setTag(e.target.value);
            more(24);
          }}
        >
          <option value="">{byTitle ? "All genres" : "All themes"}</option>
          {groups.map(([t, n]) => (
            <option key={t} value={t}>
              {t} ({n})
            </option>
          ))}
        </select>
        {byTitle && (
          <select
            aria-label="Title format"
            value={format}
            onChange={(e) => {
              setFormat(e.target.value);
              more(24);
            }}
          >
            <option value="">Films & series</option>
            {formats.map(([t, n]) => (
              <option key={t} value={t}>
                {t} ({n})
              </option>
            ))}
          </select>
        )}
        {active && <button onClick={() => switchPage(page)}>Reset</button>}
      </div>
      <div className="guideTotal">
        {visible.length} {byTitle ? "titles" : "saves"}
        {!byTitle && " · Details drawn from captions and saved notes"}
      </div>
      <div className="guideCards">
        {visible.slice(0, limit).map((x) =>
          byTitle ? (
            <section className="guideCard filmCard" key={x.name}>
              <Profile p={x} />
              {x.saves.length > 1 && (
                <div className="repeatTag">
                  <Sparkles /> In {x.saves.length} saves
                </div>
              )}
              <div className="filmSources">
                {x.saves.map((s) => (
                  <Source key={s.id} row={s} open={open} />
                ))}
              </div>
            </section>
          ) : (
            <GuideEntry key={x.row.id} entry={x} {...{ open, toggle, watch }} />
          ),
        )}
      </div>
      {!visible.length && (
        <p className="zeroGuide">
          No matches for these filters.{" "}
          <button onClick={() => switchPage("entries")}>Show all saves</button>
        </p>
      )}
      {visible.length > limit && (
        <button className="outline next" onClick={() => more(limit + 36)}>
          Show more · {visible.length - limit} remaining
        </button>
      )}
    </div>
  );
}
