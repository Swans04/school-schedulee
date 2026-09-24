// ==================== СУПЕР-АДМИН ПАНЕЛЬ ====================

let saCurrentUser = null;

// Проверка: супер-админ ли текущий пользователь
async function isSuperAdmin(uid) {
    if (!uid) return false;
    try {
        const doc = await db.collection('superAdmins').doc(uid).get();
        return doc.exists;
    } catch (e) {
        return false;
    }
}

// Вход
async function saLogin() {
    const email = document.getElementById('saEmail').value.trim();
    const password = document.getElementById('saPassword').value;
    const errEl = document.getElementById('saError');
    errEl.style.display = 'none';

    if (!email || !password) {
        errEl.textContent = 'Введите email и пароль';
        errEl.style.display = 'block';
        return;
    }

    try {
        await auth.signInWithEmailAndPassword(email, password);
        // onAuthStateChanged обработает
    } catch (e) {
        errEl.textContent = 'Неверный email или пароль';
        errEl.style.display = 'block';
    }
}

async function saLogout() {
    await auth.signOut();
}

// Отслеживание состояния входа
auth.onAuthStateChanged(async (user) => {
    const loginEl = document.getElementById('saLogin');
    const panelEl = document.getElementById('saPanel');

    if (user) {
        const ok = await isSuperAdmin(user.uid);
        if (!ok) {
            await auth.signOut();
            loginEl.style.display = 'block';
            panelEl.style.display = 'none';
            document.getElementById('saError').textContent =
                'У вас нет прав супер-администратора';
            document.getElementById('saError').style.display = 'block';
            return;
        }
        saCurrentUser = user;
        loginEl.style.display = 'none';
        panelEl.style.display = 'block';
        await loadAll();
    } else {
        saCurrentUser = null;
        loginEl.style.display = 'block';
        panelEl.style.display = 'none';
    }
});

// Загрузка всех данных
async function loadAll() {
    try {
        const schoolsSnap = await db.collection('schools').get();
        const usersSnap = await db.collection('users').get();

        const schools = schoolsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        const users = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));

        const pending = schools.filter(s => s.status === 'pending');
        const active = schools.filter(s => s.status === 'active');
        const blocked = schools.filter(s => s.status === 'blocked' || s.status === 'rejected');

        document.getElementById('saCountPending').textContent = pending.length;
        document.getElementById('saCountActive').textContent = active.length;
        document.getElementById('saCountUsers').textContent = users.length;

        renderSchools('saPendingList', pending, users, true);
        renderSchools('saActiveList', active, users, false);
        renderSchools('saBlockedList', blocked, users, false);

    } catch (e) {
        console.error('Ошибка загрузки:', e);
        alert('Ошибка загрузки данных: ' + e.message);
    }
}

function renderSchools(containerId, schools, users, showActions) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '';

    if (schools.length === 0) {
        el.innerHTML = '<div class="sa-empty">Нет записей</div>';
        return;
    }

    schools.forEach(s => {
        const adminUser = users.find(u => u.schoolId === s.id && u.role === 'admin');
        const card = document.createElement('div');
        card.className = 'sa-card-item';

        let actionsHtml = '';
        if (showActions) {
            actionsHtml =
                '<div class="sa-actions">' +
                '  <button class="btn btn-success" onclick="approveSchool(\'' + s.id + '\')">Подтвердить</button>' +
                '  <button class="btn btn-danger" onclick="rejectSchool(\'' + s.id + '\')">Отклонить</button>' +
                '</div>';
        } else if (s.status === 'active') {
            actionsHtml =
                '<div class="sa-actions">' +
                '  <a class="btn btn-secondary" href="/' + s.id + '" target="_blank">Открыть</a>' +
                '  <button class="btn btn-danger" onclick="blockSchool(\'' + s.id + '\')">Заблокировать</button>' +
                '</div>';
        } else {
            actionsHtml =
                '<div class="sa-actions">' +
                '  <button class="btn btn-success" onclick="approveSchool(\'' + s.id + '\')">Восстановить</button>' +
                '  <button class="btn btn-danger" onclick="deleteSchool(\'' + s.id + '\')">Удалить</button>' +
                '</div>';
        }

        card.innerHTML =
            '<div class="sa-card-head">' +
            '  <div>' +
            '    <div class="sa-card-title">' + (s.name || '—') + '</div>' +
            '    <div class="sa-card-sub">' + (s.city || '') + ' • <code>' + s.id + '</code></div>' +
            '  </div>' +
            '  <span class="sa-badge sa-badge-' + s.status + '">' + s.status + '</span>' +
            '</div>' +
            '<div class="sa-card-body">' +
            '  <div>Email админа: <b>' + (s.adminEmail || '—') + '</b></div>' +
            '  <div>UID админа: <code>' + (s.adminUid || '—') + '</code></div>' +
            '  <div>Статус пользователя: ' + (adminUser ? '<b>' + adminUser.status + '</b>' : '<i>не найден</i>') + '</div>' +
            '</div>' +
            actionsHtml;

        el.appendChild(card);
    });
}

