import express from "express";
import { rateLimit } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { z } from "zod";
const app = express(),
  db = new DatabaseSync(process.env.DB_FILE || "cratecall.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS notebooks(id TEXT PRIMARY KEY, data TEXT NOT NULL, revision INTEGER NOT NULL)",
);
const name = z.string().trim().min(1).max(80),
  count = z.number().int().min(0).max(99999);
const data = z.object({
  shifts: z
    .array(
      z
        .object({
          route: name,
          date: name,
          due: count,
          ready: count,
          hours: z.number().min(0).max(24),
        })
        .refine((s) => s.ready <= s.due),
    )
    .max(3000),
  loans: z
    .array(
      z
        .object({
          id: name,
          route: name,
          depot: name,
          qty: count.positive(),
          back: count,
          when: name,
          deadline: name,
          stock: count,
          reserve: count,
          status: z.enum(["Pending", "Approved", "Cancelled", "Returned"]),
          events: z.array(z.object({ at: name, n: count.positive() })),
        })
        .refine(
          (l) =>
            l.back <= l.qty &&
            l.qty <= l.stock - l.reserve &&
            l.events.reduce((n, r) => n + r.n, 0) === l.back,
        ),
    )
    .max(3000),
});
app.disable("x-powered-by");
app.use(
  "/api",
  rateLimit({ windowMs: 60000, limit: 90 }),
  express.json({ limit: "1mb" }),
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      req.method !== "GET" &&
      (!req.is("application/json") || req.get("X-CrateCall") !== "1")
    )
      return res.sendStatus(403);
    let id = req.headers.cookie?.match(
      /(?:^|; *)cc=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    if (!id) {
      id = randomBytes(32).toString("hex");
      res.cookie("cc", id, {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        maxAge: 31536000000,
      });
    }
    req.key = id;
    next();
  },
);
app.get("/api/book", (req, res) => {
  const row = db
    .prepare("SELECT data,revision FROM notebooks WHERE id=?")
    .get(req.key);
  res.json({
    revision: row?.revision || 0,
    data: row ? JSON.parse(row.data) : null,
  });
});
app.put("/api/book", (req, res) => {
  const parsed = z
    .object({ revision: z.number().int().nonnegative(), data })
    .safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Invalid notebook" });
  const { revision, data: book } = parsed.data;
  const record = JSON.stringify(book);
  const result =
    revision === 0
      ? db
          .prepare("INSERT OR IGNORE INTO notebooks VALUES(?,?,1)")
          .run(req.key, record)
      : db
          .prepare(
            "UPDATE notebooks SET data=?,revision=revision+1 WHERE id=? AND revision=?",
          )
          .run(record, req.key, revision);
  if (!result.changes) return res.sendStatus(409);
  res.json({ revision: revision + 1 });
});
app.delete("/api/book", (req, res) => {
  db.prepare("DELETE FROM notebooks WHERE id=?").run(req.key);
  res.clearCookie("cc");
  res.sendStatus(204);
});
app.use(express.static("dist"));
app.use((err, req, res, next) => res.sendStatus(err.status || 500));
app.listen(Number(process.env.PORT || 4545), process.env.HOST || "127.0.0.1");
