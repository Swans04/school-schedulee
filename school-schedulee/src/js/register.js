// ==================== РЕГИСТРАЦИЯ ШКОЛЫ ====================

// Живой предпросмотр ID в ссылке
document.addEventListener('DOMContentLoaded', () => {
    const inp = document.getElementById('regShortId');
    const preview = document.getElementById('regShortIdPreview');
    if (inp && preview) {
        inp.addEventListener('input', () => {
            const val = inp.value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
            inp.value = val;
            preview.textContent = val || 'school-5';
            checkShortIdAvailability(val);
        });
    }
});

// Проверка занятости shortId с debounce
let shortIdTimer = null;
async function checkShortIdAvailability(val) {
    const errEl = document.getElementById('errShortId');
    if (!val || val.length < 3) {
        errEl.textContent = val ? 'Слишком короткий ID (минимум 3 символа)' : '';
        errEl.className = 'register-error';
        return;
    }
    if (shortIdTimer) clearTimeout(shortIdTimer);
    shortIdTimer = setTimeout(async () => {
        try {
            const doc = await db.collection('schools').doc(val).get();
            if (doc.exists) {
                errEl.textContent = 'Этот ID уже занят, выберите другой';
                errEl.className = 'register-error visible';
            } else {
                errEl.textContent = '✓ ID свободен';
                errEl.className = 'register-error free';
            }
        } catch (e) {
            errEl.textContent = '';
        }
    }, 400);
}

async function submitRegister() {
    const errEl = document.getElementById('regError');
    const btn = document.getElementById('regSubmitBtn');
    errEl.style.display = 'none';
    errEl.textContent = '';

    const name = document.getElementById('regName').value.trim();
    const city = document.getElementById('regCity').value.trim();
    const shortId = document.getElementById('regShortId').value.trim().toLowerCase();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const password2 = document.getElementById('regPassword2').value;

    // Валидация
    if (!name || name.length < 2) return showErr('Введите название школы');
    if (!city || city.length < 2) return showErr('Введите город');
    if (!shortId || shortId.length < 3) return showErr('ID школы — минимум 3 символа');
    if (!/^[a-z0-9-]+$/.test(shortId)) return showErr('ID может содержать только a-z, 0-9 и дефис');
    if (!email || !email.includes('@')) return showErr('Введите корректный email');
    if (!password || password.length < 6) return showErr('Пароль — минимум 6 символов');
    if (password !== password2) return showErr('Пароли не совпадают');

    btn.disabled = true;
    btn.textContent = 'Отправляем...';

    try {
        // 1. Проверяем, что shortId свободен
        const existing = await db.collection('schools').doc(shortId).get();
        if (existing.exists) {
            btn.disabled = false;
            btn.textContent = 'Отправить заявку';
            return showErr('ID школы уже занят. Выберите другой.');
        }

        // 2. Создаём пользователя
        const cred = await auth.createUserWithEmailAndPassword(email, password);
        const uid = cred.user.uid;

        // 3. Создаём документ школы со статусом pending
        // Контактный email не храним в публичном документе: он уходит в users/{uid}.
        await db.collection('schools').doc(shortId).set({
            name: name,
            city: city,
            shortId: shortId,
            status: 'pending',
            adminUid: uid,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        // 4. Создаём документ пользователя
        await db.collection('users').doc(uid).set({
            email: email,
            role: 'admin',
            status: 'pending',
            schoolId: shortId,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        // 5. Выходим из аккаунта — до подтверждения вход запрещён
        await auth.signOut();

        // 6. Показываем экран «Заявка отправлена»
        document.getElementById('registerForm').style.display = 'none';
        document.getElementById('registerSuccess').style.display = 'block';
        const link = document.getElementById('successLink');
        link.href = '/' + shortId;
        link.textContent = 'school-schedulee.web.app/' + shortId;

    } catch (e) {
        console.error('Ошибка регистрации:', e);
        btn.disabled = false;
        btn.textContent = 'Отправить заявку';

        let msg = 'Ошибка регистрации';
        if (e.code === 'auth/email-already-in-use') msg = 'Этот email уже зарегистрирован';
        else if (e.code === 'auth/invalid-email') msg = 'Неверный формат email';
        else if (e.code === 'auth/weak-password') msg = 'Пароль слишком простой';
        else if (e.code === 'permission-denied') msg = 'Нет доступа к базе данных. Проверьте правила Firestore.';
        else if (e.message) msg = e.message;

        showErr(msg);
    }

    function showErr(text) {
        errEl.textContent = text;
        errEl.style.display = 'block';
    }
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    shortIdTimer, checkShortIdAvailability, submitRegister
});
