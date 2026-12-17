import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { requestAI } from "./ai.js";
const port = Number(process.env.PORT || 4173);
const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
const page = await readFile("dist/index.html");
createServer(async (req, res) => {
  const host = req.headers.host;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const respond = (code, obj) => {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify(obj));
  };
  if (!["127.0.0.1:" + port, "localhost:" + port].includes(host))
    return respond(403, {});
  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(page);
  }
  if (req.url === "/api/status") return respond(200, { ai: !!key });
  if (req.url !== "/api/ai" || req.method !== "POST" || !key)
    return respond(404, {});
  if (
    req.headers.origin !== "http://" + host ||
    req.headers["content-type"] !== "application/json"
  )
    return respond(403, {});
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 18000000) return respond(413, { error: "File too large" });
      chunks.push(chunk);
    }
    respond(
      200,
      await requestAI(JSON.parse(Buffer.concat(chunks)), { key, model }),
    );
  } catch (e) {
    respond(400, {
      error: e.message.startsWith("Gemini returned")
        ? e.message
        : "Could not analyze this input. Try again with a smaller file or shorter text.",
    });
  }
}).listen(port, "127.0.0.1", () =>
  console.log("ReelShelf running at http://127.0.0.1:" + port),
);
