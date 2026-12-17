import { unzipSync, strFromU8 } from "fflate";
const unique = (a) => [...new Set(a.filter(Boolean))];
export function clean(t) {
  if (typeof t !== "string") return "";
  t = t.trim();
  if (/[\u0080-\u009fÃÂð]/.test(t) && !/[^\x00-\xff]/.test(t)) {
    try {
      return new TextDecoder("utf8", { fatal: true }).decode(
        Uint8Array.from(t, (c) => c.charCodeAt(0)),
      );
    } catch {}
  }
  return t;
}
export function instagram(raw) {
  let m = clean(raw).match(
    /^(?:https?:\/\/)?(?:(?:www|m)\.)?instagram\.com\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]{2,100})(?:[/?#]|$)/i,
  );
  if (!m) return null;
  const kind = m[1].toLowerCase().replace("reels", "reel");
  return {
    id: m[2],
    url: "https://www.instagram.com/" + kind + "/" + m[2] + "/",
    kind,
  };
}
function stamp(t) {
  if (!t) return 0;
  let n = Number(t) || Date.parse(t);
  if (n < 1e11) n *= 1000;
  return n > 0 && n < 8640000000000000 ? n : 0;
}
export function item(url, data = {}) {
  const base = instagram(url);
  if (!base) return null;
  const r = {
    ...base,
    date: stamp(data.date),
    folders: unique(
      (Array.isArray(data.folders) ? data.folders : []).map(clean),
    ),
    star: data.star === true,
  };
  for (const k of [
    "author",
    "caption",
    "notes",
    "title",
    "category",
    "summary",
    "movies",
    "sites",
    "tags",
  ])
    r[k] = clean(data[k]);
  if (
    typeof data.thumbnail === "string" &&
    data.thumbnail.length < 200000 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data.thumbnail)
  )
    r.thumbnail = data.thumbnail;
  if (typeof data.source === "string")
    r.source = clean(data.source).slice(0, 70);
  if (clean(data.playback).startsWith("Reel playback")) {
    r.playback = clean(data.playback).slice(0, 70);
    r.previousSummary = clean(data.previousSummary);
    r.previousTitle = clean(data.previousTitle);
  }
  const screen = cleanScreen(data.screen);
  if (screen.length) r.screen = screen;
  r.author = r.author.replace(/^@/, "");
  return r;
}
export function merge(old, added) {
  const all = new Map(old.map((r) => [r.id, r]));
  for (const r of added.filter(Boolean)) {
    const p = all.get(r.id);
    if (!p) {
      all.set(r.id, r);
      continue;
    }
    const v = {
      ...p,
      folders: unique([...p.folders, ...r.folders]),
      star: p.star || r.star,
    };
    for (const k of Object.keys(r)) if (!v[k] && r[k]) v[k] = r[k];
    if (r.kind === "reel") {
      v.url = r.url;
      v.kind = r.kind;
    }
    all.set(v.id, v);
  }
  return [...all.values()];
}
function flatten(rows, depth = 0) {
  if (depth > 15 || !Array.isArray(rows)) return [];
  return rows.flatMap((r) =>
    r && typeof r === "object" ? [r, ...flatten(r.dict, depth + 1)] : [],
  );
}
export function parseJSON(data, collections = false) {
  const items = [],
    folders = [];
  if (data?.reelshelf === 1 && Array.isArray(data.items))
    return {
      items: merge(
        [],
        data.items.map((d) => item(d?.url, d)),
      ),
      folders: unique((data.folders || []).map(clean)),
      backup: true,
      briefs: (Array.isArray(data.briefs) ? data.briefs : [])
        .map((b) => ({
          folder: clean(b?.folder),
          text: clean(b?.text).slice(0, 950),
          terms: unique(
            (Array.isArray(b?.terms) ? b.terms : []).map((t) =>
              clean(t).slice(0, 60),
            ),
          ).slice(0, 6),
        }))
        .filter((b) => b.text && b.folder),
    };
  function walk(o, folder = "", inCollections = collections, depth = 0) {
    if (depth > 40) return;
    if (typeof o === "string" && instagram(o)) {
      items.push(item(o, { folders: [folder] }));
      return;
    }
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) {
      for (const child of o) walk(child, folder, inCollections, depth + 1);
      return;
    }
    const rows = Array.isArray(o.label_values)
      ? o.label_values
      : Array.isArray(o.dict)
        ? o.dict
        : [];
    const legacy = Object.entries(o.string_map_data || {}).map(
      ([label, r]) => ({ ...r, label }),
    );
    const direct = [
      ...rows,
      ...legacy,
      ...(Array.isArray(o.string_list_data) ? o.string_list_data : []),
    ].filter(Boolean);
    const field = (re) => direct.find((r) => re.test(r.label))?.value;
    const links = direct.filter((r) => instagram(r.href) || instagram(r.value));
    const ownUrl = [o.url, o.href, o.permalink, o.link, o.value].find(
      instagram,
    );
    const name = clean(
      o.collection_name ||
        o.collection ||
        field(/^collection( name)?$/i) ||
        (inCollections &&
          (field(/^name$/i) ||
            o.name ||
            (!folder &&
              o.title &&
              !ownUrl &&
              (!links.length || o.string_list_data?.length) &&
              o.title !== "Saved collections" &&
              o.title) ||
            (!folder &&
              !ownUrl &&
              !links.length &&
              rows.find((r) => r?.value && !r.href)?.value))),
    );
    if (name) {
      folder = name;
      folders.push(name);
    }
    if (links.length || ownUrl) {
      const fields = flatten(rows);
      const owner =
        fields.find((r) => /^username$/i.test(r.label))?.value ||
        fields
          .find(
            (r) =>
              r.dict?.length >= 2 &&
              r.dict.some((d) => /^https?:/.test(d.value)),
          )
          ?.dict?.at(-1)?.value;
      const caption =
        field(/^caption$/i) ||
        o.caption ||
        o.description ||
        rows.find(
          (r) =>
            r?.value &&
            !r.href &&
            !instagram(r.value) &&
            r.value !== name &&
            !/^(?:name|url|username|collection)$/i.test(r.label),
        )?.value;
      const tags = flatten(rows.find((r) => /^hashtags$/i.test(r?.title))?.dict)
        .map((t) => t.value)
        .filter(Boolean)
        .join(" ");
      for (const link of links.length ? links : [{ href: ownUrl }]) {
        const url = instagram(link.href) ? link.href : link.value;
        const author = clean(
          o.username ||
            o.author ||
            owner ||
            field(/^(?:shared by|username)$/i) ||
            (legacy.length && o.title !== folder && o.title),
        );
        items.push(
          item(url, {
            author,
            caption,
            tags,
            date: link.timestamp || o.timestamp || o.saved_at,
            folders: [folder, ...(Array.isArray(o.folders) ? o.folders : [])],
          }),
        );
      }
    }
    for (const [key, value] of Object.entries(o)) {
      if (["string_map_data", "string_list_data", "media"].includes(key))
        continue;
      if (["label_values", "dict"].includes(key)) {
        for (const row of rows)
          if (row?.dict && !/^(owner|hashtags|brand partner)$/i.test(row.title))
            walk(row.dict, folder, inCollections, depth + 1);
      } else if (typeof value === "object")
        walk(
          value,
          folder,
          inCollections || /collections/i.test(key),
          depth + 1,
        );
    }
  }
  walk(data);
  return { items: merge([], items), folders: unique(folders) };
}
export function parseHTML(html, collections = false) {
  // Inert template keeps images, scripts and other resources from loading.
  const template = document.createElement("template");
  template.innerHTML = html;
  const items = [],
    folders = [];
  // Instagram nests an Owner table and a Media heading inside each collection.
  // Only a name/type pair identifies the collection in this layout.
  const labels = [
    ...template.content.querySelectorAll("td:first-child"),
  ].filter(
    (el) =>
      /^(collection )?name$/i.test(clean(el.textContent)) &&
      /^(collection )?type$/i.test(
        clean(
          el.parentElement.nextElementSibling?.firstElementChild?.textContent,
        ),
      ),
  );
  const markers = new Set(labels);
  let folder = "";
  for (const el of template.content.querySelectorAll(
    "td:first-child,h2,h3,a[href]",
  )) {
    if (el.tagName !== "A") {
      if (!collections) continue;
      const heading =
        !labels.length &&
        /^H/.test(el.tagName) &&
        !/^(saved collections|media|owner|hashtags|brand partner)$/i.test(
          clean(el.textContent),
        );
      if (markers.has(el) || heading) {
        folder = clean(
          heading ? el.textContent : el.nextElementSibling?.textContent,
        );
        if (folder) folders.push(folder);
      }
      continue;
    }
    const url = el.getAttribute("href");
    if (!instagram(url)) continue;
    const block =
      el.closest("._a6-g,article") ||
      el.closest("._a6-p,table,section") ||
      el.parentElement;
    const values = Object.create(null);
    for (const cell of block.querySelectorAll("td:first-child"))
      if (cell.nextElementSibling)
        values[clean(cell.textContent).toLowerCase()] =
          cell.nextElementSibling.textContent;
    const title = block.querySelector(
      ":scope > h2,:scope > ._a6-h",
    )?.textContent;
    // A collection footer is its update date, not the time an item was saved.
    const footer =
      block.querySelector("time,._a6-o") ||
      (block.parentElement?.nextElementSibling?.matches("._a6-o") &&
        block.parentElement.nextElementSibling);
    const date = collections
      ? 0
      : footer?.getAttribute?.("datetime") || footer?.textContent;
    items.push(
      item(url, {
        author:
          values.username || values["shared by"] || (!collections && title),
        caption: values.caption,
        date,
        folders: [folder],
      }),
    );
  }
  return { items: merge([], items), folders: unique(folders) };
}
export function parseLines(text, folder = "", caption = "", author = "") {
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    const [url, f, desc] = line.trim().split("\t");
    const r = item(url, {
      folders: [folder, f],
      date: Date.now(),
      caption: desc || caption,
      author,
    });
    if (r) rows.push(r);
  }
  return merge([], rows);
}
const savedFile =
  /(^|\/)(?:saved(?:_(?:posts?|reels?|collections?|saved_media|media|saved_collections))?|collections)(?:_\d+)?\.(?:json|html?)$/i;
