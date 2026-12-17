import test from "node:test";
import assert from "node:assert/strict";
import { describe, guideKind, titleIndex } from "../src/guides.js";
import { enrich } from "../src/library.js";
import { parseJSON, reconcile, item } from "../src/import.js";
const film = {
  name: "Example",
  genres: ["Drama"],
  type: "Film",
  hook: "Two climbers race time.",
  link: "javascript:alert(1)",
};
test("Personal annotations merge by ID without changing folders, dates or notes", () => {
  const a = item("https://instagram.com/reel/AB123/", {
    folders: ["Film club"],
    notes: "Later",
    date: 1700000000,
  });
  const attachment = parseJSON({
    reelshelf: 1,
    items: [{ url: a.url, screen: [film] }],
    briefs: [{ folder: "Film club", text: "A club", terms: ["climber"] }],
  });
  const result = reconcile({ folders: a.folders, items: [a] }, attachment);
  assert.equal(result.briefs.length, 1);
  assert.deepEqual(result.items[0].folders, a.folders);
  assert.equal(result.items[0].date, a.date);
  assert.equal(result.items[0].screen[0].link, "");
  const r = enrich(result.items[0]);
  assert.match(r.search, /two climbers/);
  assert.equal(titleIndex([r, { ...r, id: "different" }])[0].saves.length, 2);
});
test("Guides keep distinct folders and avoid ambiguous names and prices", () => {
  assert.equal(guideKind("My films", []), "watch");
  assert.equal(guideKind("Recipes", []), "recipe");
  const entry = enrich(
    item("https://instagram.com/p/AB124/", {
      caption: '"Welcome to the cinema"',
    }),
  );
  assert.equal(titleIndex([entry]).length, 0);
  const food = describe(
    { ...entry, caption: "Offers 15 dishes. Meals at ₹299 near the park." },
    "dining",
  );
  assert.equal(food.facts.find(([k]) => k === "Price mentioned")[1], "₹299");
});
