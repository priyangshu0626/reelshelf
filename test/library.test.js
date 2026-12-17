import test from "node:test";
import assert from "node:assert/strict";
import {
  item,
  instagram,
  parseJSON,
  parseLines,
  merge,
  readFiles,
} from "../src/import.js";
import { answer, find, enrich, websites } from "../src/library.js";
import { zipSync, strToU8 } from "fflate";
const href = "https://instagram.com/reel/A_C-a8/?igsh=123";
test("canonical URLs, no profile URLs, trackers or misleading hosts", () => {
  assert.equal(instagram(href).url, "https://www.instagram.com/reel/A_C-a8/");
  for (const s of [
    "https://fakeinstagram.com/p/test/",
    "javascript:alert(1)",
    "https://instagram.com/profile/",
    "https://instagram.com.evil.com/p/XY/",
  ])
    assert.equal(instagram(s), null);
  assert.equal(instagram("instagram.com/name/reels/abc/").id, "abc");
});
test("legacy saved entries work with translated keys and sparse records", () => {
  const { items } = parseJSON({
    saved_saved_media: [
      {
        title: "a.b",
        string_map_data: { "Enregistré le": { href, timestamp: 1718440431 } },
      },
    ],
  });
  assert.equal(items[0].date, 1718440431000);
  assert.equal(items[0].author, "a.b");
  assert.ok(enrich(items[0]).missing);
});
test("labelled nested metadata excludes owner bio and repairs mojibake", () => {
  const { items } = parseJSON({
    timestamp: 1750000000,
    label_values: [
      { href },
      { label: "Légende", value: "Un cafÃ©" },
      {
        title: "Owner",
        dict: [
          {
            dict: [
              { label: "URL", value: "https://biz.com/" },
              { label: "Username", value: "local" },
            ],
          },
        ],
      },
    ],
  });
  assert.equal(items[0].caption, "Un café");
  assert.equal(items[0].author, "local");
  assert.equal(enrich(items[0]).links.length, 0);
});
test("several collection formats preserve overlapping memberships", () => {
  const { items } = parseJSON({
    saved_saved_collections: [
      { title: "Ideas", string_list_data: [{ href }] },
      { name: "Books", posts: [href] },
      {
        label_values: [
          { label: "Name", value: "Watch" },
          {
            title: "Items",
            dict: [
              {
                dict: [
                  { label: "URL", href },
                  { label: "Caption", value: "Movie: Arrival" },
                ],
              },
            ],
          },
        ],
      },
      { string_map_data: { Name: { value: "Future" }, Post: { href } } },
    ],
  });
  assert.equal(items.length, 1);
  assert.deepEqual(items[0].folders, ["Ideas", "Books", "Watch", "Future"]);
  assert.equal(items[0].caption, "Movie: Arrival");
});
test("ZIP ignores unrelated entries and supports split exports", async () => {
  const zip = zipSync({
    "saved/saved_posts_1.json": strToU8(JSON.stringify([{ href }])),
    "saved/saved_posts_2.json": strToU8(
      JSON.stringify([{ href: "https://instagram.com/p/XYZ/" }]),
    ),
    "messages/messages.json": strToU8("invalid"),
  });
  const result = await readFiles([new File([zip], "archive.zip")]);
  assert.equal(result.items.length, 2);
  await assert.rejects(
    () => readFiles([new File(["[]"], "saved.json")]),
    /No saved/,
  );
});
test("backup round trip and repeat import protect existing user edits", () => {
  const a = item(href, {
    folders: ["Ideas"],
    notes: "Edited",
    star: true,
    date: 0,
  });
  const b = parseJSON(
    JSON.parse(
      JSON.stringify({ reelshelf: 1, items: [a], folders: ["Ideas"] }),
    ),
  );
  assert.deepEqual(b.items, [a]);
  const c = merge(b.items, parseLines(href + "\tFood\tRecipe"));
  assert.equal(c[0].notes, "Edited");
  assert.equal(c[0].caption, "Recipe");
  assert.ok(c[0].star);
  assert.deepEqual(c[0].folders, ["Ideas", "Food"]);
});
test("websites, titles, topics and queries are sourced from local fields", () => {
  const r = enrich(
    item(href, {
      caption:
        "Movie: Arrival\nSee https://example.org/a?b=2. Other tool: gizmo.ai",
    }),
  );
  assert.deepEqual(r.films, ["Arrival"]);
  assert.equal(r.links.length, 2);
  assert.deepEqual(
    websites(
      "name@example.org https://www.instagram.com/p/XX javascript:alert(1)",
    ),
    [],
  );
  assert.equal(find([r], "Which websites did I save?").length, 1);
  assert.equal(find([r], "my movies").length, 1);
  assert.equal(find([r], "travel").length, 0);
  const rows = [
    item(href, { caption: "Movie: Interstellar", author: "pixelbrief" }),
    item(href, { caption: "Travel in Italy" }),
  ].map(enrich);
  assert.match(answer(rows, "what movies did I save?").summary, /Interstellar/);
  assert.equal(find(rows, "travel Italy").length, 1);
  assert.equal(find(rows, "@pixelbrief").length, 1);
  assert.deepEqual(
    enrich(
      item(href, { caption: "Movies\n1. Inception (2010)\n2. Arrival (2016)" }),
    ).films,
    ["Inception", "Arrival"],
  );
});
test("five thousand saves import once even across duplicate batches", () => {
  const list = Array.from({ length: 5000 }, (_, i) => ({
    href: "https://instagram.com/reel/AB" + i + "/",
  }));
  const out = parseJSON(list.concat(list));
  assert.equal(out.items.length, 5000);
});
test("re-import fixes old headings and preserves edits and unrelated records", async () => {
  const { reconcile } = await import("../src/import.js");
  const old = item(href, {
    folders: ["Owner", "Custom"],
    notes: "keep",
    star: true,
  });
  const other = item("https://instagram.com/p/extra12/");
  const latest = item(href, { folders: ["Films"], date: 1750000000 });
  const fixed = reconcile(
    { items: [old, other], folders: ["Owner", "Media", "Custom"] },
    { structuredCollections: true, items: [latest], folders: ["Films"] },
  );
  assert.deepEqual(fixed.folders, ["Custom", "Films"]);
  assert.deepEqual(fixed.items[0].folders, ["Custom", "Films"]);
  assert.equal(fixed.items[0].notes, "keep");
  assert.equal(fixed.items[0].date, 1750000000000);
  assert.ok(fixed.items[0].star);
  assert.equal(fixed.items[1].id, other.id);
});
