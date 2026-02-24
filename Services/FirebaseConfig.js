const { initializeApp } = require("firebase/app");
const { getFirestore } = require("firebase/firestore");
const { getStorage } = require("firebase/storage");

const firebaseConfig = {
  apiKey: "AIzaSyBqAOC-_yw23jOGRKuYpKKxqzoPrNTIGsg",
  authDomain: "lakesidetemp-6953b.firebaseapp.com",
  projectId: "lakesidetemp-6953b",
  storageBucket: "lakesidetemp-6953b.firebasestorage.app",
  messagingSenderId: "842569186615",
  appId: "1:842569186615:web:ddefeae2e8be64bc166eb2"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

module.exports = { db, storage };
