// ==================== ИНИЦИАЛИЗАЦИЯ FIREBASE ====================
const firebaseConfig = {
    apiKey: "AIzaSyBQO2TnRJjEDQZE0_wMieP00sp9-gDaHiE",
    authDomain: "school-schedulee.firebaseapp.com",
    projectId: "school-schedulee",
    storageBucket: "school-schedulee.firebasestorage.app",
    messagingSenderId: "56978476169",
    appId: "1:56978476169:web:9921eb7f90efd9fd758a58"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();