import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { Platform } from "react-native";

const firebaseConfig = {
    apiKey:
    Platform.OS === "ios"
      ? "AIzaSyALY_EZx5_qFTnQKih-uT4CkKA-rNoJzfM"
      : "AIzaSyD0hj_DNasITdlClMa2ypvf2fEQJTskn60",
  authDomain: "dinesight-131be.firebaseapp.com",
  projectId: "dinesight-131be",
  storageBucket: "dinesight-131be.firebasestorage.app",
  messagingSenderId: "609455406895",
  appId:
    Platform.OS === "ios"
      ? "1:609455406895:ios:429db4650a0d33ce916bda"
      : "1:609455406895:android:a7057bb24a22d1e9916bda", 
};


const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const storage = getStorage(app);

export { app, db, storage };
