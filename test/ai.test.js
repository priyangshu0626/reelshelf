import test from "node:test";
import assert from "node:assert/strict";
import { requestAI } from "../ai.js";
const records = [{ ref: 1, caption: "Movie: Arrival" }];
function mock(expected, inspect) {
  return {
    model: "test-model",
    key: "mock-only",
    send: async (url, init) => {
      assert.equal(new URL(url).host, "generativelanguage.googleapis.com");
      assert.equal(init.headers["x-goog-api-key"], "mock-only");
      inspect(JSON.parse(init.body).contents[0].parts);
      return Response.json({
        candidates: [
          { content: { parts: [{ text: JSON.stringify(expected) }] } },
        ],
      });
    },
  };
}
test("optional AI question uses only supplied text and returns references", async () => {
  const out = { answer: "Arrival [1]", refs: [1] };
  const data = await requestAI(
    { task: "ask", question: "Which films?", records },
    mock(out, (parts) => {
      assert.equal(parts.length, 1);
      assert.match(parts[0].text, /Arrival/);
    }),
  );
  assert.deepEqual(data, out);
});
test("optional media is passed inline only on single-record analysis", async () => {
  const media = { mimeType: "video/mp4", data: "AQID" };
  const out = { items: [{ ref: 1, movies: "Arrival" }] };
  const opts = mock(out, (parts) =>
    assert.deepEqual(parts[1].inlineData, media),
  );
  assert.deepEqual(
    await requestAI({ task: "analyze", records, media }, opts),
    out,
  );
  await assert.rejects(
    () => requestAI({ task: "ask", records, media }, opts),
    /Unsupported media/,
  );
  await assert.rejects(
    () =>
      requestAI(
        { task: "analyze", records: [...records, ...records], media },
        opts,
      ),
    /Unsupported media/,
  );
  await assert.rejects(
    () =>
      requestAI({ task: "analyze", records: Array(16).fill(records[0]) }, opts),
    /Invalid input size/,
  );
});
test("hosted analysis verifies the signature, time and exact request body", async () => {
  const { validDevice } = await import("../api/ai.js");
  const { generateKeyPairSync, createHash, sign } = await import("node:crypto");
  const { publicKey, privateKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
  });
  const pub = publicKey.export({ type: "spki", format: "der" });
  const id = createHash("sha256").update(pub).digest("base64");
  const body = JSON.stringify({ task: "status" });
  const at = String(Date.now());
  const sig = sign("sha256", Buffer.from(at + "." + body), {
    key: privateKey,
    dsaEncoding: "ieee-p1363",
  });
  const headers = {
    "x-shelf-public": pub.toString("base64"),
    "x-shelf-signature": sig.toString("base64"),
    "x-shelf-time": at,
  };
  assert.equal(validDevice(headers, body, id), true);
  assert.equal(validDevice(headers, body + " ", id), false);
  assert.equal(validDevice(headers, body, "wrong"), false);
  assert.equal(validDevice({}, body, id), false);
});
