let remaining = 0;
window.addEventListener(
  "click",
  (event) => {
    if (!event.isTrusted || port) return;
    const button = event.target.closest?.("button[data-play-count]");
    if (button) remaining = Number(button.dataset.playCount);
  },
  true,
);
let port, beat;
function stop() {
  clearInterval(beat);
  port?.disconnect();
  port = null;
}
window.addEventListener("pagehide", stop);
window.addEventListener("message", (e) => {
  if (
    e.source !== window ||
    e.origin !== location.origin ||
    e.data?.channel !== "shelf-request"
  )
    return;
  const { action, id } = e.data;
  if (action === "probe") return reply({ ready: true });
  if (action === "stop") {
    remaining = 0;
    return stop();
  }
  if (action !== "play" || port || !/^[-\w]{2,100}$/.test(id)) return;
  if (!Number.isSafeInteger(remaining) || remaining <= 0)
    return reply({ id, error: "Click the playback button again." });
  remaining--;
  const link = (port = chrome.runtime.connect({ name: "library" }));
  link.onDisconnect.addListener(() => {
    if (port === link) {
      stop();
      reply({ id, error: "Helper disconnected. Reload ReelShelf." });
    }
  });
  link.onMessage.addListener((data) => {
    if (port !== link) return;
    if (!data.status) stop();
    reply(data);
  });
  link.postMessage({ id });
  beat = setInterval(() => link.postMessage({ beat: true }), 15000);
});
function reply(data) {
  window.postMessage({ ...data, channel: "shelf-response" }, location.origin);
}
