// Turn the uploaded files into pictures the AI can read
let sample = null; // set to Claude's reader when running inside a Claude artifact

const canvasToJpeg = (canvas) => new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.85));

function newCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// CVS pages are very tall, so cut each one into slices to keep small print readable
async function slicePage(page) {
  const view = page.getViewport({ scale: 1000 / page.getViewport({ scale: 1 }).width });
  const full = newCanvas(view.width, view.height);
  await page.render({ canvasContext: full.getContext("2d"), viewport: view }).promise;

  const count = Math.max(1, Math.ceil(full.height / 1100));
  const step = full.height / count;
  const overlap = 60; // so a deal on a cut line is whole in one of the slices
  const slices = [];

  for (let i = 0; i < count; i++) {
    const top = Math.max(0, i * step - overlap);
    const bottom = Math.min(full.height, (i + 1) * step + overlap);
    const slice = newCanvas(full.width, bottom - top);
    slice
      .getContext("2d")
      .drawImage(full, 0, top, full.width, slice.height, 0, 0, full.width, slice.height);
    slices.push(await canvasToJpeg(slice));
  }
  return slices;
}

// PDFs become page slices. Screenshots are used as they are.
async function toImages(files) {
  const images = [];
  for (const file of files) {
    if (file.type !== "application/pdf") {
      images.push(file);
      continue;
    }
    if (!window.pdfjsLib) throw { code: "pdf" };
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;

    for (let n = 1; n <= pdf.numPages; n++) {
      $("status").textContent = "Opening page " + n + " of " + pdf.numPages + "...";
      images.push(...(await slicePage(await pdf.getPage(n))));
    }
  }
  return images;
}

// Cut a small product picture out of the ad page, or "" if there is no usable box
async function cropPhoto(blob, box) {
  if (!blob || !Array.isArray(box) || box.length !== 4) return "";
  try {
    const page = await createImageBitmap(blob);
    const [top, left, bottom, right] = box.map((n) => Math.min(1000, Math.max(0, +n)) / 1000);
    const width = (right - left) * page.width;
    const height = (bottom - top) * page.height;
    if (!(width > 8 && height > 8)) return "";
    const scale = Math.min(1, 160 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas
      .getContext("2d")
      .drawImage(
        page,
        left * page.width,
        top * page.height,
        width,
        height,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    return canvas.toDataURL("image/jpeg", 0.75);
  } catch (e) {
    return "";
  }
}
