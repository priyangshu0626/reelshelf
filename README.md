# ReelShelf

A browser library for your Instagram saves. Import a Saved export, keep available collection memberships and search captions, notes, creator names, web links and film titles. Try the 16 fictional sample saves first. Your first import opens a separate personal library.

## Open the website

Open the supplied **ReelShelf.html** in Chrome. The standalone file includes its scripts, demo images, icons and font. For a fresh checkout, use the build instructions below. A static deployment works on desktop and mobile.

## Download your Instagram ZIP

1. In Instagram, go to **Profile → ☰ → Accounts Center**. Some versions call this **Meta Account**. You can also try [Accounts Center in a browser](https://accountscenter.instagram.com/info_and_permissions/dyi/).
2. Open **Your information and permissions → Export your information → Create export**. Older versions may say **Download your information**.
3. Pick the Instagram profile you want and choose **Export to device**.
4. Under **Customize information**, clear all categories and select **Saved**. Include collections if listed separately. This avoids exporting messages and other unrelated information.
5. Choose **All time** and **JSON**, then **Start export**. Complete any account verification in Instagram.
6. When Instagram notifies you, return to **Export your information** and download the available ZIP before it expires.
7. In ReelShelf, choose **Import saves → Instagram export**, select the unopened ZIP, review the counts and choose **Import to library**.

If your browser automatically expands the ZIP, select both **saved_posts.json** and **saved_collections.json** under **your_instagram_activity/saved/**. Split files and HTML exports are supported. If text or collection memberships are missing, try the other format and import again. Compare the preview with Instagram. Formats change and unsupported, deleted or inaccessible items can be absent. The app does not infer folder membership when the export only gives folder names.

## Use the library

- Choose **Websites** to find matching saves and open extracted URLs in their details. **Movies & TV** includes movie-related captions and detected title suggestions. Check that an extracted link is trustworthy before following it.
- In **Ask library**, try “Which websites did I save?”, “What movies did I save?” or “Find travel reels in Italy”. Local answers use matching words and topic rules. Use fewer words if needed. English recognition works best. You can also search exact creator handles and keywords in other languages.
- **Filters** has additional topics, reel-only filtering and multi-select for bulk filing. Instagram sometimes uses /p/ for a reel. Keep **All formats** to include all post links.
- Use **Needs details** to find saves with no descriptive text. Open the original on Instagram and use **Edit details** to paste a caption or transcript. You can correct the topic and title, add notes or assign multiple folders. This changes only your local copy.
- **Import saves → Paste links** accepts one full Instagram URL per line. TXT and TSV files are also accepted through the file picker. TSV columns are URL, optional collection and optional caption. Expand shared redirect links to their permanent post or reel URL first.
- Repeat imports merge by Instagram shortcode. Existing edits are kept, blank fields can be filled, and folder memberships are combined. Removing a save on Instagram does not remove your local copy.
- Choose **Settings → Download backup** to save your personal library. Import this JSON on another browser or device. Keep backups private. A restore merges with existing records. Back up first and clear the local library before restoring if you need an exact replacement.

## What Instagram supplies

A username cannot grant access to your private saves. [Meta's Instagram API overview](https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api) describes the professional account features. ReelShelf never asks for an Instagram password, cookies or a session token. It does not automatically synchronize or fetch private videos.

An [Instagram export](https://allmysaves.com/learn/saved-posts-json-instagram) can include just a link, creator and date. Other versions include captions. It generally does not include the saved videos or their speech. Real imports use topic covers. The photo grid is illustrative sample data. See the [visual export walkthrough](https://savedthat.app/blog/export-instagram-saved-posts) for examples of Instagram's screens.

## Build and host

Use Node.js 22.9+ or 24 LTS and npm. From this directory run

```sh
npm ci
npm test
npm run build
npm start
```

Visit [ReelShelf on localhost](http://127.0.0.1:4173). For an end-to-end test with Chrome installed, run `npm run smoke` after building. Tests use synthetic records, including ZIP, HTML, collection overlaps and backup restoration. AI protocol tests use simulated responses.

For a public static website, deploy **dist/index.html** to an HTTPS static host. A repository host can run `npm ci && npm run build` and publish **dist**. The supplied Vercel configuration uses this static output. Each visitor imports and stores their own data. There is no shared account or cloud sync. Never deploy an Instagram ZIP, a backup or an API key. Keep this app on its own trusted origin.

## Optional Gemini analysis

The single-file and static editions support local text search and detection. To enable model-based analysis, run the local Node server.

1. Create a private **.env** next to package.json with `GEMINI_API_KEY=your_key_here`. Optionally set `GEMINI_MODEL` to a compatible multimodal model available in your account. The default is `gemini-3.5-flash`. See [Google's API documentation](https://ai.google.dev/gemini-api/docs). Keep the key on the server.
2. Run `npm start` and open the localhost address. Import your backup if you previously used the standalone HTML.
3. Use **Filters → Analyze filtered captions** to send entries containing captions or notes to Google in batches of 15. Review suggestions before saving. The analyzer fills empty fields. Use **Edit details** to correct them.
4. For details available only in the video, open a save, select **Edit details**, choose an MP4, MOV, WebM, JPG, PNG or WebP file you have permission to share (up to 12 MB), and select **Send to Gemini**. Review before saving. Media is transmitted for that request and is not retained in the local library.
5. **Ask Gemini** sends the question and shortened text from up to 100 saves, prioritizing keyword matches. Answers can miss items or contain mistakes. Check the linked records.

AI requests send the selected content, including creator names, notes and folder names, to Google through the local server. Charges and provider retention terms may apply. Avoid sending sensitive material. The Node server listens only on loopback. Do not expose it publicly without authentication, rate limits and appropriate privacy controls.

## Storage and limits

- IndexedDB is local to a browser profile and origin. A local file, localhost and a hosted URL can have separate libraries. Private browsing, browser cleanup, quota limits or moving the file may cause data loss. Export backups regularly.
- The ZIP reader selects saved-data filenames only. Choose a Saved-only ZIP under 256 MB with up to 64 MB of saved documents. For larger exports, extract and import the relevant files in smaller groups. Parsing runs in the browser and large imports may take a moment.
- Desktop Chrome was used for the browser tests, including a 390-pixel mobile viewport. A real Instagram account and live Gemini credentials are not required by the test suite.

## Project notes

The importer is implemented in JavaScript. [Posy](https://github.com/theacmajor/posy/tree/3247239) and [Reel Watcher](https://github.com/jakeb144/reel-watcher/tree/7ddad48) were reviewed as references for HTML collection headers, canonical IDs and older export shapes. Their services and scrapers are not dependencies. The app uses React, fflate, idb-keyval, Lucide, Manrope and esbuild. Demo imagery was generated for this project.

MIT license. See LICENSE and THIRD_PARTY_NOTICES.txt.

