import { createStore, get, set } from "idb-keyval";
const encode = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
let device;
export async function identity() {
  if (!device)
    device = (async () => {
      const store = createStore("reelshelf-signing", "keys");
      let pair = await get("device", store);
      if (!pair) {
        pair = await crypto.subtle.generateKey(
          { name: "ECDSA", namedCurve: "P-256" },
          false,
          ["sign", "verify"],
        );
        await set("device", pair, store);
      }
      const spki = await crypto.subtle.exportKey("spki", pair.publicKey);
      const id = encode(await crypto.subtle.digest("SHA-256", spki));
      return {
        id,
        sign: async (body) => {
          const at = Date.now().toString();
          const raw = await crypto.subtle.sign(
            { name: "ECDSA", hash: "SHA-256" },
            pair.privateKey,
            new TextEncoder().encode(at + "." + body),
          );
          return {
            "x-shelf-time": at,
            "x-shelf-public": encode(spki),
            "x-shelf-signature": encode(raw),
          };
        },
      };
    })();
  return device;
}

export async function hostedCall(input) {
  const body = JSON.stringify(input);
  const headers = await (await identity()).sign(body);
  const response = await fetch("/api/ai", {
    method: "POST",
    referrerPolicy: "same-origin",
    headers: { ...headers, "Content-Type": "application/json" },
    body,
    signal: AbortSignal.timeout(95000),
  });
  const data = await response.json().catch(() => ({
    error: "The AI service returned " + response.status + ". Please retry.",
  }));
  if (!response.ok) throw Error(data.error || "Gemini unavailable");
  return data;
}
