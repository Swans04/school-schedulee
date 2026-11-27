// ==================== АВТОРИЗАЦИЯ ====================

function openLoginModal() {
    document.getElementById('loginModal').classList.add('active');
    document.getElementById('loginUsername').focus();
    document.getElementById('loginError').style.display = 'none';
}
function closeLoginModal() {
    document.getElementById('loginModal').classList.remove('active');
}

// Фокус не уходит из окна входа.
function trapLoginFocus(e) {
    const modal = document.getElementById('loginModal');
    if (!modal.classList.contains('active') || e.key !== 'Tab') return;

    const focusable = modal.querySelectorAll('input, button, a[href]');
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
    }
}

async function performLogin() {
    const email = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errEl = document.getElementById('loginError');

    if (!email || !password) {
        errEl.textContent = 'Введите email и пароль';
        errEl.style.display = 'block';
        return;
    }

    try {
        const cred = await auth.signInWithEmailAndPassword(email, password);
        const uid = cred.user.uid;

        const userDoc = await db.collection('users').doc(uid).get();
        if (!userDoc.exists) {
            await auth.signOut();
            errEl.textContent = 'Пользователь не найден в базе';
            errEl.style.display = 'block';
            return;
        }
        const u = userDoc.data();
        if (u.status !== 'active') {
            await auth.signOut();
            errEl.textContent = 'Учётная запись не активна';
            errEl.style.display = 'block';
            return;
        }

        // Если открыт лендинг, а у пользователя есть школа — перекидываем
        if (!currentSchoolId && u.schoolId) {
            window.location.href = '/' + u.schoolId;
            return;
        }

        // Если открыта школа, а пользователь не из неё
        if (currentSchoolId && u.schoolId !== currentSchoolId) {
            // Супер-админ платформы может открыть любую школу.
            let superAdmin = false;
            try {
                superAdmin = (await db.collection('superAdmins').doc(uid).get()).exists;
            } catch (e) {
                superAdmin = false;
            }
            if (!superAdmin) {
                await auth.signOut();
                errEl.textContent = 'У вас нет доступа к этой школе';
                errEl.style.display = 'block';
                return;
            }
        }

        closeLoginModal();
        showNotification('Добро пожаловать, ' + email, 'success');
    } catch (e) {
        console.error('Ошибка входа:', e);
        errEl.textContent = 'Неверный email или пароль';
        errEl.style.display = 'block';
    }
}

async function logout() {
    await auth.signOut();
}

async function resetPassword() {
    const email = document.getElementById('loginUsername').value.trim();
    const errEl = document.getElementById('loginError');

    if (!email) {
        errEl.textContent = 'Сначала введите email';
        errEl.style.display = 'block';
        return;
    }

    try {
        await auth.sendPasswordResetEmail(email);
        errEl.style.display = 'none';
        showNotification('Письмо для сброса пароля отправлено на ' + email, 'success');
    } catch (e) {
        console.error('Ошибка сброса пароля:', e);
        errEl.textContent = 'Не удалось отправить письмо';
        errEl.style.display = 'block';
    }
}

// Читает профиль пользователя из Firestore. Возвращает null, если доступа нет.
async function resolveAccess(user) {
    try {
        const doc = await db.collection('users').doc(user.uid).get();
        if (!doc.exists) return null;

        const u = doc.data();
        if (u.status !== 'active' || u.role !== 'admin') return null;

        let superAdmin = false;
        try {
            superAdmin = (await db.collection('superAdmins').doc(user.uid).get()).exists;
        } catch (e) {
            superAdmin = false;
        }

        return {
            uid: user.uid,
            email: u.email || user.email,
            schoolId: u.schoolId || '',
            superAdmin
        };
    } catch (e) {
        console.error('Не удалось прочитать профиль пользователя:', e);
        return null;
    }
}

auth.onAuthStateChanged(async (user) => {
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const userBadge = document.getElementById('userBadge');
    const adminPanel = document.getElementById('adminPanel');
    const statsBar = document.getElementById('statsBar');

    // На лендинге кнопки могут не существовать
    if (!loginBtn) return;

    if (user) {
        const profile = await resolveAccess(user);

        // Сессия осталась, а доступа уже нет: уволен, заблокирован, сменил школу.
        if (!profile) {
            await auth.signOut();
            showNotification('Нет доступа к панели администратора', 'error');
            return;
        }

        // Админ другой школы не должен видеть панель на чужой школе.
        if (currentSchoolId && profile.schoolId !== currentSchoolId && !profile.superAdmin) {
            await auth.signOut();
            showNotification('У вас нет доступа к этой школе', 'error');
            return;
        }

        currentUser = profile;
        loginBtn.style.display = 'none';
        logoutBtn.style.display = 'inline-flex';
        userBadge.style.display = 'inline-flex';
        userBadge.textContent = profile.email;
        adminPanel.style.display = 'block';
        statsBar.classList.add('visible');

        // Если открыт лендинг — не грузим данные школы
        if (!currentSchoolId) return;

        await loadAllFromFirestore();
        refreshUI();
    } else {
        currentUser = null;
        loginBtn.style.display = 'inline-flex';
        logoutBtn.style.display = 'none';
        userBadge.style.display = 'none';
        adminPanel.style.display = 'none';
        statsBar.classList.remove('visible');

        if (!currentSchoolId) return;

        await loadPublicData();
        refreshUI();
    }
});

function refreshUI() {
    renderTeachersEditor();
    renderSubjectsEditor();
    renderClassesEditor();
    renderHolidaysEditor();
    updateLessonsCountUI();
    renderBellTimesEditor();
    updateFilterOptions();
    updateScheduleTitles();
    renderSchedule();
    renderMobileSchedule();
    updateConflicts();
    updateStats();
    renderTeacherMultiselect([]);
    initOverrideSelects();

    const overrideDate = document.getElementById('overrideDate');
    if (overrideDate && !overrideDate.value) {
        overrideDate.value = currentDate || todayISO();
    }
}

function checkAdmin() {
    if (!currentUser) {
        showNotification('Необходимо войти в систему', 'error');
        return false;
    }
    return true;
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    openLoginModal, closeLoginModal, performLogin, logout, resetPassword, resolveAccess, refreshUI, checkAdmin, trapLoginFocus
});
