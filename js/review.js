// Checking a flagged deal: show its card from the ad, right under the item

// Put the picture of the card into "box". Asks for the PDF if we don't have it yet.
async function showCard(deal, box) {
  box.textContent = "Loading picture...";
  let shot = null;
  try {
    const file = adDocument ? true : await loadAdPdf();
    if (!file) return askForPdf(deal, box);
    if (!adDocument) await openAd(file);
    shot = await cardShot(deal);
  } catch (e) {
    console.warn("Could not show the card:", e);
  }
  box.textContent = "";
  box.append(shot || el("p", "Couldn't find this card. Search the PDF for: " + deal.terms));
}

// Choosing the PDF here only adds pictures. Nothing is sent anywhere.
function askForPdf(deal, box) {
  const input = el("input");
  Object.assign(input, { type: "file", accept: "application/pdf" });
  input.onchange = async () => {
    if (!input.files[0]) return;
    await storeAdPdf([input.files[0]]);
    showCard(deal, box);
  };
  box.textContent = "Choose the ad PDF once to see pictures (uses no free requests): ";
  box.append(input);
}
