if (!sessionStorage.getItem("userId")) { window.location.replace("/index.html"); }

const results   = JSON.parse(sessionStorage.getItem("inventoryResults"));
const container = document.getElementById("resultsContainer");
const errorMsg  = document.getElementById("errorMsg");

if (!results || results.length === 0) {
  window.location.href = "inventorySearch.html";
}

results.forEach(function (item) {

  const div = document.createElement("div");

  // WHY we join tags with a comma:
  // tags is an array ["case", "switch"]. If we just did item.tags
  // it would display "case,switch" with no space. .join(", ") makes
  // it display as "case, switch" which is more readable.
  div.innerHTML = `
    <p><strong>Name:</strong> ${item.name}</p>
    <p><strong>Part Number:</strong> ${item.partNumber}</p>
    <p><strong>Type:</strong> ${item.type}</p>
    <p><strong>In Stock:</strong> ${item.inStock}</p>
    <p><strong>Location:</strong> ${item.location}</p>
    <hr />
  `;

  container.appendChild(div);
});