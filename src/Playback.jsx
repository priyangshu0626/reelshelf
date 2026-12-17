import { useState, useRef, useEffect } from "react";
import { Clapperboard } from "lucide-react";
import { reviewPlayback } from "./controls.jsx";

const send = (action, id) =>
  window.postMessage({ channel: "shelf-request", action, id }, location.origin);
const received = (e) =>
  e.source === window &&
  e.origin === location.origin &&
  e.data?.channel === "shelf-response";
function play(id, signal, report) {
  return new Promise((resolve, reject) => {
    function finish(error, data) {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      window.removeEventListener("message", listener);
      if (error) {
        send("stop");
        reject(Error(error));
      } else resolve(data);
    }
    function cancel() {
      finish("Paused. Completed summaries are saved.");
    }
    function listener(e) {
      if (!received(e) || e.data.id !== id) return;
      if (e.data.status) return report(e.data.status);
      finish(e.data.error, e.data);
    }
    const timer = setTimeout(
      () => finish("Playback timed out. Check the Chrome helper."),
      310000,
    );
    signal.addEventListener("abort", cancel);
    window.addEventListener("message", listener);
    send("play", id);
  });
}

export function Playback({ rows, personal, connect, save, open }) {
  const [ready, setReady] = useState(false),
    [status, report] = useState(""),
    [busy, setBusy] = useState(false),
    [expanded, expand] = useState(false),
    [limit, more] = useState(20),
    [failed, skip] = useState([]);
  const session = useRef();
  const [blocked, block] = useState(null);
  const saver = useRef(save);
  saver.current = save;
  useEffect(() => {
    const listen = (e) => {
      if (received(e) && e.data.ready) setReady(true);
    };
    window.addEventListener("message", listen);
    send("probe");
    const retry = setTimeout(() => send("probe"), 1500);
    return () => {
      clearTimeout(retry);
      window.removeEventListener("message", listen);
      session.current?.abort();
    };
  }, []);
  const reels = rows.filter((r) => r.kind === "reel");
  const done = reels.filter((r) => r.playback);
  const pending = reels.filter((r) => !r.playback && !failed.includes(r.id));
  async function run(queue) {
    if (session.current || !queue.length) return;
    const controller = (session.current = new AbortController());
    const { signal } = controller;
    block(null);
    setBusy(true);
    expand(true);
    let count = 0;
    try {
      for (const [i, r] of queue.entries()) {
        signal.throwIfAborted();
        const progress = (msg) =>
          report(i + 1 + " of " + queue.length + " · " + msg);
        progress("Opening Instagram…");
        let clip;
        try {
          clip = await play(r.id, signal, progress);
        } catch (e) {
          if (e.message.startsWith("Outside the playback range")) {
            skip((prev) => [...prev, r.id]);
            continue;
          }
          if (!signal.aborted) block(r);
          throw e;
        }
        signal.throwIfAborted();
        progress("Summarizing video with Gemini…");
        const details = await reviewPlayback(clip, r.folders);
        signal.throwIfAborted();
        await saver.current(r.id, details);
        count++;
        if (i + 1 < queue.length)
          await new Promise((resolve) => setTimeout(resolve, 2000));
      }
      report(count + " new video summaries saved.");
    } catch (e) {
      report(
        signal.aborted
          ? "Paused. Completed summaries are saved."
          : e.message + " Batch stopped. Resume when ready.",
      );
    } finally {
      send("stop");
      session.current = null;
      setBusy(false);
    }
  }
  if (!reels.length && !busy && !status) return null;
  return (
    <section className="playback">
      <div className="playhead">
        <Clapperboard />
        <strong>Video summaries</strong>
        <span>
          {done.length} of {reels.length} reels
        </span>
        <button className="outline" onClick={() => expand(!expanded)}>
          {expanded
            ? "Collapse"
            : done.length
              ? "Read summaries"
              : "How it works"}
        </button>
        {busy ? (
          <button className="primary" onClick={() => session.current.abort()}>
            Pause
          </button>
        ) : !ready ? (
          <button className="primary" onClick={() => expand(true)}>
            Set up playback
          </button>
        ) : !personal ? (
          <button className="primary" onClick={connect}>
            Connect Gemini for video
          </button>
        ) : (
          pending.length > 0 && (
            <button
              className="primary"
              data-play-count={pending.length}
              onClick={() => run(pending)}
            >
              Summarize {pending.length} reels
            </button>
          )
        )}
      </div>
      {status && <p role="status">{status}</p>}
      {blocked && !busy && (
        <p>
          <a href={blocked.url} target="_blank" rel="noreferrer">
            Check this reel
          </a>{" "}
          <button
            className="outline"
            onClick={() => {
              skip((prev) => [...prev, blocked.id]);
              block(null);
              report("");
            }}
          >
            Skip this reel
          </button>
        </p>
      )}
      {failed.length > 0 && (
        <p>
          {failed.length} skipped, including any outside 0.5–190 seconds.{" "}
          <button disabled={busy} onClick={() => skip([])}>
            Include skipped reels
          </button>
        </p>
      )}
      {ready && personal && !busy && pending.length > 0 && (
        <p>
          Starting sends each playing reel, available audio and folder names
          directly to Google Gemini. One request per reel. Charges and limits
          may apply. Keep the playback tab visible.{" "}
          <button
            className="outline"
            data-play-count="1"
            onClick={() => run(pending.slice(0, 1))}
          >
            Test one reel
          </button>
        </p>
      )}
      {expanded && (
        <>
          {!ready && (
            <div>
              <p>
                Desktop Chrome needs a helper to play Instagram videos. Your
                export contains links. Existing caption notes stay separate.
              </p>
              <ol>
                <li>
                  <a href="/ReelShelf-Playback.zip" download>
                    Download the Chrome helper
                  </a>{" "}
                  and unzip it.
                </li>
                <li>
                  Open <code>chrome://extensions</code>, enable Developer mode
                  and choose Load unpacked. Select the folder containing
                  manifest.json.
                </li>
                <li>
                  Sign into Instagram, then reload ReelShelf and connect Gemini
                  in this tab.
                </li>
              </ol>
            </div>
          )}
          <p>
            Use All saves or open a folder first. Reels play one at a time in a
            temporary tab. Completed summaries stay in this browser and are
            skipped on resume. Only reel links are included. A blocked reel
            pauses the queue.
          </p>
          {done.slice(0, limit).map((r) => (
            <div className="playentry" key={r.id}>
              <small>{r.playback}</small>
              <h3>{r.heading}</h3>
              <p>{r.summary}</p>
              <button className="outline" onClick={() => open(r)}>
                Details
              </button>{" "}
              <a target="_blank" rel="noreferrer" href={r.url}>
                Original reel ↗
              </a>
            </div>
          ))}
          {done.length > limit && (
            <button onClick={() => more(limit + 20)}>
              More video summaries
            </button>
          )}
        </>
      )}
    </section>
  );
}
