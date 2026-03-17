if (!sessionStorage.getItem("userId")) { window.location.replace("/index.html"); }

const detailPo        = document.getElementById("detailPo");
const detailUser      = document.getElementById("detailUser");
const detailWeek      = document.getElementById("detailWeek");
const detailDate      = document.getElementById("detailDate");
const photosContainer = document.getElementById("photosContainer");
const errorMsg        = document.getElementById("errorMsg");

const rawData = sessionStorage.getItem("viewReceiptData");

if (!rawData) {
  errorMsg.textContent = "No receipt selected. Please go back and choose one.";
  errorMsg.classList.remove("hidden");
} else {
  const batch = JSON.parse(rawData);

  detailPo.textContent   = batch.poNumber  || "—";
  detailUser.textContent = batch.userName  || "—";
  detailWeek.textContent = batch.weekStart || "—";

  // uploadedAt is serialized from Firestore Timestamp as { seconds, nanoseconds }
  if (batch.uploadedAt && batch.uploadedAt.seconds) {
    const d = new Date(batch.uploadedAt.seconds * 1000);
    detailDate.textContent = d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  }

  const photoURLs = batch.photoURLs || [];

  if (photoURLs.length === 0) {
    photosContainer.innerHTML = "<p class=\"text-sm text-gray-500\">No photos found for this receipt.</p>";
  } else {
    photoURLs.forEach(function (url, index) {
      const wrapper = document.createElement("div");
      wrapper.className = "flex flex-col items-center gap-1";
      wrapper.innerHTML = `
        <a href="${url}" target="_blank" rel="noopener noreferrer">
          <img src="${url}" alt="Receipt photo ${index + 1}"
               class="w-40 h-40 object-cover rounded-lg border border-gray-200 hover:opacity-90 transition-opacity" />
        </a>
        <span class="text-xs text-gray-500">Photo ${index + 1}</span>
      `;
      photosContainer.appendChild(wrapper);
    });
  }
}
