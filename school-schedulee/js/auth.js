// ==================== АВТОРИЗАЦИЯ ====================

function openLoginModal() {
    document.getElementById('loginModal').classList.add('active');
    document.getElementById('loginUsername').focus();
    document.getElementById('loginError').style.display = 'none';
}

function closeLoginModal() {
    document.getElementById('loginModal').classList.remove('active');
    document.getElementById('loginUsername').value = '';
    document.getElementById('loginPassword').value = '';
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
        if (currentSchoolId && u.schoolId && u.schoolId !== currentSchoolId) {
            await auth.signOut();
            errEl.textContent = 'У вас нет доступа к этой школе';
            errEl.style.display = 'block';
            return;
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

auth.onAuthStateChanged(async (user) => {
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const userBadge = document.getElementById('userBadge');
    const adminPanel = document.getElementById('adminPanel');
    const statsBar = document.getElementById('statsBar');

    // На лендинге кнопки могут не существовать
    if (!loginBtn) return;

    if (user) {
        currentUser = user;
        loginBtn.style.display = 'none';
        logoutBtn.style.display = 'inline-flex';
        userBadge.style.display = 'inline-flex';
        userBadge.textContent = user.email;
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