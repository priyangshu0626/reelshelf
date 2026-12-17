// Dormant on normal browsing. The worker authorizes only its own tab and exact permalink.
const link = chrome.runtime.connect({ name: "player" });
link.onMessage.addListener(async (message) => {
  if (!message.start) return;
  try {
    link.postMessage(await recordReel(link));
  } catch (e) {
    link.postMessage({ error: e.message || "Unable to read this video." });
  }
});
async function recordReel(link) {
  const path = location.pathname;
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  function visible() {
    const clips = [...document.querySelectorAll("main video")]
      .map((v) => {
        const r = v.getBoundingClientRect();
        const width = Math.min(innerWidth, r.right) - Math.max(0, r.left);
        const height = Math.min(innerHeight, r.bottom) - Math.max(0, r.top);
        return { v, area: width > 100 && height > 100 ? width * height : 0 };
      })
      .sort((a, b) => b.area - a.area);
    if (!clips[0]?.area || clips[1]?.area > clips[0].area * 0.55) return null;
    return clips[0].v;
  }
  let video;
  for (let n = 0; n < 60; n++) {
    await sleep(300);
    video = visible();
    if (video?.readyState >= 2 && Number.isFinite(video.duration)) break;
  }
  if (!video || video.readyState < 2 || !Number.isFinite(video.duration))
    throw Error(
      "No clear playable reel. Check Instagram sign-in and availability.",
    );
  const duration = video.duration;
  if (duration > 190 || duration < 0.5)
    throw Error("Outside the playback range of 0.5–190 seconds.");
  video.pause();
  video.muted = true;
  video.loop = false;
  video.playbackRate = 1;
  video.currentTime = 0;
  for (let i = 0; i < 50 && (video.seeking || video.readyState < 2); i++)
    await sleep(100);
  if (video.seeking || video.currentTime > 0.35)
    throw Error("Could not rewind the reel.");
  const stream = video.captureStream();
  const track = stream.getVideoTracks()[0];
  if (!track) throw Error("Instagram blocked video capture.");
  const audio = stream.getAudioTracks()[0];
  const chunks = [];
  const recorder = new MediaRecorder(stream, {
    mimeType: "video/webm",
    videoBitsPerSecond: 345000,
    audioBitsPerSecond: 48000,
  });
  const finished = new Promise((resolve) => {
    recorder.onstop = resolve;
  });
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  let failed = false;
  recorder.onerror = () => {
    failed = true;
  };
  const src = video.currentSrc;
  const start = Date.now();
  let previous = 0,
    last = start,
    progress = -1,
    frames = false,
    sound = false;
  recorder.start(1000);
  await video.play();
  while (true) {
    await sleep(250);
    const now = Date.now(),
      pos = video.currentTime;
    if (
      location.pathname !== path ||
      video.currentSrc !== src ||
      !video.isConnected ||
      visible() !== video ||
      document.hidden ||
      failed ||
      video.playbackRate !== 1
    )
      throw Error("Playback changed or lost focus. Keep the reel tab visible.");
    if (pos > previous + 0.04) last = now;
    if (
      now - last > 14000 ||
      pos > previous + 2 ||
      now - start > (duration + 35) * 1000
    )
      throw Error("Reel stalled or skipped.");
    if (!track.muted && track.readyState === "live") frames = true;
    if (audio && !audio.muted && audio.readyState === "live") sound = true;
    if (video.ended || (previous > duration - 0.6 && pos < previous - 0.2))
      break;
    if (pos < previous - 0.3) throw Error("Reel was restarted.");
    previous = pos;
    if (Math.floor(pos / 5) !== progress) {
      progress = Math.floor(pos / 5);
      link.postMessage({
        status:
          "Playing " + Math.floor(pos) + " / " + Math.ceil(duration) + "s",
      });
    }
  }
  if (
    !frames ||
    Math.max(previous, video.currentTime) < duration - 0.65 ||
    nowSeconds() < duration - 0.8
  )
    throw Error("Incomplete video. No summary saved.");
  function nowSeconds() {
    return (Date.now() - start) / 1000;
  }
  if (recorder.state !== "inactive") recorder.stop();
  video.pause();
  await finished;
  const blob = new Blob(chunks, { type: "video/webm" });
  if (failed || blob.size < 1000 || blob.size > 12500000)
    throw Error("Recording empty or over 12 MB.");
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(Error("Could not read playback."));
    reader.readAsDataURL(blob);
  });
  return { data, sound };
}
