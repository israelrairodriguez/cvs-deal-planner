// The deal list: sample deals, plus loading and saving in this browser

function newDeal(name, type, price, qty, coupon, eb, promo = "") {
  return { use: true, name, type, price, qty, regular: "", coupon, eb, promo };
}

// Columns: name, type, price, qty, coupon, ExtraBucks, spend promo
const SAMPLE_DEALS = [
  newDeal("Crest toothpaste / rinse", "price", 3.99, 3, 5, 5),
  newDeal("Irish Spring or Softsoap", "price", 2.99, 2, "", 3),
  newDeal("Garnier Fructis", "price", 4.49, 2, "", 3),
  newDeal("Schick / Skintimate razors", "price", 6.99, 1, 3, ""),
  newDeal("Tide Pods or Gain", "price", 12.99, 1, 3, ""),
  newDeal("Bounty or Charmin", "price", 9.99, 1, 1, ""),
  newDeal("Kellogg's / General Mills cereal", "price", 1.99, 1, "", ""),
  newDeal("Ricola cough drops", "price", 5, 2, "", ""),
  newDeal("Mucinex or Delsym", "price", 16.99, 1, "", ""),
  newDeal("Pampers", "price", 11, 2, "", ""),
  newDeal("Lay's / Cheetos / Smartfood", "dollar", "", 2, "", ""),
  newDeal("CVS brand vitamins", "bogo", "", 2, "", ""),
  newDeal("Nivea body wash", "bogo", "", 2, "", ""),
  newDeal("Kleenex", "bogo", "", 2, "", ""),
  newDeal("Huggies wipes", "bogo", "", 2, 0.5, ""),
  newDeal("Biofreeze patches", "bogo", "", 2, "", ""),
  newDeal("Nature's Bounty vitamins", "bogo", "", 2, "", "", "Wellness"),
  newDeal("Nature Made vitamins", "bogo", "", 2, "", "", "Wellness"),
  newDeal("Centrum / Caltrate / Emergen-C", "half", "", 2, 4, "", "Wellness"),
  newDeal("Vital Proteins", "price", "", 1, "", "", "Wellness"),
  newDeal("Gillette / Venus razors", "price", "", 1, 3, "", "Razors"),
];

// Start with the saved list if there is one
let deals = SAMPLE_DEALS;
try {
  const saved = JSON.parse(localStorage.getItem("cvs-deals"));
  if (Array.isArray(saved)) deals = saved;
} catch (e) {}

function save() {
  try {
    localStorage.setItem("cvs-deals", JSON.stringify(deals));
  } catch (e) {
    // Storage is full: keep the deals and drop the photos
    try {
      const noPhotos = deals.map((deal) => ({ ...deal, img: "" }));
      localStorage.setItem("cvs-deals", JSON.stringify(noPhotos));
    } catch (err) {}
  }
}
