// Send pictures to Google's Gemini and get back a list of deals

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/";
const BACKUP_MODEL = "gemini-3.1-flash-lite";

// Set once the main model has no free requests left, so later batches skip it
let mainModelUsedUp = false;

function toBase64(blob) {
  return new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result.split(",")[1]);
    reader.readAsDataURL(blob);
  });
}

async function askGemini(images) {
  const key = $("key").value.trim();
  const model = $("model").value.trim();
  if (!key) throw { code: "nokey" };
  try {
    localStorage.setItem("cvs-key", key);
  } catch (e) {}

  const parts = [{ text: PROMPT }];
  for (const image of images) {
    parts.push({ inline_data: { mime_type: image.type, data: await toBase64(image) } });
  }
  const request = {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  };

  const send = (name) => fetch(GEMINI_URL + encodeURIComponent(name) + ":generateContent", request);
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));

  let name = mainModelUsedUp ? BACKUP_MODEL : model;
  let response = await send(name);

  // 503 means Google is busy: wait and try the same model once more
  if (response.status === 503) {
    $("status").textContent = "Google is busy. Trying again...";
    await pause(5000);
    response = await send(name);
  }

  // Still busy, or 429 (free limit reached): switch to the lighter model, also free
  if ((response.status === 503 || response.status === 429) && name !== BACKUP_MODEL) {
    if (response.status === 429) mainModelUsedUp = true;
    $("status").textContent = "Switching to the lite model...";
    await pause(3000);
    name = BACKUP_MODEL;
    response = await send(name);
  }

  if (!response.ok) {
    const code = { 429: "rate_limited", 503: "busy" }[response.status] || "gemini";
    throw { code, status: response.status };
  }
  const reply = await response.json();
  return JSON.parse(reply.candidates[0].content.parts.map((p) => p.text || "").join(""));
}
