// Double-check the AI's numbers, and flag deals a person should look at

// The card's own words are more reliable than the numbers the AI filled in
function correctFromOffer(deal) {
  const text = deal.offer.replace(/\s+/g, " ");
  const reward = text.match(/buy (\d+),? get \$ ?([\d.]+) ?extrabucks/i);
  const coupon = text.match(/\$ ?([\d.]+) (?:off )?(?:on (\d+) )?digital/i);
  const before = [deal.qty, deal.eb, deal.coupon].map(Number).join();

  if (reward) deal.eb = Number(reward[2]);
  if (coupon) deal.coupon = Number(coupon[1]);
  // buy-one-get-one types are always 2 items, so only sale prices use qty
  if (deal.type === "price" && (reward || coupon?.[2])) {
    deal.qty = Math.max(Number(reward?.[1] || 1), Number(coupon?.[2] || 1));
  }

  if ([deal.qty, deal.eb, deal.coupon].map(Number).join() !== before) {
    deal.warn = "The AI misread this one, so it was fixed from the ad wording.";
  }
  return deal;
}

// Why a deal needs a look, or "" if nothing seems off
function verifyReason(deal) {
  // skip hand-added deals and ones you already checked
  if (deal.checked || !deal.terms) return "";
  if (deal.warn) return deal.warn;
  if (deal.type === "price" && +deal.eb > 0 && +deal.qty <= 1) {
    return "Check the ad: ExtraBucks deals often need you to buy 2.";
  }
  if (!deal.img) return "No photo, so check this is the right product.";
  return "";
}

// The red "! Verify" button. Clicking it marks the deal as checked.
function verifyBadge(deal) {
  const reason = verifyReason(deal);
  if (!reason) return null;
  const button = el("button", "! Verify", "verify");
  button.type = "button";
  button.title = reason;

  // the card from the ad stays hidden until you press the button
  const card = el("div", null, "preview");
  const done = el("button", "Looks right", "secondary");
  done.type = "button";
  done.onclick = () => {
    deal.checked = true;
    save();
    showResults();
  };
  const panel = el("div");
  panel.hidden = true;
  panel.append(card, done);
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden && !card.querySelector("canvas")) showCard(deal, card);
  };

  const box = el("div", null, "warning");
  box.append(button, el("small", reason), panel);
  return box;
}
