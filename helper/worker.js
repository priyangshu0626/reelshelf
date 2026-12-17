let job;
chrome.runtime.onConnect.addListener((port) => {
  const { url, tab, frameId } = port.sender;
  if (!tab || frameId !== 0) return;
  if (
    port.name === "library" &&
    url.startsWith("https://reelshelf-opal.vercel.app/")
  ) {
    let closed = false;
    port.onDisconnect.addListener(() => {
      closed = true;
      if (job?.port === port) job.finish();
    });
    port.onMessage.addListener(async ({ id, beat }) => {
      if (beat || !/^[-\w]{2,100}$/.test(id)) return;
      if (job)
        return port.postMessage({ id, error: "A reel is already playing." });
      const target = "https://www.instagram.com/reel/" + id + "/";
      const entry = (job = {
        port,
        target,
        id,
        finish(result) {
          if (job !== entry) return;
          job = null;
          clearTimeout(entry.timer);
          if (entry.tab) chrome.tabs.remove(entry.tab).catch(() => {});
          if (!closed && result) port.postMessage({ ...result, id });
        },
      });
      entry.timer = setTimeout(
        () =>
          entry.finish({
            error:
              "Instagram did not open the requested reel. Check sign-in or availability.",
          }),
        35000,
      );
      try {
        const t = await chrome.tabs.create({
          url: "about:blank",
          active: true,
          windowId: tab.windowId,
        });
        if (job !== entry) return chrome.tabs.remove(t.id);
        entry.tab = t.id;
        await chrome.tabs.update(t.id, { muted: true, url: target });
      } catch {
        entry.finish({ error: "Could not open the playback tab." });
      }
    });
  }
  if (
    port.name === "player" &&
    job &&
    job.tab === tab.id &&
    new URL(url).origin + new URL(url).pathname === job.target &&
    !job.started
  ) {
    const entry = job;
    entry.started = true;
    clearTimeout(entry.timer);
    entry.timer = setTimeout(
      () => entry.finish({ error: "Playback timed out." }),
      260000,
    );
    port.onDisconnect.addListener(() =>
      entry.finish({
        error: "Playback interrupted. Check Instagram before resuming.",
      }),
    );
    port.onMessage.addListener((data) => {
      if (job !== entry) return;
      if (data.status)
        entry.port.postMessage({ status: data.status, id: entry.id });
      else entry.finish(data);
    });
    port.postMessage({ start: true });
  }
});
chrome.tabs.onRemoved.addListener((id) => {
  if (job?.tab === id) job.finish({ error: "Playback tab closed." });
});
