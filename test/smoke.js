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
  await page.goto(
    process.env.APP_URL || pathToFileURL(resolve("dist/index.html")).href,
  );
  await page.waitForSelector("article");
  await page.evaluate(() => document.fonts.ready);
  const shot = async (name) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
  };
  await shot("desktop");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(310);
  await shot("mobile");
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390);
  await click("Ask library");
  await click("What movies did I save?");
  await page.getByText(/Titles found include Interstellar/).waitFor();
  await click("Close");
  await page.setViewportSize({ width: 1280, height: 800 });
  await click("Websites");
  assert.ok((await page.locator("article").count()) >= 3);
  await click("All");
  await click("List view");
  await click("Grid view");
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
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "saved.zip",
      mimeType: "application/zip",
      buffer: Buffer.from(zipSync(f)),
    });
  await click("Import to library");
  await page.waitForSelector("article");
  assert.equal(await page.locator("article").count(), 2);
  await page.getByText("My films", { exact: true }).click();
  assert.equal(await page.locator("article").count(), 1);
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
  await page.getByText("Demo library", { exact: true }).first().waitFor();
  await click("Import saves");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "backup.json",
      mimeType: "application/json",
      buffer,
    });
  await click("Import to library");
  assert.equal(await page.locator("article").count(), 3);
  await click("Import saves");
  const sampleHtml =
    '<table><tr><td>Name</td><td>Weekend food</td></tr><tr><td>Type</td><td>Private</td></tr></table><article><div>URL<div><a href="https://instagram.com/reel/Food123/">post</a></div></div><table><tr><td>Caption</td><td>Pasta recipe</td></tr><tr><td>Username</td><td>cook</td></tr></table></article>';
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "saved_collections.html",
      mimeType: "text/html",
      buffer: Buffer.from(sampleHtml),
    });
  await click("Import to library");
  await page.getByText("Weekend food", { exact: true }).click();
  await click("Open Pasta recipe");
  await page.getByText(/@cook/).last().waitFor();
  await click("Close");
  assert.deepEqual(errors, []);
  console.log("Smoke checks passed");
} finally {
  await browser.close();
}
