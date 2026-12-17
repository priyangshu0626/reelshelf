import { useEffect, useRef, useState } from "react";
import { MonitorPlay, Square, X } from "lucide-react";

export function TabClip({ url, onClip, busy, onRecording }) {
  const [stage, setStage] = useState("ready");
  const [preview, setPreview] = useState("");
  const [notice, setNotice] = useState("");
  const [remaining, setRemaining] = useState(60);
  const session = useRef(null);
  const live = useRef(false);
  useEffect(() => {
    live.current = true;
    const release = () => session.current?.cancel();
    window.addEventListener("pagehide", release);
    return () => {
      live.current = false;
      release();
      window.removeEventListener("pagehide", release);
    };
  }, []);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  if (!navigator.mediaDevices?.getDisplayMedia || !window.MediaRecorder)
    return null;
  function reset() {
    setPreview("");
    onClip(null);
    setNotice("");
    setStage("ready");
  }
  async function record() {
    if (session.current || busy) return;
    setNotice("");
    setStage("picker");
    onRecording(true);
    let stream,
      recorder,
      timer,
      timeout,
      ended = false;
    const chunks = [];
    const release = () => {
      clearInterval(timer);
      clearTimeout(timeout);
      stream?.getTracks().forEach((t) => t.stop());
    };
    const finish = (message = "") => {
      if (ended) return;
      ended = true;
      release();
      session.current = null;
      if (!live.current) return;
      onRecording(false);
      setStage("ready");
      setNotice(message);
    };
    const stop = () => {
      if (recorder?.state === "recording") recorder.stop();
      release();
    };
    session.current = {
      stop,
      cancel() {
        stop();
        finish();
      },
    };
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: "browser",
          width: { ideal: 1280, max: 1440 },
          frameRate: { ideal: 12, max: 15 },
        },
        audio: true,
        selfBrowserSurface: "exclude",
        monitorTypeSurfaces: "exclude",
        surfaceSwitching: "exclude",
        systemAudio: "exclude",
      });
      if (!live.current || ended) {
        release();
        return;
      }
      const track = stream.getVideoTracks()[0];
      if (track?.getSettings().displaySurface !== "browser") {
        finish(
          "Only a single browser tab can be recorded. Choose the Instagram tab.",
        );
        return;
      }
      const hasAudio = stream.getAudioTracks().length > 0;
      const mimeType = ["video/webm;codecs=vp8,opus", "video/webm"].find((t) =>
        MediaRecorder.isTypeSupported(t),
      );
      if (!mimeType) {
        finish("Use desktop Chrome for tab recording.");
        return;
      }
      recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 280000,
        audioBitsPerSecond: 40000,
      });
      recorder.ondataavailable = (e) => {
        if (!ended && e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () =>
        finish("Chrome could not record this tab. Try again.");
      recorder.onstop = () => {
        if (ended || !live.current) return;
        if (!chunks.length) {
          finish("No playback captured. Please try again.");
          return;
        }
        const file = new File(chunks, "reel-tab.webm", { type: "video/webm" });
        finish(
          hasAudio
            ? "Review the recording, including tab audio, before sending."
            : "Video only. Share tab audio to include speech.",
        );
        setStage("review");
        setPreview(URL.createObjectURL(file));
        onClip(file);
      };
      track.addEventListener("ended", stop, { once: true });
      recorder.start(1000);
      setRemaining(60);
      setStage("recording");
      const end = Date.now() + 60000;
      timer = setInterval(
        () => setRemaining(Math.max(0, Math.ceil((end - Date.now()) / 1000))),
        500,
      );
      timeout = setTimeout(stop, 60000);
    } catch (e) {
      finish(
        e.name === "NotAllowedError"
          ? "Sharing cancelled or unavailable."
          : "Could not start tab recording. Try desktop Chrome.",
      );
    }
  }
  return (
    <div className="tabClip">
      <b>Analyze without downloading</b>
      {stage === "ready" && (
        <>
          <p>
            <a href={url} target="_blank" rel="noreferrer">
              Open this reel on Instagram ↗
            </a>
            , then return here and choose its Chrome tab. Play the reel and stop
            sharing when it ends.
          </p>
          <p className="muted">
            Records the whole selected tab for up to 60 seconds, including
            visible comments and optional tab audio. Review before sending. No
            microphone.
          </p>
          <button
            className="outline"
            type="button"
            disabled={busy}
            onClick={record}
          >
            <MonitorPlay /> Record a tab
          </button>
        </>
      )}
      {stage === "picker" && <p>Choose only the tab playing the reel.</p>}
      {stage === "recording" && (
        <>
          <p role="status">Recording tab · {remaining}s left</p>
          <button
            className="outline"
            type="button"
            onClick={() => session.current?.stop()}
          >
            <Square /> Stop recording
          </button>
        </>
      )}
      {preview && (
        <video
          className="clipReview"
          controls
          playsInline
          src={preview}
          aria-label="Review recorded tab"
        />
      )}
      {notice && <p role="status">{notice}</p>}
      {preview && (
        <button type="button" disabled={busy} onClick={reset}>
          <X /> Discard recording
        </button>
      )}
    </div>
  );
}
