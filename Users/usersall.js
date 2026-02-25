import { db } from "../Services/FirebaseConfig.js";
import { collection, getDocs, orderBy, query } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const container = document.getElementById("usersContainer");
const errorMsg  = document.getElementById("errorMsg");

async function loadUsers() {
  try {

    const q        = query(collection(db, "users"), orderBy("name"));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      errorMsg.style.display = "block";
      return;
    }

    snapshot.docs.forEach(function (doc) {
      const user = doc.data();

      const div = document.createElement("div");
      div.setAttribute("data-id", doc.id);

      div.innerHTML = `
        <p><strong>Name:</strong> ${user.name}</p>
        <p><strong>User ID:</strong> ${user.UserId}</p>
        <p><strong>Occupation:</strong> ${user.occupation || "N/A"}</p>
        <p><strong>Web Access:</strong> ${user.webAccess || "N/A"}</p>
      `;

      div.addEventListener("click", function () {
        // Save both doc ID and full data — edit page reads from here, no extra Firestore read
        sessionStorage.setItem("editUserId",   doc.id);
        sessionStorage.setItem("editUserData", JSON.stringify(user));
        window.location.href = "usersEdit.html";
      });

      container.appendChild(div);
    });

  } catch (error) {
    console.error(error);
    errorMsg.textContent = "Something went wrong. Please try again.";
    errorMsg.style.display = "block";
  }
}

loadUsers();