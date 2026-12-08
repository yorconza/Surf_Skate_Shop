importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyC9kAQHBBxw3z48Bmab9_LheuJVuIiDd6k",
  authDomain: "surf-skate-shop.firebaseapp.com",
  projectId: "surf-skate-shop",
  storageBucket: "surf-skate-shop.firebasestorage.app",
  messagingSenderId: "872979753124",
  appId: "1:872979753124:web:3389b5070623143055de31"
});

// Con mensajes tipo "notification" el navegador los muestra solo en segundo plano.
firebase.messaging();