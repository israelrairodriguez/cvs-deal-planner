// Math for a whole basket: how to split it into transactions and what you save

const total = (list, getValue) => list.reduce((sum, x) => sum + getValue(x), 0);

// "Maybelline: 5 on 15" means $5 back on $15. A plain name means $10 on $30.
function promoOffer(name) {
  const match = name.match(/(\d+(?:\.\d+)?)\s*on\s*\$?(\d+(?:\.\d+)?)/i);
  if (match) return { reward: toCents(match[1]), spend: toCents(match[2]) };
  return { reward: 1000, spend: 3000 };
}

// Items with the same spend promo share a transaction. Everything else goes alone.
function groupIntoTrips(packs) {
  const trips = [];
  const promos = {};

  for (const item of packs) {
    if (item.promo) (promos[item.promo] ||= []).push(item);
    else trips.push({ items: [item], eb: item.eb });
  }

  for (const [name, items] of Object.entries(promos)) {
    const offer = promoOffer(name);
    const reached = total(items, (i) => i.pay) >= offer.spend;
    trips.push({
      items,
      eb: total(items, (i) => i.eb) + (reached ? offer.reward : 0),
      promo: reached ? name : "",
    });
  }

  // "due" is the price after coupons, before ExtraBucks
  for (const trip of trips) trip.due = total(trip.items, (i) => i.pay - i.coupon);
  return trips;
}

// Which ExtraBucks fit on a bill? CVS gives no change, so none may go over.
function applyExtraBucks(wallet, due) {
  let used = 0;
  const keep = [];
  for (const amount of wallet) {
    if (used + amount <= due) used += amount;
    else keep.push(amount);
  }
  return { used, keep };
}

// Order the transactions so rewards from earlier ones pay for later ones
function orderTrips(trips, certificates) {
  const waiting = [...trips];
  const ordered = [];
  let wallet = [...certificates].sort((a, b) => b - a);
  let cash = 0;

  while (waiting.length) {
    // Prefer the trip that uses the most ExtraBucks, then earns the most
    let best = 0;
    let bestScore = -Infinity;
    waiting.forEach((trip, i) => {
      const score = applyExtraBucks(wallet, trip.due).used * 1000 + trip.eb * 10 - trip.due;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    });

    const trip = waiting.splice(best, 1)[0];
    const { used, keep } = applyExtraBucks(wallet, trip.due);
    trip.used = used;
    trip.cash = trip.due - used;
    cash += trip.cash;

    wallet = keep;
    if (trip.eb) wallet.push(trip.eb);
    wallet.sort((a, b) => b - a);
    ordered.push(trip);
  }

  return { ordered, cash, wallet };
}

// Ring two transactions up as one
function joinTrips(a, b) {
  return {
    items: [...a.items, ...b.items],
    eb: a.eb + b.eb,
    due: a.due + b.due,
    promo: [a.promo, b.promo].filter(Boolean).join(" + "),
  };
}

// Join transactions while it costs nothing extra, or while there are more than maxTrips
function fewerTrips(plan, certificates, maxTrips) {
  let trips = plan.trips;
  let best = plan;

  while (trips.length > 1) {
    let choice = null;
    for (let i = 0; i < trips.length; i++) {
      for (let j = i + 1; j < trips.length; j++) {
        const joined = trips.filter((t, n) => n !== i && n !== j).map((t) => ({ ...t }));
        joined.push(joinTrips(trips[i], trips[j]));
        const { ordered, cash, wallet } = orderTrips(joined, certificates);
        if (!choice || cash < choice.cash) choice = { trips: ordered, cash, wallet };
      }
    }
    if (trips.length <= maxTrips && choice.cash > best.cash) break;
    trips = choice.trips;
    best = {
      ...best,
      trips,
      cash: choice.cash,
      wallet: choice.wallet,
      left: total(choice.wallet, (x) => x),
    };
  }
  return best;
}

// Work out one basket from start to finish
function simulate(set, certificates) {
  const trips = groupIntoTrips(set);
  const { ordered, cash, wallet } = orderTrips(trips, certificates);

  const reg = total(set, (i) => i.reg);
  const due = total(trips, (t) => t.due);
  const earned = total(trips, (t) => t.eb);
  const net = due - earned; // true cost once rewards are counted

  return {
    set,
    wallet,
    trips: ordered,
    cash,
    reg,
    net,
    earned,
    saved: reg - net,
    pct: reg ? (reg - net) / reg : 0,
    items: total(set, (i) => i.qty),
    left: total(wallet, (amount) => amount),
  };
}
