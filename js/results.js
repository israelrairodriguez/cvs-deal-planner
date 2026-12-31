// Results: shopping options and top single deals
// An icon for each kind of product; the first match wins
const ICONS = [
  [/diaper|pampers|huggies|wipes|baby/i, "👶"],
  [/toothpaste|toothbrush|crest|colgate|oral|listerine|mouthwash|floss/i, "🪥"],
  [/razor|shave|schick|gillette|venus|skintimate/i, "🪒"],
  [/shampoo|conditioner|garnier|pantene|hair/i, "🧴"],
  [/soap|body wash|lotion|nivea|dove|irish spring|deodorant/i, "🧼"],
  [/tissue|kleenex|paper|bounty|charmin|towel/i, "🧻"],
  [/tide|gain|detergent|laundry|clean|lysol|clorox/i, "🧺"],
  [/vitamin|supplement|collagen|centrum|magnesium|protein/i, "💊"],
  [/cold|cough|flu|mucinex|delsym|ricola|allergy|pain|advil|tylenol|biofreeze|patch/i, "🤧"],
  [/makeup|mascara|lip|cosmetic|revlon|maybelline|l'oreal|nail/i, "💄"],
  [/cereal|kellogg|general mills/i, "🥣"],
  [/chips|popcorn|cheetos|lay's|snack|crackers|bars/i, "🍿"],
  [/candy|chocolate|gum|mints|hershey|m&m/i, "🍫"],
  [/water|soda|drink|coke|pepsi|juice|coffee|tea\b|gatorade/i, "🥤"],
  [/battery|batteries|bulb/i, "🔋"],
];
const iconFor = (name) => (ICONS.find(([words]) => words.test(name)) || [null, "🛍️"])[1];

// Deals that are ticked and have a price
const usableDeals = () => deals.filter((d) => d.use && +d.price > 0);

// A product picture, or a placeholder when the ad reading found none
function picture(item) {
  if (!String(item.img).startsWith("data:image/"))
    return el("span", iconFor(item.name), "thumb icon");
  const img = el("img", null, "thumb");
  img.src = item.img;
  img.alt = "";
  return img;
}
function itemRow(item) {
  const info = el("div", null, "info");
  info.append(el("strong", item.name));
  if (item.includes) info.append(el("span", item.includes, "includes"));
  info.append(el("span", "Buy " + item.qty));
  if (item.coupon) info.append(el("span", "Clip " + usd(item.coupon) + " coupon", "tag"));
  const warning = verifyBadge(item.source);
  if (warning) info.append(warning);
  const row = el("div", null, "item");
  row.append(picture(item), info, el("b", usd(item.pay)));
  return row;
}
function line(label, value, cls) {
  const row = el("div", null, "line" + (cls ? " " + cls : ""));
  row.append(el("span", label), el("b", value));
  return row;
}
// What to do with ExtraBucks you have left after a plan
function leftoverIdeas(plan) {
  const inPlan = new Set(plan.set.map((item) => item.source));
  const choices = usableDeals()
    .filter((deal) => !inPlan.has(deal))
    .map((deal) => {
      const item = pack(deal);
      const due = item.pay - item.coupon;
      const { used } = applyExtraBucks(plan.wallet, due);
      const cash = due - used;
      const cost = cash - item.eb; // what it really costs after the next reward
      return { item, used, cash, percentOff: item.reg ? (item.reg - cost) / item.reg : 0 };
    })
    .filter((choice) => choice.used > 0);

  const ideas = [];
  // 1. earn new ExtraBucks, as cheaply as possible
  const earner = choices
    .filter((c) => c.item.eb > 0 && c.percentOff >= 0.4)
    .sort((a, b) => a.cash - a.item.eb - (b.cash - b.item.eb))[0];
  if (earner) ideas.push({ label: "Keep your ExtraBucks going", ...earner });

  // 2. the biggest discount
  const deal = choices
    .filter((c) => c.item !== earner?.item && c.percentOff >= 0.4)
    .sort((a, b) => b.percentOff - a.percentOff || a.cash - b.cash)[0];
  if (deal) ideas.push({ label: "Great deal", ...deal });
  return ideas;
}

function leftoverBox(plan) {
  const box = el("div", null, "trip leftover");
  box.append(
    el("h3", "💰 Spend your " + usd(plan.left) + " leftover"),
    el("p", "Optional. Not counted in the % saved or totals above.", "optional"),
  );

  const ideas = leftoverIdeas(plan);
  ideas.forEach(({ label, item, used, cash }) => {
    // each idea gets its own card, colored by type
    const earns = label === "Keep your ExtraBucks going";
    const idea = el("div", null, "idea " + (earns ? "earn" : "discount"));
    idea.append(el("p", (earns ? "🔁 " : "🏷️ ") + label, "idea-title"), itemRow(item));
    idea.append(line("ExtraBucks used", "-" + usd(used)));
    idea.append(line("You'd add at the register", usd(cash), "pay"));
    if (item.eb) idea.append(line("You get back", usd(item.eb), "back"));
    box.append(idea);
  });
  const note = ideas.length
    ? "Pick one. This is extra, on top of your cash limit. Or save them for next week (check the expiry date)."
    : "No strong deal to use these on right now. Save them for next week (check the expiry date).";
  box.append(el("p", note));
  return box;
}

function optionCard(plan, best) {
  const card = el("div", null, "card");
  const totals = el("div", null, "totals");
  totals.append(
    line("Pay at register", usd(plan.cash), "main"),
    line("Items", String(plan.items)),
    line("Value", usd(plan.reg)),
    line("Cost after rewards", usd(plan.net)),
    line("ExtraBucks left over", usd(plan.left)),
  );
  card.append(
    el("h2", (best ? "★ Best pick: " : "") + plan.title),
    el("div", Math.round(plan.pct * 100) + "% saved", "big"),
    totals,
  );
  plan.trips.forEach((trip, i) => {
    const box = el("div", null, "trip");
    box.append(
      el("h3", "Transaction " + (i + 1) + (trip.promo ? " · " + trip.promo + " promo" : "")),
    );
    trip.items.forEach((item) => box.append(itemRow(item)));
    if (trip.used) box.append(line("ExtraBucks used", "-" + usd(trip.used)));
    box.append(line("You pay", usd(trip.cash), "pay"));
    if (trip.eb) box.append(line("You get back", usd(trip.eb), "back"));
    card.append(box);
  });
  if (plan.left > 0) card.append(leftoverBox(plan));
  return card;
}
// Say whether changing "Max transactions" is worth it
function showSweetSpot({ best, scores, top, limit }, current) {
  const box = $("tip");
  box.textContent = "";
  box.hidden = !Number.isFinite(top);
  if (box.hidden) return;

  // still climbing at the highest number we tried, so we can't say where it stops
  const last = scores.length - 1;
  const stillRising = limit === last && scores[last] > scores[last - 1];

  if (current === limit) {
    const text = stillRising
      ? `Allowing more than ${current} transactions may get a better deal. Try ${current + 1}.`
      : `✓ ${limit} is your best number of transactions. More won't get you a better deal.`;
    box.append(el("span", text));
    return;
  }

  const plan = best[limit];
  const text =
    scores[current] === top
      ? `You only need ${limit} transaction${limit > 1 ? "s" : ""} for this deal.`
      : `A better deal uses ${limit} transaction${limit > 1 ? "s" : ""}: ${usd(plan.reg)} of products ` +
        `for ${usd(plan.net)} after rewards.`;
  const button = el("button", "Use " + limit, "secondary");
  button.type = "button";
  button.onclick = () => {
    $("trips").value = limit;
    $("trips").dispatchEvent(new Event("change"));
  };
  box.append(el("span", text), button);
}

function showResults() {
  // Read what the person typed
  const certificates = $("bucks")
    .value.split(/[,\s$]+/)
    .map(toCents)
    .filter((amount) => amount > 0);
  const budget = $("budget").value === "" ? Infinity : toCents($("budget").value);

  const maxTrips = Math.min(8, Math.max(1, Math.round(+$("trips").value) || 3));

  const packs = usableDeals().map(pack);
  const byLimit = searchByLimit(
    packs,
    certificates,
    budget,
    Math.min(8, Math.max(5, maxTrips + 1)),
  );
  const results = pickPlans(byLimit[maxTrips]);
  results.sort((a, b) => (b.title === "Best value") - (a.title === "Best value")); // best pick first
  showSweetSpot(sweetSpot(byLimit), maxTrips);

  const box = $("plans");
  box.textContent = "";
  if (!results.length) {
    box.append(el("p", "Nothing fits that cash limit. Raise it or add more deals."));
  }
  results.forEach((plan, i) => box.append(optionCard(plan, i === 0)));
  $("notes").textContent =
    "Estimates before tax. Percent saved counts coupons and ExtraBucks against the regular price, or the ad price where no regular price is entered. Each deal is used once. Check limits, expiration dates and coupon terms before you shop.";
  showTopDeals();
}
// One sentence about a single deal, for the "Top single deals" list
function describe(item, percentOff) {
  const cost = usd(item.pay - item.coupon);
  const reward = item.eb ? ", then " + usd(item.eb) + " back" : "";
  const percent = Math.round(percentOff * 100) + "% off";
  return item.name + ": " + percent + " when you buy " + item.qty + " (" + cost + reward + ")";
}

function showTopDeals() {
  const list = $("top");
  list.textContent = "";

  usableDeals()
    .map((deal) => {
      const item = pack(deal);
      const percentOff = (item.reg - item.pay + item.coupon + item.eb) / item.reg;
      return { item, percentOff };
    })
    .filter((deal) => deal.percentOff > 0)
    .sort((a, b) => b.percentOff - a.percentOff)
    .slice(0, 5)
    .forEach(({ item, percentOff }) => {
      const entry = el("li");
      entry.append(picture(item), el("span", describe(item, percentOff)));
      list.append(entry);
    });

  if (!list.children.length) list.append(el("li", "No priced deals with a visible saving."));
}
