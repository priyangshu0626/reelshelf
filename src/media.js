// Gemini accepts inline video. Larger files get bounded local sampling to fit
// the serverless request limit. No Instagram credentials or redirects are used.
const readData = (blob) =>
  new Promise((resolve, reject) => {
    const f = new FileReader();
    f.onload = () =>
      resolve({ mimeType: blob.type, data: f.result.split(",")[1] });
    f.onerror = () => reject(Error("Could not read the selected file."));
    f.readAsDataURL(blob);
  });
function until(el, event) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(false), 10000);
    const finish = (ok) => {
      clearTimeout(timer);
      el["on" + event] = null;
      el.onerror = null;
      ok
        ? resolve()
        : reject(
            Error(
              "Cannot decode this clip. Try a shorter MP4 or a screenshot.",
            ),
          );
    };
    el["on" + event] = () => finish(true);
    el.onerror = () => finish(false);
  });
}
function frame(video, width, quality) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(
    1,
    width /
      Math.max(
        video.videoWidth || video.width,
        video.videoHeight || video.height,
      ),
  );
  canvas.width = Math.max(
    1,
    Math.round((video.videoWidth || video.width) * scale),
  );
  canvas.height = Math.max(
    1,
    Math.round((video.videoHeight || video.height) * scale),
  );
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}
async function audioTrack(file) {
  const ctx = new OfflineAudioContext(1, 1, 12000);
  const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
  const count = Math.min(decoded.length, 12000 * 80);
  const pcm = new DataView(new ArrayBuffer(44 + count * 2));
  function word(n, str) {
    for (let i = 0; i < str.length; i++) pcm.setUint8(n + i, str.charCodeAt(i));
  }
  word(0, "RIFF");
  pcm.setUint32(4, 36 + 2 * count, true);
  word(8, "WAVEfmt ");
  pcm.setUint32(16, 16, true);
  pcm.setUint16(20, 1, true);
  pcm.setUint16(22, 1, true);
  pcm.setUint32(24, 12000, true);
  pcm.setUint32(28, 24000, true);
  pcm.setUint16(32, 2, true);
  pcm.setUint16(34, 16, true);
  word(36, "data");
  pcm.setUint32(40, count * 2, true);
  const samples = decoded.getChannelData(0);
  for (let i = 0; i < count; i++)
    pcm.setInt16(
      44 + 2 * i,
      Math.max(-1, Math.min(1, samples[i])) * 32767,
      true,
    );
  return readData(new Blob([pcm], { type: "audio/wav" }));
}
export async function prepareMedia(file, hosted) {
  if (file.size > 100 * 1024 * 1024) throw Error("Choose a clip under 100 MB.");
  const max = hosted ? 2850000 : 12 * 1024 * 1024;
  if (file.type.startsWith("image/")) {
    const bitmap = await createImageBitmap(file);
    const thumbnail = frame(bitmap, 320, 0.68);
    const media =
      file.size <= max
        ? await readData(file)
        : {
            mimeType: "image/jpeg",
            data: frame(bitmap, 1350, 0.75).split(",")[1],
          };
    bitmap.close();
    return { media, thumbnail, source: "Screenshot" };
  }
  if (!hosted && file.size > max)
    throw Error("The local server accepts videos up to 12 MB.");
  const v = document.createElement("video");
  v.muted = true;
  v.preload = "auto";
  v.playsInline = true;
  const url = URL.createObjectURL(file);
  try {
    const loaded = until(v, "loadeddata");
    v.src = url;
    await loaded;
    // Chrome MediaRecorder WebM files can omit duration until a seek.
    if (!Number.isFinite(v.duration) && file.type === "video/webm") {
      const durationReady = until(v, "durationchange");
      v.currentTime = 1e7;
      await durationReady;
    }
    const duration = v.duration;
    async function seek(time) {
      const ready = until(v, "seeked");
      v.currentTime = time;
      await ready;
    }
    if (isFinite(duration) && duration > 0)
      await seek(Math.min(0.75, duration * 0.15));
    const thumbnail = frame(v, 320, 0.68);
    if (file.size <= max)
      return { media: await readData(file), thumbnail, source: "Video" };
    if (!Number.isFinite(duration) || duration > 240)
      throw Error("Choose an MP4 under four minutes or trim it first.");
    const audio = await audioTrack(file).catch(() => null);
    const media = [];
    const n = Math.min(26, Math.max(4, Math.ceil(duration)));
    const budget = (3900000 - (audio?.data.length || 0)) / n;
    for (let i = 0; i < n; i++) {
      await seek(Math.max(0.001, (duration * (i + 0.35)) / n));
      let data = frame(v, 720, 0.78).split(",")[1];
      if (data.length > budget) data = frame(v, 490, 0.58).split(",")[1];
      if (data.length > budget) data = frame(v, 320, 0.42).split(",")[1];
      if (data.length <= budget) media.push({ mimeType: "image/jpeg", data });
    }
    if (!media.length) throw Error("No readable frames. Try a shorter clip.");
    const source =
      media.length + " frames" + (audio ? " + up to 80s audio" : " (no audio)");
    if (audio) media.push(audio);
    return { media, thumbnail, source };
  } finally {
    v.removeAttribute("src");
    v.load();
    URL.revokeObjectURL(url);
  }
}
