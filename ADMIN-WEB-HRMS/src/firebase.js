import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyA9uFftGImhINJ5pAm0NyUxzx0HGRSTV78",
  authDomain: "wwit-hrms-project.firebaseapp.com",
  projectId: "wwit-hrms-project",
  storageBucket: "wwit-hrms-project.firebasestorage.app",
  messagingSenderId: "652955134577",
  appId: "1:652955134577:web:d7043b04a451ab55b909d0",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export default app;