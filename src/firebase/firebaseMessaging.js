
import { getToken, onMessage, isSupported } from "firebase/messaging";
import app from "./firebase";
import API from "../services/api";

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;

// Ask permission, generate Firebase token and save it in backend
export const requestFirebaseToken = async () => {
  try {
    const supported = await isSupported();

    if (!supported) {
      console.log("Firebase messaging is not supported in this browser.");
      return null;
    }

    if (!VAPID_KEY) {
      console.error("Firebase VAPID key is missing from .env file.");
      return null;
    }

    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
      console.log("Notification permission was not granted.");
      return null;
    }

    const registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js"
    );

    const messaging = (await import("firebase/messaging")).getMessaging(app);

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (!token) {
      console.log("Firebase token could not be generated.");
      return null;
    }

    console.log("Firebase token generated successfully.");

    // Save token in logged-in user's MongoDB record
    try {
      await API.post("/users/firebase-token", { token });

      console.log("Firebase token saved in backend successfully.");
    } catch (apiError) {
      console.error(
        "Firebase token could not be saved in backend:",
        apiError.response?.data || apiError.message
      );
    }

    return token;
  } catch (error) {
    console.error("Firebase notification setup error:", error);
    return null;
  }
};

// Receive notifications while website is open
export const listenForMessages = async (callback) => {
  try {
    const supported = await isSupported();

    if (!supported) {
      console.log("Firebase messaging is not supported in this browser.");
      return null;
    }

    const messaging = (await import("firebase/messaging")).getMessaging(app);

    return onMessage(messaging, callback);
  } catch (error) {
    console.error("Firebase message listener error:", error);
    return null;
  }
};
