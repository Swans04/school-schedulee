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

    if (!email || !password) {
        document.getElementById('loginError').style.display = 'block';
        return;
    }

    try {
        await auth.signInWithEmailAndPassword(email, password);
        closeLoginModal();
    } catch (e) {
        document.getElementById('loginError').style.display = 'block';
        console.error('Ошибка входа:', e);
    }
}

async function logout() {
    await auth.signOut();
}

// Отслеживание состояния входа
auth.onAuthStateChanged(async (user) => {
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const userBadge = document.getElementById('userBadge');
    const adminPanel = document.getElementById('adminPanel');
    const statsBar = document.getElementById('statsBar');

    if (user) {
        // Админ
        currentUser = user;
        loginBtn.style.display = 'none';
        logoutBtn.style.display = 'inline-flex';
        userBadge.style.display = 'inline-flex';
        userBadge.textContent = user.email;
        adminPanel.style.display = 'block';
        statsBar.classList.add('visible');

        await loadAllFromFirestore();
        refreshUI();
        showNotification('Вы вошли как ' + user.email, 'success');
    } else {
        // Гость — видит то же расписание, что делает админ
        currentUser = null;
        loginBtn.style.display = 'inline-flex';
        logoutBtn.style.display = 'none';
        userBadge.style.display = 'none';
        adminPanel.style.display = 'none';
        statsBar.classList.remove('visible');

        await loadPublicData();
        refreshUI();
    }
});

// Полное обновление интерфейса
function refreshUI() {
    renderTeachersEditor();
    renderSubjectsEditor();
    updateLessonsCountUI();
    renderBellTimesEditor();
    updateFilterOptions();
    renderSchedule();
    renderMobileSchedule();   // ← новая строка
    updateStats();
    renderTeacherMultiselect([]);
}

function checkAdmin() {
    if (!currentUser) {
        showNotification('Необходимо войти в систему', 'error');
        return false;
    }
    return true;
}