export async function readFiles(files) {
  const briefs = [];
  let records = [],
    names = [],
    count = 0,
    total = 0,
    backup = false,
    structuredCollections = false;
  const limit = 64 * 1024 * 1024;
  function parse(name, text) {
    count++;
    const coll = /collection/i.test(name.split("/").pop());
    if (coll && /\.html?$/i.test(name) && />Type<\/td>/i.test(text))
      structuredCollections = true;
    const result = /\.html?$/i.test(name)
      ? parseHTML(text, coll)
      : /\.(txt|tsv)$/i.test(name)
        ? { items: parseLines(text), folders: [] }
        : parseJSON(JSON.parse(text.replace(/^\uFEFF/, "")), coll);
    for (const r of result.items) records.push(r);
    names.push(...result.folders);
    backup ||= result.backup;
    if (result.briefs) briefs.push(...result.briefs);
  }
  function check(n) {
    total += n;
    if (total > limit)
      throw Error(
        "Choose just saved_posts and saved_collections, up to 64 MB combined.",
      );
  }
  for (const file of files) {
    if (file.size > 256 * 1024 * 1024)
      throw Error(
        "This archive is over 256 MB. Unzip it first and choose the saved JSON or HTML files.",
      );
    if (/\.zip$/i.test(file.name)) {
      const zip = unzipSync(new Uint8Array(await file.arrayBuffer()), {
        filter: (entry) => {
          if (!savedFile.test(entry.name) || entry.name.includes("__MACOSX"))
            return false;
          check(entry.originalSize);
          return true;
        },
      });
      for (const [name, bytes] of Object.entries(zip))
        parse(name, strFromU8(bytes));
    } else {
      check(file.size);
      parse(file.name, await file.text());
    }
  }
  const items = merge([], records);
  if (!items.length && !names.length)
    throw Error(
      "No saved Instagram links found. Choose the Saved export ZIP, saved_posts.json or saved_posts.html.",
    );
  return {
    items,
    folders: unique([...names, ...items.flatMap((r) => r.folders)]),
    count,
    structuredCollections,
    briefs,
    backup,
  };
}

