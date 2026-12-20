import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { openDB } from "idb";
import {
  Boxes,
  ArrowUpRight,
  ClipboardList,
  History,
  Printer,
  Volume2,
  Truck,
  Check,
  Undo2,
  ArrowRight,
  WifiOff,
  Database,
  PackageOpen,
  Download,
  Plus,
  MapPin,
} from "lucide-react";
import { send, cloud, slot, recovery } from "./backup.mjs";
import CountUp from "./CountUp";
import { seed, plan, change } from "./model.mjs";
import "@fontsource-variable/manrope";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./style.css";
const db = openDB("cratecall-v2", 1, {
  upgrade: (d) => d.createObjectStore("books"),
});
const day = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
const fresh = () => ({
  route: "Indore East",
  need: 80,
  clean: 44,
  due: 36,
  start: "12:00",
  end: "15:00",
  delay: false,
});
const empty = () => ({ loans: [], shifts: [] });
const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const tabs = ["Plan", "Loans", "Shifts", "Storage"];
const icon = [Truck, ClipboardList, History, Database];
const num = (v, min = 0) => Number.isInteger(v) && v >= min && v <= 99999;
function Field({
  label,
  k,
  obj,
  set,
  type = "number",
  min = 0,
  max = 99999,
  ...extra
}) {
  return (
    <label>
      {label}
      <input
        required
        type={type}
        min={type === "number" || type === "date" ? min : undefined}
        max={type === "number" ? max : undefined}
        maxLength={60}
        value={obj[k]}
        onChange={(e) =>
          set({
            ...obj,
            [k]:
              type === "number" && e.target.value !== ""
                ? +e.target.value
                : e.target.value,
          })
        }
        {...extra}
      />
    </label>
  );
}
function Yard({ n }) {
  const layers = Math.min(5, Math.ceil(n / 6));
  return (
    <svg viewBox="0 0 320 215" aria-hidden="true" className="yard">
      <defs>
        <pattern id="dots" width="15" height="15" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="6" r="1.15" fill="#ffffff35" />
        </pattern>
      </defs>
      <rect width="320" height="215" fill="url(#dots)" />
      {[
        [90, 115, 2, "#bdeb84", "#75ae54", "#437f50"],
        [203, 140, layers, "#ffaf79", "#ff894d", "#ce592d"],
        [105, 169, 2, "#deffae", "#abde73", "#6fa550"],
      ].map(([x, y, h, top, front, side]) => (
        <g key={x} transform={"translate(" + x + " " + y + ")"}>
          {Array.from({ length: h }, (_, i) => (
            <g
              key={i}
              transform={"translate(0 " + -i * 24 + ")"}
              stroke="#123f36"
              strokeWidth="2"
              strokeLinejoin="round"
            >
              <path fill={front} d="M-56 0L0 24V52L-56 28Z" />
              <path fill={side} d="M56 0L0 24V52L56 28Z" />
              <path
                fill={top}
                fillRule="evenodd"
                d="M-60 0L0 -26L60 0L0 26Z M-45 0L0 19L45 0L0 -19Z"
              />
              <path fill="#0a382e" d="M-44 0L0 -18L44 0L0 18Z" />
              {[-1, 1].map((s) => (
                <g key={s} transform={"scale(" + s + " 1)"}>
                  <path d="M4 33L52 12M4 46L52 25" opacity=".45" />
                  {[10, 19, 28, 37, 46].map((a) => (
                    <path
                      key={a}
                      strokeWidth="4"
                      d={"M" + a + " " + (35 - a * 0.43) + "v8"}
                    />
                  ))}
                </g>
              ))}
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
function App() {
  const [tab, T] = state(
      location.pathname.endsWith("404.html")
        ? "Missing"
        : location.hash.slice(1) || "Plan",
    ),
    [demo, D] = state(() => localStorage.ccMode !== "live"),
    [book, B] = state(null),
    [f, F] = state(() =>
      demo
        ? fresh()
        : JSON.parse(localStorage.ccPlan || "null") || {
            ...fresh(),
            route: "",
            need: "",
            clean: "",
            due: "",
          },
    ),
    [draft, A] = state(null),
    [message, M] = state(""),
    [api, S] = state(null),
    [online, O] = state(navigator.onLine);
  const key = demo ? "example" : "live";
  useEffect(() => {
    let hash = () =>
        T(
          location.pathname.endsWith("404.html")
            ? "Missing"
            : location.hash.slice(1) || "Plan",
        ),
      net = () => O(navigator.onLine);
    window.onhashchange = hash;
    window.ononline = window.onoffline = net;
  }, []);
  const [busy, wait] = state(false);
  useEffect(() => {
    if (!demo) localStorage.ccPlan = JSON.stringify(f);
  }, [demo, f]);
  useEffect(() => {
    if (!demo && tab === "Storage" && !busy) sync("GET");
  }, [demo, tab, online]);
  useEffect(() => {
    let active = true;
    B(null);
    db.then((d) => d.get("books", key))
      .then((x) => {
        if (active) B(x || empty());
      })
      .catch(() => M("Enable browser storage to use CrateCall."));
    return () => {
      active = false;
    };
  }, [demo]);
  async function save(next, msg, page) {
    try {
      let d = await db,
        tx = d.transaction("books", "readwrite"),
        store = tx.objectStore("books"),
        old = await store.get(key);
      if (JSON.stringify(old || empty()) !== JSON.stringify(book)) {
        B(old || empty());
        M("Another tab updated this book. Review before retrying.");
        return;
      }
      await store.put(next, key);
      await tx.done;
      B(next);
      A(null);
      M(msg);
      if (page) location.hash = page;
    } catch {
      M("Could not save. Check available device storage.");
    }
  }
  if (!book) return <p role="status">{message || "Opening notebook…"}</p>;
  const { loans, shifts } = book,
    history = demo ? [...shifts, ...seed] : shifts;
  const hours = (minutes(f.end) - minutes(f.start)) / 60;
  const valid =
    f.route.trim() && num(f.need, 1) && num(f.clean) && num(f.due) && hours > 0;
  const shiftValid = f.route.trim() && num(f.due) && hours > 0;
  const p = plan({ ...f, hours }, history),
    gap = valid ? p.gap : 0;
  const field = (label, k, type, min) => (
    <Field {...{ label, k, type, min, obj: f, set: F }} />
  );
  function start() {
    A({
      qty: gap,
      depot: demo ? "Palda depot" : "",
      stock: demo ? 60 : "",
      reserve: demo ? 20 : "",
      deadline: day(),
    });
    M("");
  }
  const speak = () => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(
      f.route +
        ". Pickup " +
        f.end +
        ". " +
        gap +
        " crates short. " +
        (p.cold ? "Confirm count with the depot." : ""),
    );
    speechSynthesis.speak(u);
  };
  function request(e) {
    e.preventDefault();
    if (
      !draft.depot.trim() ||
      draft.qty > draft.stock - draft.reserve ||
      !valid
    )
      return;
    const loan = {
      ...draft,
      id: crypto.randomUUID().slice(0, 8),
      when: day() + " " + f.end,
      route: f.route.trim(),
      back: 0,
      events: [],
      status: "Pending",
    };
    save(
      { ...book, loans: [loan, ...loans] },
      "Slip saved. Contact the lender before recording approval.",
      "Loans",
    );
  }
  const amend = (l, action, n) =>
    save(
      {
        ...book,
        loans: loans.map((o) => (o.id === l.id ? change(o, action, n) : o)),
      },
      "Ledger updated.",
    );
  async function sync(method) {
    if (busy) return;
    wait(true);
    try {
      if (method === "GET") {
        S(await send());
        return;
      }
      if (method === "Link") {
        const token = prompt(
          "Paste the 64-character recovery key from the other device.",
        )?.trim();
        if (!token) return;
        if (!/^[0-9a-f]{64}$/.test(token)) throw Error("Invalid recovery key.");
        const snapshot = await send("GET", undefined, token);
        if (!snapshot.data) throw Error("No backup found for that key.");
        if (
          !confirm(
            "Switch to this backup? Keep your previous key to access the old backup. Choose Restore next to load the records.",
          )
        )
          return;
        localStorage.setItem(slot, token);
        S(snapshot);
        M("Connected. Select Restore to load this backup.");
        return;
      }
      const result = await send(method, {
        revision: api.revision,
        data: method === "DELETE" ? undefined : book,
      });
      S(method === "DELETE" ? result : { ...result, data: book });
      M(
        method === "DELETE"
          ? "Server copy deleted."
          : "Private snapshot saved.",
      );
    } catch (e) {
      S(null);
      M(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("content").focus();
        }}
      >
        Skip to workspace
      </a>
      <header>
        <div className="wrap nav">
          <a className="brand" href="#Plan">
            <Boxes />
            CrateCall
          </a>
          <nav>
            {tabs.map((t, i) => {
              let I = icon[i];
              return (
                <a
                  key={t}
                  href={"#" + t}
                  aria-current={tab === t ? "page" : undefined}
                  onClick={() => M("")}
                >
                  <I />
                  {t}
                </a>
              );
            })}
          </nav>
          <button
            className="mode"
            onClick={() => {
              A(null);
              localStorage.ccMode = demo ? "live" : "sample";
              F(
                demo
                  ? JSON.parse(localStorage.ccPlan || "null") || {
                      ...fresh(),
                      route: "",
                      need: "",
                      clean: "",
                      due: "",
                    }
                  : fresh(),
              );
              D(!demo);
              M("");
              location.hash = "Plan";
            }}
          >
            {demo ? "Use real data" : "Try sample"} <ArrowUpRight />
          </button>
        </div>
      </header>
      <main className="wrap" id="content" tabIndex="-1">
        <div className="heading">
          <h1>
            {{
              Plan: "Plan a pickup",
              Loans: "Loan ledger",
              Shifts: "Shift history",
              Storage: "Your notebook",
            }[tab] || "Page unavailable"}
          </h1>
          <span className="badge">
            {online ? <Check /> : <WifiOff />}
            {demo ? "Sample depot" : "My depot"} ·{" "}
            {online ? "On device" : "Offline"}
          </span>
        </div>
        {message && (
          <p className="notice" role="status">
            {message}
          </p>
        )}
        {tab === "Plan" ? (
          <>
            <div className="grid">
              <article className="panel">
                <h2>
                  <MapPin />
                  Shift details
                </h2>
                {field("Collection route", "route", "text")}
                <div className="pair">
                  {field("Planning time", "start", "time")}
                  {field("Pickup time", "end", "time")}
                </div>
                <div className="trio">
                  {field("Needed", "need", "number", 1)}
                  {field("Clean now", "clean")}
                  {field("Due back", "due")}
                </div>
                <label className="toggle">
                  <Truck />
                  Truck delayed
                  <input
                    type="checkbox"
                    checked={f.delay}
                    onChange={(e) => F({ ...f, delay: e.target.checked })}
                  />
                </label>
                {!valid && (
                  <p role="alert">
                    Enter a route, whole counts and a later pickup today.
                  </p>
                )}
              </article>
              <article className="result">
                <div className="hero">
                  <div>
                    <small>
                      {p.cold ? "Gap before returns" : "Suggested loan"}
                    </small>
                    <div
                      style={
                        gap > 999 ? { fontSize: "clamp(38px,5vw,65px)" } : {}
                      }
                      className="big"
                      aria-live="polite"
                    >
                      {valid ? (
                        matchMedia("(prefers-reduced-motion: reduce)")
                          .matches ? (
                          gap
                        ) : (
                          <CountUp key={gap} to={gap} duration={0.45} />
                        )
                      ) : (
                        "?"
                      )}
                    </div>
                    <strong>crates by {f.end}</strong>
                  </div>
                  <Yard n={gap} />
                </div>
                <div className="stats">
                  {[
                    ["Clean now", f.clean],
                    ["Expected returns", p.cold ? "?" : p.ready],
                    ["Loan range", p.lo === p.hi ? p.lo : p.lo + " to " + p.hi],
                  ].map(([title, value]) => (
                    <div key={title}>
                      <small>{title}</small>
                      <b>{valid ? value : "?"}</b>
                    </div>
                  ))}
                </div>
                <div className="actions dock">
                  <span className="mobileTotal">
                    {valid ? gap + " by " + f.end : "Check inputs"}
                  </span>
                  <button
                    className="cta"
                    onClick={start}
                    disabled={!valid || !gap}
                  >
                    {valid && !gap ? "Stock covered" : "Prepare slip"}{" "}
                    <ArrowRight />
                  </button>
                  {"speechSynthesis" in window && (
                    <button
                      className="listen"
                      disabled={!valid}
                      onClick={speak}
                      aria-label="Read forecast aloud"
                    >
                      <Volume2 />
                    </button>
                  )}
                </div>
              </article>
            </div>
            <article className="panel lower">
              {valid && (
                <p>
                  <b>
                    {f.need} needed − {f.clean} clean − {p.ready} expected ={" "}
                    {Math.abs(f.need - f.clean - p.ready)}{" "}
                    {f.need - f.clean - p.ready >= 0 ? "short" : "spare"}
                  </b>
                </p>
              )}
              <h2>
                <History />
                {p.cold
                  ? "Manual count needed"
                  : f.delay
                    ? "Delayed load excluded"
                    : "How the estimate works"}
              </h2>
              <p>
                {!valid
                  ? "Complete the shift above."
                  : p.cold
                    ? "Fewer than five matching shifts. Call the depot and confirm usable returns before borrowing."
                    : f.delay
                      ? "No promised returns count toward this pickup."
                      : !f.due
                        ? "No crates due back."
                        : "The five closest shifts had a median of " +
                          p.matches[2].ready +
                          " ready. Expected returns are capped at the number due."}{" "}
                {demo ? "Example data is synthetic." : ""}
              </p>
              {!f.delay && valid && !!f.due && (
                <div className="matches">
                  {p.matches.map((s, i) => (
                    <div key={i} className={i === 2 && !p.cold ? "mid" : ""}>
                      <small>{s.date}</small>
                      <b>{s.ready} ready</b>
                      {s.due} due · {+s.hours.toFixed(2)} h
                    </div>
                  ))}
                </div>
              )}
              <a href="#Shifts">Record actual returns →</a>
            </article>
            {draft && (
              <dialog
                ref={(el) => {
                  if (el && !el.open) el.showModal();
                }}
                onCancel={() => A(null)}
              >
                <form onSubmit={request}>
                  <h2>Borrowing slip</h2>
                  <p>
                    {f.route} · {f.end} · {gap} short
                  </p>
                  {Object.entries({
                    depot: "Lending depot",
                    qty: "Crates requested",
                    stock: "Lender clean stock",
                    reserve: "Minimum reserve",
                    deadline: "Return date",
                  }).map(([k, label]) => (
                    <Field
                      key={k}
                      {...{
                        k,
                        label,
                        obj: draft,
                        set: A,
                        type:
                          k === "depot"
                            ? "text"
                            : k === "deadline"
                              ? "date"
                              : "number",
                        min: k === "deadline" ? day() : k === "qty" ? 1 : 0,
                      }}
                    />
                  ))}
                  <p>
                    Available above reserve ·{" "}
                    {Math.max(0, draft.stock - draft.reserve)}
                  </p>
                  {p.cold && (
                    <label>
                      <input type="checkbox" required /> I confirmed the manual
                      count
                    </label>
                  )}
                  <div className="actions">
                    <button
                      disabled={
                        !draft.depot.trim() ||
                        draft.qty > draft.stock - draft.reserve
                      }
                    >
                      Save pending slip
                    </button>
                    <button
                      type="button"
                      className="light"
                      onClick={() => A(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </dialog>
            )}
          </>
        ) : tab === "Loans" ? (
          <>
            <p>
              Confirm each transfer with the lender. Record physical returns
              here.
            </p>
            {!loans.length && (
              <article className="panel">
                <PackageOpen />
                <h2>No loans yet</h2>
                <a href="#Plan">Plan a pickup →</a>
              </article>
            )}
            {loans.map((l) => (
              <article key={l.id} className="panel loan">
                <small>
                  {demo ? "SAMPLE · " : ""}SLIP {l.id} · {l.status}
                </small>
                <h2>
                  {l.qty} crates · {l.depot} → {l.route}
                </h2>
                <p>
                  Pickup {l.when} · Return by {l.deadline} · Reserve {l.reserve}{" "}
                  of {l.stock}
                </p>
                {l.status === "Approved" && (
                  <b>
                    {l.qty - l.back} outstanding{" "}
                    {l.deadline < day() ? " · Overdue" : ""}
                  </b>
                )}
                {l.events.map((e) => (
                  <p key={e.at}>
                    {new Date(e.at).toLocaleString()} · {e.n} returned
                  </p>
                ))}
                <div className="actions">
                  {l.status === "Pending" && (
                    <>
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              "Has the lender approved and handed over these crates?",
                            )
                          )
                            amend(l, "Approved");
                        }}
                      >
                        Confirm handover
                      </button>
                      <button
                        className="light"
                        onClick={() => amend(l, "Cancelled")}
                      >
                        Cancel request
                      </button>
                    </>
                  )}
                  {l.status === "Approved" && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        amend(l, "Return", +e.target.elements.qty.value);
                        e.target.reset();
                      }}
                    >
                      <label>
                        Return quantity
                        <input
                          name="qty"
                          type="number"
                          min="1"
                          max={l.qty - l.back}
                          required
                        />
                      </label>
                      <button>Log return</button>
                    </form>
                  )}
                  <button
                    className="light"
                    onClick={(e) => {
                      let target = e.currentTarget.closest("article");
                      target.classList.add("print");
                      window.print();
                      target.classList.remove("print");
                    }}
                  >
                    <Printer />
                    Print slip
                  </button>
                </div>
              </article>
            ))}
          </>
        ) : tab === "Shifts" ? (
          <>
            <article className="panel">
              <h2>Close a shift</h2>
              <p>
                Enter only crates washed and ready by pickup. Exclude borrowed
                crates.
              </p>
              <form
                className="close"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!shiftValid) return;
                  let ready = +e.target.elements.actual.value;
                  save(
                    {
                      ...book,
                      shifts: [
                        {
                          ready,
                          date: day(),
                          route: f.route.trim(),
                          due: f.due,
                          hours,
                        },
                        ...shifts,
                      ],
                    },
                    "Shift saved.",
                  );
                  e.target.reset();
                }}
              >
                {field("Route", "route", "text")}
                {field("Start", "start", "time")}
                {field("Pickup", "end", "time")}
                {field("Due", "due")}
                <label>
                  Ready returns
                  <input
                    name="actual"
                    type="number"
                    required
                    min="0"
                    max={f.due}
                  />
                </label>
                <button disabled={!shiftValid}>
                  <Plus />
                  Save
                </button>
              </form>
              {!valid && <a href="#Plan">Complete pickup details first →</a>}
            </article>
            {history.map((s, i) => (
              <div key={i} className="record">
                <strong>{s.route}</strong>
                <span>{s.date}</span>
                <span>{+s.hours.toFixed(2)} h</span>
                <span>
                  {s.ready} of {s.due} ready
                </span>
              </div>
            ))}
          </>
        ) : tab === "Storage" ? (
          <article className="panel">
            <h2>Device storage</h2>
            <p>
              Example and real records stay separate in this browser. Clearing
              site data removes local records. Export before switching devices.
              Use depot names only.
            </p>
            <button
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob([JSON.stringify(book, null, 2)], {
                    type: "application/json",
                  }),
                );
                a.download = "CrateCall-" + key + "-" + day() + ".json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 5000);
              }}
            >
              <Download />
              Export records
            </button>
            <h2>Private backup</h2>
            {demo ? (
              <p>Switch to real data to manage your backup.</p>
            ) : busy ? (
              <p role="status">Connecting…</p>
            ) : (
              <>
                <p>
                  {api
                    ? "Revision " +
                      api.revision +
                      " · " +
                      (api.data
                        ? api.data.loans.length +
                          " loans, " +
                          api.data.shifts.length +
                          " shifts"
                        : "No backup yet")
                    : "Backup unavailable"}{" "}
                  · {cloud ? "Cloud" : "Local server"}
                </p>
                <p>
                  Back up after edits. Only loans and shifts are included. Use
                  depot codes and omit personal details.
                </p>
                <div className="actions">
                  <button
                    disabled={!api}
                    onClick={() =>
                      (!api.data ||
                        confirm(
                          "Replace the server snapshot with this device’s records?",
                        )) &&
                      sync("PUT")
                    }
                  >
                    Back up now
                  </button>
                  <button
                    disabled={!api?.data}
                    onClick={() =>
                      confirm(
                        "Replace this device’s real records with the server snapshot?",
                      ) && save(api.data, "Restored.")
                    }
                  >
                    Restore
                  </button>
                  <button
                    disabled={!api?.data}
                    onClick={() =>
                      confirm("Remove the server copy?") && sync("DELETE")
                    }
                  >
                    Delete backup
                  </button>
                  <button
                    className="light"
                    onClick={() => {
                      M("");
                      sync("GET");
                    }}
                  >
                    Refresh
                  </button>
                </div>
                {cloud && (
                  <>
                    <p>
                      Anyone with your key can read, change or delete your
                      backup. Keep a private copy before clearing browser data.
                    </p>
                    <div className="actions">
                      <button
                        className="light"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(recovery());
                            M("Recovery key copied. Store it securely.");
                          } catch {
                            prompt("Copy your recovery key", recovery());
                          }
                        }}
                      >
                        Copy recovery key
                      </button>
                      <button className="light" onClick={() => sync("Link")}>
                        Use another key
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </article>
        ) : (
          <a href="#Plan">Return to dispatch</a>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
