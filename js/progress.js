// Remembering what has been read, so nothing has to be read twice

function loadProgress(id) {
  try {
    const p = JSON.parse(localStorage.getItem("cvs-progress"));
    if (p && p.id === id) return p;
  } catch (e) {}
  return { next: 0, found: [] };
}
function saveProgress(id, next, found) {
  try {
    localStorage.setItem("cvs-progress", JSON.stringify({ id, next, found }));
  } catch (e) {
    // storage is full: keep the deals and drop the photos
    try {
      const small = found.map((d) => ({ ...d, img: "" }));
      localStorage.setItem("cvs-progress", JSON.stringify({ id, next, found: small }));
    } catch (e2) {}
  }
}
function clearProgress() {
  try {
    localStorage.removeItem("cvs-progress");
  } catch (e) {}
}
// When the saved ad was read, or 0 if none
function savedAt() {
  try {
    return Number(localStorage.getItem("cvs-read-at")) || 0;
  } catch (e) {
    return 0;
  }
}
// CVS ads change on Sundays
function isOld(time) {
  const sunday = new Date();
  sunday.setHours(0, 0, 0, 0);
  sunday.setDate(sunday.getDate() - sunday.getDay());
  return time < sunday;
}
function showSavedMessage() {
  const time = savedAt();
  if (!time) return;
  $("status").textContent =
    "Your saved ad from " +
    new Date(time).toLocaleDateString() +
    " is loaded (" +
    deals.length +
    " deals). " +
    (isOld(time) ? "A new week has started, so upload the new ad." : "No need to upload again.");
}
