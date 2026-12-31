// The editable table of deals

const DEAL_TYPES = [
  ["price", "Sale price"],
  ["bogo", "Buy 1 get 1 free"],
  ["half", "2nd half off"],
  ["dollar", "2nd for $1"],
];
const MONEY = { type: "number", min: 0, step: "0.01" };

// Table columns, in order: [deal property, input settings]
const COLUMNS = [
  ["use", { type: "checkbox" }],
  ["name", { className: "n" }],
  ["type", {}],
  ["price", MONEY],
  ["qty", { type: "number", min: 1, step: 1 }],
  ["regular", MONEY],
  ["coupon", MONEY],
  ["eb", MONEY],
  ["promo", { size: 9 }],
];

// Highlight rows that still need a price
function markRow(row, deal) {
  row.className = deal.price === "" || deal.price == null ? "need" : "";
}

function makeCell(deal, rowNumber, row, key, settings) {
  const input = document.createElement(key === "type" ? "select" : "input");
  if (key === "type") {
    DEAL_TYPES.forEach(([value, label]) => input.add(new Option(label, value)));
  }
  Object.assign(input, settings);

  const isCheckbox = settings.type === "checkbox";
  if (isCheckbox) input.checked = deal[key];
  else input.value = deal[key] ?? "";

  input.setAttribute("aria-label", key + " for row " + rowNumber);
  input.oninput = () => {
    deal[key] = isCheckbox ? input.checked : input.value;
    markRow(row, deal);
    save();
  };

  const cell = el("td");
  cell.append(input);
  return cell;
}

function drawTable() {
  $("rows").textContent = "";
  deals.forEach((deal, i) => {
    const row = el("tr");
    markRow(row, deal);
    for (const [key, settings] of COLUMNS) {
      row.append(makeCell(deal, i + 1, row, key, settings));
    }
    $("rows").append(row);
  });
}

$("add").onclick = () => {
  deals.push(newDeal("New item", "price", "", 1, "", ""));
  save();
  drawTable();
};
