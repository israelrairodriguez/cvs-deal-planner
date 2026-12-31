// Deal math. All money is handled in cents.
const C = (v) => Math.round((+v || 0) * 100);
function pack(d) {
  const p = C(d.price),
    r = C(d.regular) || p;
  let qty = 2,
    pay,
    reg = 2 * r;
  if (d.type === "bogo") pay = p;
  else if (d.type === "half") pay = p + Math.round(p / 2);
  else if (d.type === "dollar") pay = p + 100;
  else {
    qty = Math.max(1, Math.round(+d.qty || 1));
    pay = p * qty;
    reg = r * qty;
  }
  return {
    name: d.name,
    qty,
    pay,
    reg,
    coupon: Math.min(C(d.coupon), pay),
    eb: C(d.eb),
    promo: (d.promo || "").trim(),
  };
}
function simulate(set, certs) {
  const promos = {},
    trips = [];
  for (const k of set) {
    if (k.promo) {
      (promos[k.promo] = promos[k.promo] || []).push(k);
    } else trips.push({ items: [k], eb: k.eb });
  }
  for (const [name, items] of Object.entries(promos)) {
    const spend = items.reduce((s, i) => s + i.pay, 0),
      hit = spend >= 3000;
    trips.push({
      items,
      eb: items.reduce((s, i) => s + i.eb, 0) + (hit ? 1000 : 0),
      promo: hit ? name : "",
    });
  }
  for (const t of trips)
    t.due = t.items.reduce((s, i) => s + i.pay - i.coupon, 0);
  // Order trips so rewards from earlier ones pay for later ones. A reward is only used if it fits (no change back).
  let wallet = [...certs].sort((a, b) => b - a),
    cash = 0;
  const order = [],
    left = [...trips];
  const fit = (due) => {
    let used = 0;
    const keep = [];
    for (const c of wallet) {
      if (used + c <= due) used += c;
      else keep.push(c);
    }
    return { used, keep };
  };
  while (left.length) {
    let best = 0,
      bs = -Infinity;
    left.forEach((t, i) => {
      const s = fit(t.due).used * 1000 + t.eb * 10 - t.due;
      if (s > bs) {
        bs = s;
        best = i;
      }
    });
    const t = left.splice(best, 1)[0],
      f = fit(t.due);
    t.used = f.used;
    t.cash = t.due - f.used;
    cash += t.cash;
    wallet = f.keep;
    if (t.eb) wallet.push(t.eb);
    wallet.sort((a, b) => b - a);
    order.push(t);
  }
  const reg = set.reduce((s, k) => s + k.reg, 0),
    due = trips.reduce((s, t) => s + t.due, 0),
    earned = trips.reduce((s, t) => s + t.eb, 0);
  const net = due - earned;
  return {
    set,
    trips: order,
    cash,
    reg,
    net,
    earned,
    saved: reg - net,
    pct: reg ? (reg - net) / reg : 0,
    items: set.reduce((s, k) => s + k.qty, 0),
    left: wallet.reduce((a, b) => a + b, 0),
  };
}
function plans(packs, certs, budget) {
  const goals = [
    [
      "Biggest percent off",
      (p) => (p.saved >= 500 ? 1e9 : 0) + p.pct * 1e6 + p.saved / 100,
    ],
    ["Most money saved", (p) => p.saved * 1000 - p.cash],
    ["Most items for your money", (p) => p.items * 1e7 + p.saved],
  ];
  // Beam search: keep the strongest partial baskets for each goal.
  let beam = [simulate([], certs)];
  for (const k of packs) {
    const next = beam.concat(beam.map((s) => simulate([...s.set, k], certs)));
    const keep = new Set();
    const rank = [
      ...goals.map((g) => g[1]),
      (p) => -p.net,
      (p) => -p.cash * 1000 + p.saved,
      (p) => p.reg - p.cash * 2,
    ];
    // promo baskets look poor until they reach $30, so keep those separately
    rank.push(
      (p) => p.set.reduce((s, i) => s + (i.promo ? i.pay : 0), 0) - p.cash / 10,
    );
    for (const f of rank)
      next
        .map((p) => [f(p), p])
        .sort((a, b) => b[0] - a[0])
        .slice(0, 500)
        .forEach((x) => keep.add(x[1]));
    beam = [...keep];
  }
  const ok = beam.filter((p) => p.set.length && p.cash <= budget),
    out = [],
    seen = new Set();
  for (const [title, score] of goals) {
    let best = null,
      bs = -Infinity;
    for (const p of ok) {
      const key = p.set
        .map((i) => i.name)
        .sort()
        .join("|");
      if (seen.has(key)) continue;
      const s = score(p);
      if (s > bs) {
        bs = s;
        best = p;
      }
    }
    if (best) {
      seen.add(
        best.set
          .map((i) => i.name)
          .sort()
          .join("|"),
      );
      out.push({ title, ...best });
    }
  }
  return out;
}
if (typeof module !== "undefined")
  module.exports = { pack, plans, simulate, C };
