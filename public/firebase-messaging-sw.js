
importScripts("https://www.gstatic.com/firebasejs/12.6.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/12.6.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDbtfvDK9GYSHrYru7ZEsGoLvZNhW0xNFs",
  authDomain: "growmify-invoice-system.firebaseapp.com",
  projectId: "growmify-invoice-system",
  storageBucket: "growmify-invoice-system.firebasestorage.app",
  messagingSenderId: "836205029969",
  appId: "1:836205029969:web:75b7729cb2ebe0c2daa670",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notificationTitle =
    payload.notification?.title || "Growmify Invoice System";

  const notificationOptions = {
    body: payload.notification?.body || "You have a new notification.",
    icon: "/favicon.ico",
    data: payload.data || {},
  };

  self.registration.showNotification(
    notificationTitle,
    notificationOptions
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil(
    clients.openWindow("/")
  );
});
