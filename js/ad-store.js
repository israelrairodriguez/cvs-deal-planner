// Keep the ad PDF in this browser, so the review step can show pictures from it
// (PDFs are too big for localStorage, so this uses IndexedDB)

function adStore(mode, action) {
  return new Promise((done, fail) => {
    const open = indexedDB.open("cvs-ad", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("files");
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const transaction = open.result.transaction("files", mode);
      const request = action(transaction.objectStore("files"));
      transaction.oncomplete = () => done(request.result);
      transaction.onerror = () => fail(transaction.error);
    };
  });
}

async function storeAdPdf(files) {
  const pdf = files.find((file) => file.type === "application/pdf");
  try {
    if (pdf) await adStore("readwrite", (store) => store.put(pdf, "pdf"));
    else await adStore("readwrite", (store) => store.delete("pdf"));
  } catch (e) {
    console.warn("Could not keep the ad PDF:", e);
  }
}

async function loadAdPdf() {
  try {
    return (await adStore("readonly", (store) => store.get("pdf"))) || null;
  } catch (e) {
    return null;
  }
}
