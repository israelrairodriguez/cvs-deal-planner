// Page startup: buttons, file picking and drag and drop

// Recalculating freezes the page for a moment, so wait until the clicking stops.
// Otherwise the number arrows miss the mouse release and keep going.
let waiting;
function showResultsSoon() {
  clearTimeout(waiting);
  waiting = setTimeout(showResults, 600);
}
["bucks", "budget", "trips", "rows"].forEach((id) =>
  $(id).addEventListener("change", showResultsSoon),
);

// Step 1: pick files, then press "Read ad". The upload box hides once an ad is loaded.
let picked = [];

function showUpload(show) {
  $("upload").hidden = !show;
  $("new-ad").hidden = show;
}

function pickFiles(files) {
  if (busy || !files.length) return;
  picked = files;
  $("status").textContent = "Ready: " + files.map((f) => f.name).join(", ") + ". Press Read ad.";
}

$("files").onchange = () => pickFiles([...$("files").files]);
$("new-ad").onclick = () => showUpload(true);

$("read").onclick = async () => {
  if (busy) return;
  if (!picked.length) {
    $("status").textContent = "Choose or drop your ad first.";
    return;
  }
  $("read").disabled = true;
  $("read").textContent = "Reading...";
  await readAd(picked);
  $("read").disabled = false;
  $("read").textContent = "Read ad";
  $("status").scrollIntoView({ behavior: "smooth", block: "center" });
};

// Step 3: work out the best options from what is saved. Uses no free requests.
$("run").onclick = () => {
  showResults();
  $("out").scrollIntoView({ behavior: "smooth" });
};

// Remember your info for next time
for (const id of ["bucks", "budget", "trips"]) {
  try {
    const value = localStorage.getItem("cvs-" + id);
    if (value !== null) $(id).value = value;
  } catch (e) {}
  $(id).addEventListener("change", () => {
    try {
      localStorage.setItem("cvs-" + id, $(id).value);
    } catch (e) {}
  });
}

const drop = $("drop");
["dragover", "dragleave", "drop"].forEach((t) =>
  drop.addEventListener(t, (e) => {
    e.preventDefault();
    drop.classList.toggle("over", t === "dragover");
    if (t === "drop") pickFiles([...e.dataTransfer.files]);
  }),
);
try {
  $("key").value = localStorage.getItem("cvs-key") || "";
} catch (e) {}
drawTable();
showResults();
showSavedMessage();
// show the upload box only if there is no ad from this week
showUpload(!savedAt() || isOld(savedAt()));
const ready = (async () => {
  try {
    sample = await window.claude?.use("sample");
  } catch (e) {}
  $("keybox").hidden = !!sample;
})();