// Repair the earlier HTML parser's headings only on a matching re-import.
// Keep custom folders, notes, edits, stars and all items outside the new export.
export function reconcile(lib, result) {
  const existing = lib?.items || [],
    folders = lib?.folders || [];
  const fresh = new Set(result.items.map((r) => r.id));
  const reserved = new Set(
    ["Media", "Owner", "Hashtags", "Brand partner"].filter(
      (n) => !result.folders.includes(n),
    ),
  );
  const repair = !!(
    result.structuredCollections &&
    folders.includes("Owner") &&
    folders.includes("Media") &&
    existing.some(
      (r) => fresh.has(r.id) && !r.date && r.folders.includes("Owner"),
    )
  );
  const before = repair
    ? existing.map((r) =>
        fresh.has(r.id)
          ? { ...r, folders: r.folders.filter((f) => !reserved.has(f)) }
          : r,
      )
    : existing;
  const items = merge(before, result.items);
  const briefs = [
    ...new Map(
      [...(lib?.briefs || []), ...(result.briefs || [])].map((b) => [
        b.folder,
        b,
      ]),
    ).values(),
  ];
  return {
    items,
    ...(briefs.length ? { briefs } : {}),
    folders: unique([
      ...folders.filter((f) => !repair || !reserved.has(f)),
      ...result.folders,
      ...items.flatMap((r) => r.folders),
    ]),
  };
}

export function cleanScreen(items) {
  if (!Array.isArray(items)) return [];
  return items
    .slice(0, 120)
    .map((p) => ({
      name: clean(p?.name).slice(0, 150),
      aka: clean(p?.aka).slice(0, 150),
      hook: clean(p?.hook).slice(0, 600),
      note: clean(p?.note).slice(0, 55),
      genres: unique(
        (Array.isArray(p?.genres) ? p.genres : []).map((g) =>
          clean(g).slice(0, 40),
        ),
      ).slice(0, 5),
      year: /^[12][0-9]{3}$/.test(String(p?.year)) ? String(p.year) : "",
      type: clean(p?.type).slice(0, 25) || "Title",
      link:
        typeof p?.link === "string" &&
        URL.canParse(p.link) &&
        /^https:\/\/[a-z0-9.-]+\//i.test(p?.link)
          ? clean(p.link).slice(0, 560)
          : "",
    }))
    .filter((p) => p.name && p.hook);
}
