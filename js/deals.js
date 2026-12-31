// Math for a single deal. All money is handled in cents so it stays exact.

const toCents = (dollars) => Math.round((+dollars || 0) * 100);

// Turn one deal into a "pack": how many you buy, what you pay and what you earn
function pack(deal) {
  const price = toCents(deal.price);
  const regularPrice = toCents(deal.regular) || price;

  // The buy-one-get-one types are always 2 items
  let qty = 2;
  let pay;
  let reg = 2 * regularPrice;

  if (deal.type === "bogo") {
    pay = price;
  } else if (deal.type === "half") {
    pay = price + Math.round(price / 2);
  } else if (deal.type === "dollar") {
    pay = price + 100;
  } else {
    qty = Math.max(1, Math.round(+deal.qty || 1));
    pay = price * qty;
    reg = regularPrice * qty;
  }

  return {
    name: deal.name,
    source: deal, // the deal this came from, for the Verify button
    img: deal.img || "",
    // which products count, copied from the ad
    includes: (deal.terms || "").replace(/^\s*with card\s*/i, ""),
    qty,
    pay, // shelf cost
    reg, // cost at regular price
    coupon: Math.min(toCents(deal.coupon), pay),
    eb: toCents(deal.eb),
    promo: (deal.promo || "").trim(),
  };
}
