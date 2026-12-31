// Cut a deal's card out of the ad PDF. It searches the PDF's own text, so no AI is needed.

let adDocument = null; // the open PDF
let adCards = null; // where every "WITH CARD" sentence is

const lettersOnly = (text) =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/^withcard/, "");

// Find each "WITH CARD ..." sentence and remember its page and position
async function indexCards(pdf) {
  const cards = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const view = page.getViewport({ scale: 1 });
    const words = (await page.getTextContent()).items
      .filter((item) => item.str.trim())
      .map((item) => {
        const [x, y] = view.convertToViewportPoint(item.transform[4], item.transform[5]);
        return { text: item.str, x, y };
      });
    const width = view.width;

    for (const start of words.filter((w) => /with card/i.test(w.text))) {
      // the lines of this sentence: same column, just below the first line
      const lines = words
        .filter(
          (w) =>
            w.x >= start.x - 2 &&
            w.x < start.x + width * 0.27 &&
            w.y >= start.y - 2 &&
            w.y < start.y + width * 0.09,
        )
        .sort((a, b) => a.y - b.y || a.x - b.x);
      cards.push({
        page: n,
        width,
        x: start.x,
        top: start.y,
        bottom: lines[lines.length - 1].y,
        text: lettersOnly(lines.map((w) => w.text).join("")),
      });
    }
  }
  return cards;
}

async function openAd(file) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  adDocument = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  adCards = await indexCards(adDocument);
}

// The card whose sentence starts most like the deal's. Later pages have the cleanest cards.
function findCard(deal) {
  const wanted = lettersOnly(deal.terms || "");
  let best = null;
  let bestLength = 14; // shorter matches are too risky
  for (const card of adCards || []) {
    let length = 0;
    while (length < wanted.length && wanted[length] === card.text[length]) length++;
    if (length === wanted.length && length >= 8) length += 1000; // the whole sentence matched
    if (length >= bestLength) {
      bestLength = length;
      best = card;
    }
  }
  return best;
}

// Draw just that part of the page, or return null if the card can't be found
async function cardShot(deal) {
  const card = findCard(deal);
  if (!card) return null;

  const page = await adDocument.getPage(card.page);
  const size = card.width * 0.3; // a card is about 30% of the page wide
  const left = Math.max(0, card.x - card.width * 0.015);
  const top = Math.max(0, card.top - size);
  const height = card.bottom - top + card.width * 0.02;

  const scale = 640 / size; // sharp enough to read the small print
  const view = page.getViewport({ scale, offsetX: -left * scale, offsetY: -top * scale });
  const canvas = newCanvas(size * scale, height * scale);
  canvas.className = "shot";
  await page.render({ canvasContext: canvas.getContext("2d"), viewport: view }).promise;
  return canvas;
}
