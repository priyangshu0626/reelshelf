# ReelShelf

[Open ReelShelf](https://reelshelf-opal.vercel.app/) to search your saved Instagram reels and posts. Each new browser starts empty. Import your Instagram export to see the folder names and memberships Instagram included. No Instagram login or password is needed.

The standalone **ReelShelf.html** works offline for imports, organization and search. Online services such as Instagram previews and Gemini require a connection. Your library is separate for each browser profile and each site address. Use **Settings → Download backup** before clearing browser storage or moving to another device.

## Video summaries in desktop Chrome (experimental)

1. Download [ReelShelf Playback](https://reelshelf-opal.vercel.app/ReelShelf-Playback.zip), unzip it and keep the folder. Its source is in `helper/`. Open `chrome://extensions`, enable Developer mode and choose **Load unpacked**. Select the folder containing manifest.json. Remove the extension on this page when finished.
2. Sign in on Instagram directly, reload the live ReelShelf site, and connect your own Gemini key. Choose **Test one reel** first. **Summarize** runs the remaining reel links in your current results. Keep Chrome awake with the temporary tab visible. Close that tab to interrupt playback. Use Pause in ReelShelf between videos.
3. **Read summaries** shows completed digests. The helper reads the playing video element in its own Instagram tab, with available audio, and relays it to the app. The site sends that clip and folder names directly to Google for analysis, one request per reel. Usage limits, charges and Google's data handling terms apply. Only process videos you can share. Clips are held in memory. Results are stored locally. Keep one active library window to avoid conflicting edits.
4. Playback is real-time. Unsupported lengths (outside 0.5–190 seconds), recordings over 12 MB, inaccessible videos, missing audio and changes to Instagram's player may limit coverage. A failed recording or API request pauses the queue. Review the link, skip it or retry. Completed videos are skipped. Post links are excluded. The helper is restricted to the production origin and Instagram reel pages. Forks need to update the production hostname in the manifest, worker and main.jsx.

## Download your Instagram ZIP

1. In Instagram, go to **Profile → ☰ → Accounts Center**. Some versions call this **Meta Account**. You can also try [Accounts Center in a browser](https://accountscenter.instagram.com/info_and_permissions/dyi/).
2. Open **Your information and permissions → Export your information → Create export**. Older versions may say **Download your information**.
3. Pick the Instagram profile you want and choose **Export to device**.
4. Under **Customize information**, clear all categories and select **Saved**. Include collections if listed separately. This avoids exporting messages and other unrelated information.
5. Choose **All time** and **HTML**, then **Start export**. Complete any account verification in Instagram.
6. When Instagram notifies you, return to **Export your information** and download the available ZIP before it expires.
7. In ReelShelf, choose **Import saves → Instagram export**, select the unopened ZIP, review the counts and choose **Import to library**.

If your browser automatically expands the ZIP, select both **saved_posts.html** and **saved_collections.html** under **your_instagram_activity/saved/**. Split files and JSON exports are supported. If text or collection memberships are missing, try the other format and import again. Compare the preview with Instagram. Formats change and unsupported, deleted or inaccessible items can be absent. The app does not infer folder membership when the export only gives folder names.

## Use the library

- Use the sidebar to open one of your own collections. **Unfiled** lists saves that have no folder membership in the export. Searching for “websites” or “movies” includes locally detected matches across folders. Check that an extracted link is trustworthy before following it.
- In **Ask library**, try “Which websites did I save?”, “What movies did I save?” or “Find travel reels in Italy”. Local answers use matching words and topic rules. Use fewer words if needed. English recognition works best. You can also search exact creator handles and keywords in other languages.
- Switch between grid and list views. Sort by newest, oldest, title, creator, collection, format, most links or favorites first. Use **Filters and actions** for reel-only filtering and multi-select for bulk filing. Instagram sometimes uses /p/ for a reel. Keep **All formats** to include all post links.
- Use **Needs details** to find saves with no descriptive text. Open the original on Instagram and use **Edit details** to paste a caption or transcript. You can correct the title, add notes or assign multiple folders. This changes only your local copy.
- **Import saves → Paste links** accepts one full Instagram URL per line. TXT and TSV files are also accepted through the file picker. TSV columns are URL, optional collection and optional caption. Expand shared redirect links to their permanent post or reel URL first.
- Repeat imports merge by Instagram shortcode. Existing edits are kept, blank fields can be filled, and folder memberships are combined. Removing a save on Instagram does not remove your local copy.
- Choose **Settings → Download backup** to save your personal library. Import this JSON on another browser or device. Keep backups private. A restore merges with existing records. Back up first and clear the local library before restoring if you need an exact replacement.

## Collection guides

Open any imported folder to see its guide. Select a bar to filter by theme. Search inside the guide or switch to the regular grid or list. The guide groups the text you already imported, including Gemini summaries when available. Its themes never create or rename an Instagram folder. Ask library searches the current folder when one is open.

- Movie collections have a watchlist, a view by save and a queue of saves without a title. Multiple recommendations can come from one reel, and each title links back to the original saves. Genre counts overlap. Names mentioned for comparison may also appear. When the caption only advertises a list, inspect the original or use tab recording.
- Other guides surface details like food locations, prices, ingredient excerpts, music credits, software names, course requirements, quoted questions and links when found. Check dates and claims with the original source. The overview and filters are based on saved text and can miss or misclassify items.
- A ReelShelf JSON backup can carry private folder notes in `briefs` and additional title details in `items[].screen`. Only import trusted backups. These stay in your local library. The website contains no personal catalog.

## What Instagram supplies

A username cannot grant access to your private saves. [Meta's Instagram API overview](https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api) describes the professional account features. ReelShelf never asks for an Instagram password, cookies or a session token. It does not automatically synchronize or fetch private videos.

An [Instagram export](https://allmysaves.com/learn/saved-posts-json-instagram) can include just a link, creator and date. Other versions include captions. It generally does not include the saved videos or their speech. Cards show text and collection information when no thumbnail is available. Open the original from the arrow on a card. Loading an embedded preview contacts Instagram and may be restricted by the creator, your session or browser settings. See the [visual export walkthrough](https://savedthat.app/blog/export-instagram-saved-posts) for examples of Instagram's screens.

## Build and host

Use Node.js 22.9+ or 24 LTS and npm. From this directory run

```sh
npm ci
npm test
npm run build
npm start
```

Visit [ReelShelf on localhost](http://127.0.0.1:4173). For an end-to-end test with Chrome installed, run `npm run smoke` after building. Tests use synthetic records, including ZIP, HTML, collection overlaps and backup restoration. Run `MOCK_SITE=1 npm run smoke` for an isolated HTTPS simulation that also checks the personal key flow, analysis, answers and reloads. These tests use synthetic credentials and simulated model responses.

For a public static website, deploy **dist/index.html** to an HTTPS static host. A repository host can run `npm ci && npm run build` and publish **dist**. The supplied Vercel configuration serves this output plus a protected AI function. Each visitor imports and stores their own data. There is no shared account or cloud sync. Never deploy an Instagram ZIP, a backup or an API key. Keep this app on its own trusted origin.

## Optional Gemini analysis

Search works without AI. A saved link alone cannot tell Gemini what was said or shown in a reel. Use one of these connection options.

- **Personal key on HTTPS** — In **Settings**, use a dedicated key from [Google AI Studio](https://aistudio.google.com/apikey) and select **Test and connect**. This sends a fictional question directly to Google using `gemini-3.1-flash-lite`. Only a successful test activates the key. The tab keeps it in memory until you disconnect, close or reload. The app excludes it from backups and never sends it to the ReelShelf backend. Use only a trusted copy of ReelShelf and protect your key from extensions and other scripts. Set usage limits and revoke unused keys.
- **Hosted on Vercel** — Import the repository into Vercel. From **Settings → Gemini device access** on your production domain, copy your browser’s public fingerprint to the project’s `REELSHELF_DEVICE` environment variable and redeploy. The original deployment has an owner-specific public fingerprint. Other deployments need their own. The browser signs requests with a non-exportable key in IndexedDB. Clearing site data also removes that key. The function uses [Vercel AI Gateway](https://vercel.com/docs/ai-gateway/pricing) with project OIDC and requires available credits and model access. The default is `google/gemini-2.5-flash-lite`. Use `REELSHELF_MODEL` to override it. Use **Settings → Test Gemini** to verify service with a sample question. Review spending limits and access before enabling it. The per-instance rate check is best effort.
- **Local server** — Create a private `.env` alongside package.json with `GEMINI_API_KEY=your_key_here`. Optionally set `GEMINI_MODEL` to a compatible model. The default is `gemini-3.5-flash`. Run `npm start` and use the local site. Keep this server on loopback.

### Analyze and ask questions

1. Filter your library or choose an existing folder. Select **Analyze → Start analysis** to process previously unanalyzed captions and notes in batches of 12. Each completed batch saves automatically. Keep the tab open. Close to stop and reopen to continue with the remaining captions.
2. **No download needed on desktop Chrome.** Open a save and choose **Analyze video**. Open the reel on Instagram in another tab. Return to ReelShelf, choose **Record a tab** and share only the Instagram tab, with tab audio for speech. Play the reel. Stop sharing to finish the clip, or recording stops after 60 seconds. The preview includes everything visible in that tab. Check for private details before choosing **Send to Gemini**, or discard the clip. Recording alone sends nothing to the model. Review the summary and choose **Save changes**. Only record content you can share.
3. To analyze video files in bulk, use the Analyze dialog to select clips named after their Instagram shortcodes. For a link ending in `/reel/ABC123/`, use `ABC123.mp4`. Only matched files go to Gemini. For one clip or screenshot open its save, choose **Edit details → Send to Gemini**, review and save.
4. Supported inputs include MP4, MOV, WebM, JPEG, PNG and WebP. On the hosted website, videos up to 2.85 MB go in full. Larger videos up to 100 MB and four minutes use up to 26 sampled frames plus up to 80 seconds of audio if decoding succeeds. Sampling can miss details. The local server accepts video up to 12 MB. A small thumbnail and analysis are saved locally, along with the source type. Original clips are excluded from backups.
5. Open **Ask library**. Enter runs local search. **Ask Gemini** sends your question and shortened records for up to 75 locally ranked matches. The model can miss items or make mistakes. Check its references. Analysis preserves your folder assignments.

Only use files you have permission to share. AI requests may include captions, creator names, dates, notes, folder names and selected media. Personal key requests go directly to Google. Hosted requests use Vercel and its provider. Usage charges and provider retention terms may apply. Avoid sending sensitive material. Imports and local search do not send your library to Gemini.

## Storage and limits

- IndexedDB is local to a browser profile and origin. A local file, localhost and a hosted URL can have separate libraries. Private browsing, browser cleanup, quota limits or moving the file may cause data loss. Export backups regularly.
- The ZIP reader selects saved-data filenames only. Choose a Saved-only ZIP under 256 MB with up to 64 MB of saved documents. For larger exports, extract and import the relevant files in smaller groups. Parsing runs in the browser and large imports may take a moment.
- Desktop Chrome was used for the browser tests, including a 390-pixel mobile viewport. A real Instagram account and live Gemini credentials are not required by the test suite.

## Project notes

The importer is implemented in JavaScript. [Posy](https://github.com/theacmajor/posy/tree/3247239) and [Reel Watcher](https://github.com/jakeb144/reel-watcher/tree/7ddad48) were reviewed as references for HTML collection headers, canonical IDs and older export shapes. Their services and scrapers are not dependencies. The app uses React, fflate, idb-keyval, Lucide, Manrope and esbuild.

MIT license. See LICENSE and THIRD_PARTY_NOTICES.txt.

