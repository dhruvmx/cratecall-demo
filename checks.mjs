import test from "node:test";
import assert from "node:assert/strict";
import { plan, seed, change } from "./model.mjs";
const f = {
  route: "Indore East",
  hours: 3,
  need: 80,
  clean: 44,
  due: 36,
  delay: false,
};
test("five closest shifts, median and range", () => {
  const { gap, ready, lo, hi } = plan(f, seed);
  assert.deepEqual([gap, ready, lo, hi], [18, 18, 12, 24]);
});
test("truck delay, capped estimate, unknown route, sufficient stock", () => {
  for (const [input, result] of [
    [{ delay: true }, 36],
    [{ due: 1 }, 35],
    [{ route: "South" }, 36],
    [{ clean: 90 }, 0],
  ])
    assert.equal(plan({ ...f, ...input }, seed).gap, result);
  assert.equal(plan(f, seed.slice(0, 4)).cold, true);
});
const loan = {
  id: "test",
  route: "Demo",
  depot: "A",
  qty: 18,
  back: 0,
  when: "2026-01-01 12:00",
  deadline: "2026-01-02",
  stock: 35,
  reserve: 15,
  status: "Pending",
  events: [],
};
test("handover, partial and full returns, invalid transitions", () => {
  const partial = change(change(loan, "Approved"), "Return", 6);
  assert.equal(partial.back, 6);
  assert.equal(change(partial, "Return", 12).status, "Returned");
  for (const n of [0, -1, 1.5, 13])
    assert.throws(() => change(partial, "Return", n));
  assert.throws(() => change(change(loan, "Cancelled"), "Approved"));
});
for (const url of process.env.API ? [process.env.API] : [])
  test("private snapshot lifecycle", async () => {
    const remote = url.startsWith("https:");
    const key = () =>
      Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
    const headers = {
      "content-type": "application/json",
      ...(remote ? { "x-crate-key": key() } : { "X-CrateCall": "1" }),
    };
    const data = { shifts: seed, loans: [loan] };
    async function run(method, status, body, h = headers) {
      const r = await fetch(url, {
        method,
        headers: h,
        body: JSON.stringify(body),
      });
      assert.equal(
        r.status,
        status,
        method + " " + status + " expected; got " + r.status,
      );
      if (!remote && h === headers && r.headers.has("set-cookie"))
        headers.cookie = r.headers.get("set-cookie").split(";")[0];
      return status === 200 ? r.json() : null;
    }
    if (remote) {
      await run("GET", 401, undefined, {});
      const pre = await fetch(url, {
        method: "OPTIONS",
        headers: {
          origin: "https://dhruvmx.github.io",
          "access-control-request-method": "PUT",
          "access-control-request-headers": "content-type,x-crate-key",
        },
      });
      assert.equal(
        pre.headers.get("access-control-allow-origin"),
        "https://dhruvmx.github.io",
      );
    }
    assert.equal((await run("GET", 200)).revision, 0);
    await run("PUT", 400, {
      revision: 0,
      data: { ...data, loans: [{ ...loan, reserve: 34 }] },
    });
    await run("PUT", 200, { revision: 0, data });
    try {
      assert.deepEqual((await run("GET", 200)).data, data);
      assert.equal(
        (
          await run(
            "GET",
            200,
            undefined,
            remote ? { "x-crate-key": key() } : {},
          )
        ).data,
        null,
      );
      await run("PUT", 409, { revision: 0, data });
      await run("PUT", 200, { revision: 1, data });
      await run("PUT", 409, { revision: 1, data });
      if (remote) await run("DELETE", 409, { revision: 1 });
    } finally {
      await run("DELETE", remote ? 200 : 204, {
        revision: (await run("GET", 200)).revision,
      });
    }
    assert.equal((await run("GET", 200)).data, null);
  });
