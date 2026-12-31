// Small helpers used by every other file

// Find an element on the page by its id
const $ = (id) => document.getElementById(id);

// Show cents as dollars: 1299 -> "$12.99"
const usd = (cents) => (cents < 0 ? "-$" : "$") + (Math.abs(cents) / 100).toFixed(2);

// Make a new element with optional text and CSS class
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}
