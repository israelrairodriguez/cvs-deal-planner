// Search many baskets and keep the best one for each goal

// Each goal gives a basket a score. Higher is better.
const GOALS = [
  {
    title: "Biggest percent off",
    // baskets saving at least $5 always rank first
    score: (p) => (p.saved >= 500 ? 1e9 : 0) + p.pct * 1e6 + p.saved / 100,
  },
  // what you save minus what it really costs you, so buying more only counts if it's cheap
  { title: "Best value", score: (p) => p.saved - p.net },
  { title: "Most items for your money", score: (p) => p.items * 1e7 + p.saved },
];

// Extra ways of ranking, so promising half-built baskets are not thrown away
const KEEP_RULES = [
  ...GOALS.map((goal) => goal.score),
  (p) => -p.net,
  (p) => -p.cash * 1000 + p.saved,
  (p) => p.reg - p.cash * 2,
  // baskets that need few transactions
  (p) => p.saved - p.trips.length * 300,
  // promo baskets look poor until they reach the spend target
  (p) => total(p.set, (i) => (i.promo ? i.pay : 0)) - p.cash / 10,
];

const basketKey = (plan) =>
  plan.set
    .map((i) => i.name)
    .sort()
    .join("|");

// "Beam search": add one deal at a time and keep only the strongest baskets
function findBaskets(packs, budget, certificates, keepPerRule, build) {
  let baskets = [simulate([], certificates)];

  for (const item of packs) {
    const added = baskets
      .map((basket) => build([...basket.set, item]))
      .filter((plan) => plan.cash <= budget);
    const all = baskets.concat(added);

    const keep = new Set();
    for (const rule of KEEP_RULES) {
      all
        .map((plan) => [rule(plan), plan])
        .sort((a, b) => b[0] - a[0])
        .slice(0, keepPerRule)
        .forEach(([, plan]) => keep.add(plan));
    }
    baskets = [...keep];
  }

  return baskets.filter((plan) => plan.set.length && plan.cash <= budget);
}

// For each limit (1, 2, 3... transactions), every basket that fits it.
// A higher limit keeps everything the lower ones found, so it can never do worse.
function searchByLimit(packs, certificates, budget, upTo) {
  // Search 1: any number of transactions, joined afterwards
  const wide = findBaskets(
    packs,
    budget * 1.25,
    certificates,
    packs.length > 40 ? 120 : 500,
    (set) => simulate(set, certificates),
  );
  const strongest = new Set();
  for (const { score } of GOALS) {
    wide
      .map((plan) => [score(plan), plan])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 100)
      .forEach(([, plan]) => strongest.add(plan));
  }

  const byLimit = [];
  let pool = [];
  for (let limit = 1; limit <= upTo; limit++) {
    const join = (plan) => fewerTrips(plan, certificates, limit);
    // Search 2: stick to the limit from the start, so something always fits
    const limited = findBaskets(packs, budget, certificates, 12, (set) =>
      join(simulate(set, certificates)),
    );
    const joined = [...strongest].map(join).filter((plan) => plan.cash <= budget);
    pool = pool.concat(limited, joined);
    byLimit[limit] = pool;
  }
  return byLimit;
}

// Up to three different shopping plans, one per goal
function pickPlans(baskets) {
  const results = [];
  const taken = new Set();

  for (const { title, score } of GOALS) {
    let best = null;
    let bestScore = -Infinity;
    for (const plan of baskets) {
      if (taken.has(basketKey(plan))) continue;
      const s = score(plan);
      if (s > bestScore) {
        bestScore = s;
        best = plan;
      }
    }
    if (best) {
      taken.add(basketKey(best));
      results.push({ title, ...best });
    }
  }
  return results;
}

// The best value plan at each limit, and the fewest transactions that reach the top
function sweetSpot(byLimit) {
  const value = GOALS.find((goal) => goal.title === "Best value").score;
  const best = byLimit.map((baskets) =>
    baskets.reduce((a, b) => (value(b) > value(a) ? b : a), baskets[0]),
  );
  const scores = best.map((plan) => (plan ? value(plan) : -Infinity));
  const top = Math.max(...scores.filter((x) => x !== undefined));
  return { best, scores, top, limit: scores.findIndex((x) => x === top) };
}
