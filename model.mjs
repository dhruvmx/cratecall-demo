export const seed = [12, 16, 18, 23, 24, 9, 40, 32, 8, 14].map((ready, i) => ({
  route: "Indore East",
  due: [35, 34, 36, 38, 37, 22, 55, 51, 16, 42][i],
  hours: [3, 3, 3, 3, 3, 2, 4, 3, 3, 2][i],
  ready,
  date: "Example " + (i + 1),
}));
export function plan(f, history) {
  const rank = (s) => ((s.due - f.due) / 10) ** 2 + (s.hours - f.hours) ** 2;
  const matches = history
    .filter(
      (s) => s.route.trim().toLowerCase() === f.route.trim().toLowerCase(),
    )
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 5)
    .sort((a, b) => a.ready - b.ready);
  const cold = matches.length < 5 && !f.delay && f.due > 0;
  const estimate = (i) =>
    cold || f.delay ? 0 : Math.min(f.due, matches[i]?.ready || 0);
  const gap = (i) => Math.max(0, f.need - f.clean - estimate(i));
  return {
    matches,
    cold,
    ready: estimate(2),
    gap: gap(2),
    lo: gap(4),
    hi: gap(0),
  };
}
export function change(loan, action, n = 0) {
  if (loan.status === "Pending" && ["Approved", "Cancelled"].includes(action))
    return { ...loan, status: action };
  if (
    loan.status === "Approved" &&
    Number.isInteger(n) &&
    n > 0 &&
    n <= loan.qty - loan.back &&
    action === "Return"
  )
    return {
      ...loan,
      back: loan.back + n,
      events: [...loan.events, { n, at: new Date().toISOString() }],
      status: loan.back + n === loan.qty ? "Returned" : "Approved",
    };
  throw Error("Check the outstanding quantity and loan status.");
}
