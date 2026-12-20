export const cloud = location.hostname === "dhruvmx.github.io";
const endpoint = cloud
  ? "https://jwyhtslholqqzmiazdez.supabase.co/functions/v1/notebook"
  : "./api/book";
export const slot = "cratecall-key-v1";
export function recovery() {
  let value = localStorage.getItem(slot);
  if (!value) {
    value = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    localStorage.setItem(slot, value);
  }
  return value;
}
export async function send(
  method = "GET",
  payload,
  token = cloud ? recovery() : null,
) {
  const res = await fetch(endpoint, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cloud ? { "x-crate-key": token } : { "X-CrateCall": "1" }),
    },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(18000),
  });
  if (!res.ok)
    throw Error(
      res.status === 409
        ? "The backup changed. Refresh and review before replacing it."
        : res.status === 413 || res.status === 400
          ? "Check record sizes and quantities. Export a device copy."
          : "Backup unavailable. Check your connection and retry.",
    );
  return method === "DELETE" ? { revision: 0, data: null } : res.json();
}
