import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { zipSync, strToU8 } from "fflate";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 972 },
  });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  page.on("console", (m) => console.log(m.text().slice(0, 200)));
  if (process.env.MOCK_SITE) {
    await page.route("https://test.invalid/", (route) =>
      route.fulfill({ path: "dist/index.html", contentType: "text/html" }),
    );
    await page.route("https://test.invalid/api/ai", (route) =>
      route.fulfill({ status: 403, json: { error: "Test visitor" } }),
    );
  }
  await page.goto(
    process.env.MOCK_SITE
      ? "https://test.invalid/"
      : process.env.APP_URL || pathToFileURL(resolve("dist/index.html")).href,
  );
  await page.waitForSelector(".welcome");
  await page.evaluate(() => document.fonts.ready);
  const shot = async (name) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
  };
  await shot("desktop");
  assert.equal(await page.locator("article").count(), 0);
  assert.equal(
    await page.getByText(/demo library|sample saves|movies & tv/i).count(),
    0,
  );
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(310);
  await shot("mobile");
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390);
  assert.equal(await page.locator("article").count(), 0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await click("Import saves");
  await shot("import");
  const reel = "https://www.instagram.com/reel/ABCD123/";
  const f = {
    "your_instagram_activity/saved/saved_posts.json": strToU8(
      JSON.stringify([
        {
          timestamp: 1750000000,
          label_values: [
            { label: "URL", href: reel },
            {
              label: "Caption",
              value: "Movie: Inception\nMore at example.com",
            },
            {
              title: "Owner",
              dict: [{ dict: [{ label: "Username", value: "test.movies" }] }],
            },
          ],
        },
        {
          string_map_data: {
            "Saved on": { href: "https://instagram.com/p/ZYX987/" },
          },
        },
      ]),
    ),
    "your_instagram_activity/saved/saved_collections.json": strToU8(
      JSON.stringify([
        {
          label_values: [
            { label: "Name", value: "My films" },
            {
              title: "Posts",
              dict: [{ dict: [{ label: "URL", href: reel }] }],
            },
          ],
        },
      ]),
    ),
    "messages/inbox/private.json": strToU8("this should never be read"),
  };
  await page.locator("input[type=file]").setInputFiles({
    name: "saved.zip",
    mimeType: "application/zip",
    buffer: Buffer.from(zipSync(f)),
  });
  await click("Import to library");
  await page.waitForSelector("article");
  assert.equal(await page.locator("article").count(), 2);
  await page.locator("aside").getByText("My films", { exact: true }).click();
  assert.equal(await page.locator("article").count(), 1);
  await click("Ask library");
  await click("What movies did I save?");
  await page.getByText(/Titles found include Inception/).waitFor();
  await click("Close");
  await click("Open Inception");
  await page.getByRole("link", { name: "https://example.com/" }).waitFor();
  await click("Edit details");
  await page.getByLabel("Notes", { exact: true }).fill("family watch night");
  await click("Save changes");
  await click("Add favorite");
  await page.waitForTimeout(200);
  await page.reload();
  await page
    .getByPlaceholder("Search saves, creators, websites…")
    .fill("family");
  await page.getByLabel("Remove favorite").waitFor();
  await shot("real");
  assert.equal(await page.locator("article").count(), 1);
  await click("Import saves");
  await click("Paste links");
  await page
    .getByLabel("Instagram links")
    .fill("https://instagram.com/reel/AnotherPost123/");
  await page
    .getByLabel("Caption or transcript")
    .fill("Visit test.dev for free design tools");
  await click("Review links");
  await click("Import to library");
  assert.equal(await page.locator("article").count(), 3);
  await click("Filters and actions");
  await click("Select multiple saves");
  await click("Select all");
  await click("Add 3 to collection");
  await page.getByLabel("Collection name").fill("Testing");
  await click("Save");
  assert.equal(await page.locator("article").count(), 3);
  const download = page.waitForEvent("download");
  await click("Settings");
  await click("Download backup");
  const path = await (await download).path();
  const { readFile } = await import("node:fs/promises");
  const buffer = await readFile(path);
  assert.equal(JSON.parse(buffer).items.length, 3);
  page.once("dialog", (d) => d.accept());
  await click("Clear library");
  await page.getByText("Your library is empty").waitFor();
  await click("Import saves");
  await page.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer,
  });
  await click("Import to library");
  assert.equal(await page.locator("article").count(), 3);
  await click("Import saves");
  const sampleHtml =
    '<table><tr><td>Name</td><td>Weekend food</td></tr><tr><td>Type</td><td>Private</td></tr></table><h2>Owner</h2><table><tr><td>Name</td><td>My handle</td></tr></table><h3>Media</h3><article><div>URL<div><a href="https://instagram.com/reel/Food123/">post</a></div></div><table><tr><td>Caption</td><td>Pasta recipe</td></tr><tr><td>Username</td><td>cook</td></tr></table></article>';
  await page.locator("input[type=file]").setInputFiles([
    {
      name: "saved_posts.html",
      mimeType: "text/html",
      buffer: Buffer.from(
        '<section><div><div class="_a6-g"><a href="https://instagram.com/reel/Food123/">Link</a></div></div><div class="_a6-o">Feb 10, 2020 10:00 am</div></section>',
      ),
    },
    {
      name: "saved_collections.html",
      mimeType: "text/html",
      buffer: Buffer.from(sampleHtml),
    },
  ]);
  await click("Import to library");
  assert.equal(
    await page
      .locator("aside")
      .getByText(/^(Media|Owner|My handle)$/)
      .count(),
    0,
  );
  await page.getByLabel("Sort by").selectOption("Oldest");
  assert.match(
    await page.locator("article").first().innerText(),
    /Feb 10, 2020/,
  );
  await page.getByLabel("Sort by").selectOption("Newest");
  assert.doesNotMatch(
    await page.locator("article").first().innerText(),
    /Feb 10, 2020/,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390);
  await page.waitForTimeout(310);
  await shot("mobile-library");
  if (page.url().startsWith("https://")) {
    assert.ok(
      await page
        .locator(".tools .analyze")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page
    .locator("aside")
    .getByText("Weekend food", { exact: true })
    .click();
  await click("Open Pasta recipe");
  await page.getByText(/@cook/).last().waitFor();
  await click("Close");
  if (page.url().startsWith("https://")) {
    // Synthetic key and responses stay in this test browser.
    const called = [];
    await page.route(
      "https://generativelanguage.googleapis.com/**",
      async (route) => {
        const req = route.request();
        assert.equal(req.headers()["x-goog-api-key"], "test-only-placeholder");
        const parts = req.postDataJSON().contents[0].parts;
        called.push(parts);
        const result = parts[0].text.includes("Review each saved")
          ? {
              items: [
                { ref: 1, title: "Pasta recipe", summary: "How to make pasta" },
              ],
            }
          : { answer: "example.org [1]", refs: [1] };
        await route.fulfill({
          json: {
            candidates: [
              { content: { parts: [{ text: JSON.stringify(result) }] } },
            ],
          },
        });
      },
    );
    await click("Settings");
    await page.getByLabel("Gemini API key").fill("test-only-placeholder");
    await click("Test and connect");
    await page.getByText(/Gemini connected/).waitFor();
    assert.equal(called.length, 1);
    assert.doesNotMatch(JSON.stringify(called[0]), /Weekend food|Pasta recipe/);
    await click("Close");
    await click("Analyze");
    await click("Start analysis");
    await click("Done");
    if (process.env.TEST_CLIP) {
      await click("Analyze");
      const clip = await readFile(process.env.TEST_CLIP);
      await page.locator("dialog input[type=file]").setInputFiles({
        name: "Food123.mp4",
        mimeType: "video/mp4",
        buffer: clip,
      });
      await click("Start analysis");
      await click("Done");
      assert.equal(called.at(-1)[1].inlineData.mimeType, "video/mp4");
      assert.equal(called.at(-1)[1].inlineData.data, clip.toString("base64"));
    }
    await click("Ask library");
    await page
      .getByPlaceholder("Which websites did I save?")
      .fill("Pasta recipe");
    await click("Ask Gemini");
    await page.getByText("example.org [1]").waitFor();
    assert.match(JSON.stringify(called.at(-1)), /How to make pasta/);
    await click("Close");
    await page.reload();
    await page.getByText("Connect Gemini", { exact: true }).waitFor();
    await click("Settings");
    assert.equal(await page.getByLabel("Gemini API key").inputValue(), "");
    const saved = page.waitForEvent("download");
    await click("Download backup");
    const json = await readFile(await (await saved).path(), "utf8");
    assert.doesNotMatch(json, /test-only-placeholder/);
    const row = JSON.parse(json).items.find((r) => r.id === "Food123");
    if (process.env.TEST_CLIP) {
      assert.equal(row.source, "Video");
      assert.match(row.thumbnail, /^data:image\/jpeg;base64,/);
    }
    assert.equal(row.summary, "How to make pasta");
    assert.deepEqual(row.folders, ["Weekend food"]);
  }
  assert.deepEqual(errors, []);
  console.log("Smoke checks passed");
} finally {
  await browser.close();
}
