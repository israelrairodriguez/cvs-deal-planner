// Reading an ad from start to finish

let busy = false;

// Make one AI answer into a deal for our list
async function toDeal(found, batch) {
  // the spend reward is counted by the promo, so don't count it again on the item
  const promoReward = parseFloat(String(found.promo).split(":").pop());
  const countedByPromo = found.promo && Number(found.eb) === promoReward;

  return correctFromOffer({
    offer: String(found.offer || ""),
    img: await cropPhoto(batch[Number(found.image) || 0], found.box),
    use: true,
    name: String(found.name),
    terms: String(found.terms || ""),
    type: ["bogo", "half", "dollar"].includes(found.type) ? found.type : "price",
    price: found.price ?? "",
    qty: found.qty || 1,
    regular: "",
    coupon: found.coupon ?? "",
    eb: countedByPromo ? "" : (found.eb ?? ""),
    promo: String(found.promo || ""),
  });
}

async function imagesPerRequest() {
  if (!sample) {
    if (!$("key").value.trim()) throw { code: "nokey" };
    return 8;
  }
  const limits = await sample.limits();
  if (!limits.images) throw { code: "images_unavailable" };
  return Math.min(limits.images.maxCount, 2);
}

// Read every picture, adding to "found". Progress is saved after each request.
async function readDeals(files, found) {
  const size = await imagesPerRequest();
  const images = await toImages(files);

  // pick up where an earlier read of this same ad stopped
  const id = files.map((f) => f.name + f.size).join() + ":" + images.length;
  const earlier = loadProgress(id);
  found.push(...earlier.found);

  for (let i = earlier.next; i < images.length; i += size) {
    const last = Math.min(i + size, images.length);
    $("status").textContent =
      `Reading sections ${i + 1} to ${last} of ${images.length}. This can take a minute...`;

    const batch = images.slice(i, i + size);
    const list = sample ? await sample.json(PROMPT, { images: batch }) : await askGemini(batch);
    if (Array.isArray(list)) {
      for (const item of list) {
        if (item && item.name) found.push(await toDeal(item, batch));
      }
    }
    saveProgress(id, i + size, found);
  }
}

function successMessage(found) {
  if (!found.length) return "No deals found. Try clearer pages.";
  const missing = found.filter((d) => !(+d.price > 0)).length;
  const warning = missing
    ? ` ${missing} have no price and are left out until you add one below.`
    : "";
  return `Found ${found.length} deals.${warning} Check the picks against the ad before you shop.`;
}

function errorMessage(error) {
  const messages = {
    busy: "Google's model is overloaded (error 503). Your key is fine to keep. Try again in a few minutes.",
    rate_limited: "You have hit a usage limit. Try again later.",
    not_granted: "Claude access was not allowed.",
    pdf: "The PDF reader did not load. Upload screenshots instead.",
    nokey: "Add your free Gemini key in Settings, then press Find best deals again.",
    gemini: `Gemini refused the request (error ${error.status}). Check the key and model name.`,
  };
  const details = (error.name || "") + " " + (error.message || error.code || String(error));
  return messages[error.code] || "Reading stopped: " + details;
}

async function readAd(files) {
  if (!files.length || busy) return;
  busy = true;
  $("files").disabled = true;

  const found = [];
  let complete = false;
  try {
    await ready;
    await readDeals(files, found);
    found.splice(0, found.length, ...removeRepeats(found));
    $("status").textContent = successMessage(found);
    complete = found.length > 0;
    if (complete) {
      await storeAdPdf(files);
      adDocument = null;
    }
    clearProgress();
  } catch (error) {
    console.error("Reading the ad failed:", error);
    let message = errorMessage(error);
    if (found.length) {
      message += ` Progress is saved (${found.length} deals so far). Upload the same file later and it will continue from there.`;
    }
    $("status").textContent = message;
    if (error.code === "nokey" || error.code === "gemini") $("keybox").open = true;
  }

  keepResults(found, complete);
  $("files").disabled = false;
  busy = false;
}

// Show and save what was read. A half-read ad never replaces a saved one.
function keepResults(found, complete) {
  if (found.length && !complete && savedAt()) {
    $("status").textContent += " Your saved ad was kept.";
  } else if (found.length) {
    deals = found;
    save();
    drawTable();
    showResults();
  }

  if (complete) {
    try {
      localStorage.setItem("cvs-read-at", String(Date.now()));
    } catch (e) {}
    $("status").textContent += " Saved, so you only need to upload again for a new ad.";
    picked = [];
    $("files").value = "";
    showUpload(false);
  }
}

// The ad repeats offers on several pages (and slices overlap): keep one copy of each
function removeRepeats(list) {
  const seen = new Map();
  for (const deal of list) {
    const text = (deal.terms || deal.name).toLowerCase().replace(/[^a-z0-9]/g, "");
    const key = text + deal.type;
    const score = (d) => Object.values(d).filter((v) => v !== "" && v !== null).length;
    if (!seen.has(key) || score(deal) > score(seen.get(key))) seen.set(key, deal);
  }
  return [...seen.values()];
}