// Подтвердить школу
async function approveSchool(schoolId) {
    if (!confirm('Подтвердить школу "' + schoolId + '"?')) return;
    try {
        const schoolRef = db.collection('schools').doc(schoolId);
        const schoolDoc = await schoolRef.get();
        if (!schoolDoc.exists) {
            alert('Школа не найдена');
            return;
        }
        const school = schoolDoc.data();

        await schoolRef.update({ status: 'active' });

        if (school.adminUid) {
            await db.collection('users').doc(school.adminUid).update({ status: 'active' });
        }

        alert('Школа активирована! Админ может войти.');
        await loadAll();
    } catch (e) {
        console.error(e);
        alert('Ошибка: ' + e.message);
    }
}

// Отклонить (отметить rejected, пользователя — blocked)
async function rejectSchool(schoolId) {
    if (!confirm('Отклонить заявку школы "' + schoolId + '"?')) return;
    try {
        const schoolRef = db.collection('schools').doc(schoolId);
        const schoolDoc = await schoolRef.get();
        if (!schoolDoc.exists) return;
        const school = schoolDoc.data();

        await schoolRef.update({ status: 'rejected' });

        if (school.adminUid) {
            await db.collection('users').doc(school.adminUid).update({ status: 'blocked' });
        }

        alert('Заявка отклонена');
        await loadAll();
    } catch (e) {
        console.error(e);
        alert('Ошибка: ' + e.message);
    }
}

// Заблокировать активную школу
async function blockSchool(schoolId) {
    if (!confirm('Заблокировать школу "' + schoolId + '"? Админ не сможет войти.')) return;
    try {
        const schoolRef = db.collection('schools').doc(schoolId);
        const schoolDoc = await schoolRef.get();
        if (!schoolDoc.exists) return;
        const school = schoolDoc.data();

        await schoolRef.update({ status: 'blocked' });
        if (school.adminUid) {
            await db.collection('users').doc(school.adminUid).update({ status: 'blocked' });
        }

        alert('Школа заблокирована');
        await loadAll();
    } catch (e) {
        console.error(e);
        alert('Ошибка: ' + e.message);
    }
}

// Полное удаление школы и пользователя
async function deleteSchool(schoolId) {
    if (!confirm('УДАЛИТЬ школу "' + schoolId + '" и все её данные? Это нельзя отменить.')) return;
    if (!confirm('Точно удалить? Лучше сначала заблокировать.')) return;

    try {
        // Удаляем данные школы
        const scheduleSnap = await db.collection('schools').doc(schoolId).collection('schedule').get();
        const settingsSnap = await db.collection('schools').doc(schoolId).collection('settings').get();
        const all = [...scheduleSnap.docs, ...settingsSnap.docs];
        for (let i = 0; i < all.length; i += 400) {
            const batch = db.batch();
            all.slice(i, i + 400).forEach(d => batch.delete(d.ref));
            await batch.commit();
        }

        // Удаляем пользователя
        const schoolDoc = await db.collection('schools').doc(schoolId).get();
        if (schoolDoc.exists && schoolDoc.data().adminUid) {
            await db.collection('users').doc(schoolDoc.data().adminUid).delete();
        }

        // Удаляем саму школу
        await db.collection('schools').doc(schoolId).delete();

        alert('Школа удалена');
        await loadAll();
    } catch (e) {
        console.error(e);
        alert('Ошибка: ' + e.message);
    }
}