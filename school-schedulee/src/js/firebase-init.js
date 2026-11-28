// ==================== ИНИЦИАЛИЗАЦИЯ FIREBASE ====================
// SDK собирается Vite из npm, CDN больше не нужен. API пока compat:
// переписывание вызовов на модульное — следующий этап.
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';

const firebaseConfig = {
    apiKey: "AIzaSyBQO2TnRJjEDQZE0_wMieP00sp9-gDaHiE",
    authDomain: "school-schedulee.firebaseapp.com",
    projectId: "school-schedulee",
    storageBucket: "school-schedulee.firebasestorage.app",
    messagingSenderId: "56978476169",
    appId: "1:56978476169:web:9921eb7f90efd9fd758a58"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

// Эти три имени нужны остальным модулям и inline-обработчикам.
Object.assign(window, { firebase, auth, db, __firebaseReady: true });
